import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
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

const mockUsePurchaseFields = vi.fn()
vi.mock('@/modules/purchase/composables/usePurchaseFields', () => ({
  usePurchaseFields: (...args) => mockUsePurchaseFields(...args),
}))

// The Purchase Information card is data-driven: it renders only when the form
// carries non-cost custom fields.
let mockNoGetter = false
const mockFields = ref([{ id: 'cf1', attributes: {} }])
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => (mockNoGetter ? {} : { purchaseFields: () => mockFields.value }),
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

import PanelProperties from '@/modules/purchase/components/detail/sidebar-v2/panel-properties.vue'

function baseFieldsApi(overrides = {}) {
  const api = {
    pinnedFieldKeys: [],
    bySection: {
      key: ['status', 'orderNumber'],
      more: ['technicianId', 'vendorId'],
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
  mockUsePurchaseFields.mockReturnValue(baseFieldsApi(fieldsApiOverrides))
  return mount(PanelProperties, {
    props: {
      resource: { id: 1, fieldValueDetails: { cf1: 'a', cf2: 'b' } },
      moduleName: 'purchase',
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

describe('PurchasePanelProperties', () => {
  beforeEach(() => {
    localStorage.clear()
    mockTogglePin.mockClear()
    mockPinnedCustom = []
    mockNoGetter = false
    mockFields.value = [{ id: 'cf1', attributes: {} }]
  })

  it('renders Key, Purchase and System Information sections in order', () => {
    expect(sectionKeys(mountPanel())).toEqual(['key', 'moduleInfo', 'system'])
  })

  it('names the custom-fields card after the module', () => {
    expect(mountPanel().text()).toContain('module_information:purchase')
  })

  it('folds the secondary fields behind "View more"', async () => {
    const wrapper = mountPanel()
    expect(rowLabels(wrapper)).toEqual(['label:status', 'label:orderNumber', 'label:createdBy'])
    await wrapper.findComponent({ name: 'ViewMoreToggle' }).vm.$emit('toggle')
    expect(rowLabels(wrapper)).toEqual([
      'label:status',
      'label:orderNumber',
      'label:technicianId',
      'label:vendorId',
      'label:createdBy',
    ])
  })

  it('auto-expands hidden fields and drops the custom-fields card while searching', async () => {
    const wrapper = mountPanel()
    await wrapper.find('input').setValue('ven')
    expect(rowLabels(wrapper)).toHaveLength(5)
    expect(sectionKeys(wrapper)).toEqual(['key', 'system'])
  })

  it('passes the search and filter into usePurchaseFields', () => {
    mountPanel()
    const opts = mockUsePurchaseFields.mock.calls.at(-1)[1]
    expect(opts.searchQuery.value).toBe('')
    expect(opts.fieldFilter.value).toBe('all')
  })

  it('drops the Purchase Information card when only cost custom fields exist', () => {
    mockFields.value = [{ id: 'cost', attributes: { costField: 'true' } }]
    expect(sectionKeys(mountPanel())).toEqual(['key', 'system'])
  })

  it('drops a field section with nothing left to show', () => {
    const wrapper = mountPanel({}, { bySection: { key: ['status'], more: [], system: [] } })
    expect(sectionKeys(wrapper)).toEqual(['key', 'moduleInfo'])
  })

  it('shows the pinned-fields card only when there are pinned keys', () => {
    expect(sectionKeys(mountPanel())).not.toContain('pinned')
    expect(sectionKeys(mountPanel({}, { pinnedFieldKeys: ['status'] }))[0]).toBe('pinned')
  })

  it('opens the full-form modal from the Purchase Information expand icon', async () => {
    const wrapper = mountPanel()
    expect(wrapper.findAllComponents({ name: 'AdditionalInfo' })).toHaveLength(1)
    await wrapper.find('.sidebar-v2-panel-expand-icon').trigger('click')
    expect(wrapper.findAllComponents({ name: 'AdditionalInfo' })).toHaveLength(2)
  })

  it('submits only the changed custom fields, echoing fieldValueDetails, then closes', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountPanel({ updateApi })
    await wrapper.find('.sidebar-v2-panel-expand-icon').trigger('click')
    const modalForm = wrapper.findAllComponents({ name: 'AdditionalInfo' })[1]
    await modalForm.props('updateFn')({ cf1: 'a', cf2: 'changed' })
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith({
      id: 1,
      cf2: 'changed',
      fieldValueDetails: { cf1: 'a', cf2: 'b' },
    })
    expect(wrapper.findAllComponents({ name: 'AdditionalInfo' })).toHaveLength(1)
  })

  it('renders the shared Customize Layout footer with the visible section count', () => {
    expect(mountPanel().find('.panel-layout-footer').attributes('data-visible')).toBe('3')
  })

  // The modal only edits; on a read-only record its Update button was dead while
  // the card below already showed every field.
  it('hides the full-form control in a read-only state', () => {
    expect(mountPanel().text()).toContain('open_full_form')
    expect(mountPanel({ disabled: true }).text()).not.toContain('open_full_form')
  })
})

describe('PurchasePanelProperties — pinned custom fields', () => {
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
    expect(info.props()).toMatchObject({ moduleName: 'purchase', searchQuery: '' })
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

describe('PurchasePanelProperties — required marker', () => {
  it('tells the field composable which fields the module form marks required', () => {
    mockFields.value = [
      { id: 'cf1' },
      { paramName: 'orderNumber', required: true },
      { paramName: 'other' },
    ]
    mountPanel()
    const opts = mockUsePurchaseFields.mock.calls.at(-1)[1]
    expect(opts.isRequiredFn('orderNumber')).toBe(true)
    expect(opts.isRequiredFn('other')).toBe(false)
  })
})

describe('PurchasePanelProperties — no form loaded', () => {
  it('treats every field as optional and hides the custom card', () => {
    mockNoGetter = true
    mountPanel()
    const opts = mockUsePurchaseFields.mock.calls.at(-1)[1]
    expect(opts.isRequiredFn('orderNumber')).toBe(false)
    expect(sectionKeys(mountPanel())).not.toContain('moduleInfo')
  })
})
