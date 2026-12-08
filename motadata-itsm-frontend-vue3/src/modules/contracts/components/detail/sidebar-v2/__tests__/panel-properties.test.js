import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, computed } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, params) => (params?.module ? `${k}:${params.module}` : k),
    tc: (k) => k,
  }),
}))

const mockTogglePin = vi.fn()
let mockPinnedCustom = []
vi.mock('@/composables/usePinnedFields', () => ({
  usePinnedFields: () => ({
    isPinned: (key) => mockPinnedCustom.includes(key),
    togglePin: mockTogglePin,
    pinnedCustomFieldKeys: { value: mockPinnedCustom },
  }),
}))

const mockUseContractFields = vi.fn()
vi.mock('@/modules/contracts/composables/useContractFields', () => ({
  useContractFields: (...args) => mockUseContractFields(...args),
}))

// The Contract Information card is data-driven: it renders only when the form
// carries custom fields.
const mockFields = ref([{ id: 'cf1' }])
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ contractFields: () => mockFields.value }),
}))

vi.mock('@/components/additional-information/additional-info.vue', () => ({
  default: {
    name: 'AdditionalInfo',
    props: {
      moduleName: String,
      resource: Object,
      disabled: Boolean,
      updateFn: Function,
      searchQuery: String,
    },
    template: '<div class="additional-info" />',
  },
}))
vi.mock('@/components/sidebar-v2/panel-layout-footer.vue', () => ({
  default: {
    name: 'PanelLayoutFooter',
    props: ['order', 'sections', 'hints', 'visibleCount'],
    template: '<div class="panel-layout-footer" :data-visible="visibleCount" />',
  },
}))

import PanelProperties from '@/modules/contracts/components/detail/sidebar-v2/panel-properties.vue'

function baseFieldsApi(overrides = {}) {
  const api = {
    pinnedFieldKeys: [],
    bySection: {
      key: ['status', 'contractNumber'],
      more: ['technicianId', 'departmentId'],
      system: ['createdBy'],
    },
    ...overrides,
  }
  return {
    pinnedFieldKeys: ref(api.pinnedFieldKeys),
    unpinnedFieldKeysBySection: computed(() => api.bySection),
    fieldLabel: (k) => `label:${k}`,
    fieldComponent: () => 'div',
    fieldProps: () => ({}),
    isVisible: () => true,
  }
}

function mountPanel(props = {}, fieldsApiOverrides = {}) {
  mockUseContractFields.mockReturnValue(baseFieldsApi(fieldsApiOverrides))
  return mount(PanelProperties, {
    props: {
      resource: { id: 1, fieldValueDetails: { cf1: 'a', cf2: 'b' } },
      moduleName: 'contract',
      updateApi: vi.fn().mockResolvedValue({}),
      ...props,
    },
    global: {
      stubs: {
        FlotoScrollView: { template: '<div><slot /></div>' },
        FieldValuePreviewProvider: { template: '<div><slot /></div>' },
        MInput: {
          template:
            '<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
          props: ['modelValue'],
        },
        MDropdown: {
          template: '<div><slot name="trigger" /></div>',
          props: ['options', 'modelValue'],
        },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { template: '<i />' },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MModal: {
          template: '<div v-if="open"><slot name="title" /><slot /><slot name="footer" /></div>',
          props: ['open'],
        },
        MCollapse: { template: '<div class="collapse"><slot /></div>' },
        MCollapsePanel: {
          props: ['stableKey'],
          template:
            '<section class="collapse-panel" :data-key="stableKey"><slot name="header" /><slot /></section>',
        },
        PinnableFieldRow: {
          template:
            '<div class="pinnable-field-row" @click="$emit(\'toggle-pin\')">{{ label }}</div>',
          props: ['label', 'component', 'componentProps', 'pinned'],
        },
      },
    },
  })
}

const sectionKeys = (wrapper) =>
  wrapper.findAll('.collapse-panel').map((p) => p.attributes('data-key'))
const rowLabels = (wrapper) => wrapper.findAll('.pinnable-field-row').map((r) => r.text())

describe('ContractPanelProperties', () => {
  beforeEach(() => {
    localStorage.clear()
    mockTogglePin.mockClear()
    mockPinnedCustom = []
    mockFields.value = [{ id: 'cf1' }]
  })

  it('renders Key, Contract and System Information sections in order', () => {
    expect(sectionKeys(mountPanel())).toEqual(['key', 'moduleInfo', 'system'])
  })

  it('names the custom-fields card after the module', () => {
    expect(mountPanel().text()).toContain('module_information:contract')
  })

  it('folds the secondary fields behind "View more"', async () => {
    const wrapper = mountPanel()
    expect(rowLabels(wrapper)).toEqual(['label:status', 'label:contractNumber', 'label:createdBy'])
    await wrapper.findComponent({ name: 'ViewMoreToggle' }).vm.$emit('toggle')
    expect(rowLabels(wrapper)).toEqual([
      'label:status',
      'label:contractNumber',
      'label:technicianId',
      'label:departmentId',
      'label:createdBy',
    ])
  })

  it('auto-expands hidden fields and drops the custom-fields card while searching', async () => {
    const wrapper = mountPanel()
    await wrapper.find('input').setValue('dep')
    expect(rowLabels(wrapper)).toHaveLength(5)
    expect(sectionKeys(wrapper)).toEqual(['key', 'system'])
  })

  it('passes the search and filter into useContractFields', () => {
    mountPanel()
    const opts = mockUseContractFields.mock.calls.at(-1)[1]
    expect(opts.searchQuery.value).toBe('')
    expect(opts.fieldFilter.value).toBe('all')
  })

  it('drops the Contract Information card when the form has no custom fields', () => {
    mockFields.value = []
    expect(sectionKeys(mountPanel())).toEqual(['key', 'system'])
  })

  it('lists pinned fields first, in their own card', () => {
    const wrapper = mountPanel({}, { pinnedFieldKeys: ['status'] })
    expect(sectionKeys(wrapper)[0]).toBe('pinned')
    expect(rowLabels(wrapper)[0]).toBe('label:status')
  })

  it('drops a section whose fields are all pinned or filtered out', () => {
    const wrapper = mountPanel({}, { bySection: { key: [], more: [], system: ['createdBy'] } })
    expect(sectionKeys(wrapper)).toEqual(['moduleInfo', 'system'])
  })

  it('pins a field on its row toggle', async () => {
    const wrapper = mountPanel()
    await wrapper.find('.pinnable-field-row').trigger('click')
    expect(mockTogglePin).toHaveBeenCalledWith('status')
  })

  it('hides the expand control on a cancelled contract, whose popover only edits', () => {
    expect(mountPanel().text()).toContain('open_full_form')
    expect(mountPanel({ disabled: true }).text()).not.toContain('open_full_form')
  })

  it('asks the detail page for the edit popover from the expand icon', async () => {
    const wrapper = mountPanel()
    await wrapper.find('.sidebar-v2-panel-expand-icon').trigger('click')
    expect(wrapper.emitted('edit')).toHaveLength(1)
  })
})

describe('ContractPanelProperties — pinned custom fields', () => {
  it('shows the Pinned card for a pinned custom field alone, counted in its badge', () => {
    mockPinnedCustom = ['custom:cf1']
    const wrapper = mountPanel()
    expect(sectionKeys(wrapper)[0]).toBe('pinned')
    expect(wrapper.find('.detail-v2-tab-count').text()).toBe('1')
  })

  it('renders the pinned custom fields read-only, filtered by the sidebar search', async () => {
    mockPinnedCustom = ['custom:cf1']
    mockFields.value = [{ id: 'cf1', title: 'Warranty', attributes: {} }]
    const wrapper = mountPanel()
    const info = wrapper
      .find('.sidebar-pinned-custom-fields')
      .findComponent({ name: 'AdditionalInfo' })
    expect(info.props()).toMatchObject({ moduleName: 'contract', searchQuery: '' })
    expect(info.props('disabled')).toBeTruthy()
    await wrapper.find('input').setValue('war')
    expect(
      wrapper
        .find('.sidebar-pinned-custom-fields')
        .findComponent({ name: 'AdditionalInfo' })
        .props('searchQuery')
    ).toBe('war')
    await wrapper.find('input').setValue('zzz')
    expect(sectionKeys(wrapper)).not.toContain('pinned')
  })

  it('adds pinned custom fields to the count of pinned system fields', () => {
    mockPinnedCustom = ['custom:cf1']
    const wrapper = mountPanel({}, { pinnedFieldKeys: ['status'] })
    expect(wrapper.find('.detail-v2-tab-count').text()).toBe('2')
  })

  it('ignores a pinned key whose custom field no longer exists', () => {
    mockPinnedCustom = ['custom:gone']
    expect(sectionKeys(mountPanel())).not.toContain('pinned')
  })

  it('drops the fields card once its only custom field is pinned', () => {
    mockPinnedCustom = ['custom:cf1']
    expect(sectionKeys(mountPanel())).not.toContain('moduleInfo')
  })
})

describe('ContractPanelProperties — required marker', () => {
  it('tells the field composable which fields the module form marks required', () => {
    mockFields.value = [
      { id: 'cf1' },
      { paramName: 'contractNumber', required: true },
      { paramName: 'other' },
    ]
    mountPanel()
    const opts = mockUseContractFields.mock.calls.at(-1)[1]
    expect(opts.isRequiredFn('contractNumber')).toBe(true)
    expect(opts.isRequiredFn('other')).toBe(false)
  })
})
