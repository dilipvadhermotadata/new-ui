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

const mockUseFields = vi.fn()
vi.mock('@/modules/asset-management/composables/useAssetMovementFields', () => ({
  useAssetMovementFields: (...args) => mockUseFields(...args),
}))

let mockNoGetter = false
const mockFields = ref([{ id: 'cf1', attributes: {} }])
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => (mockNoGetter ? {} : { asset_movementFields: () => mockFields.value }),
}))

const mockUpdatePref = vi.fn().mockResolvedValue({})
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ detailSections: { value: () => [] } }),
  usePreferenceMethods: () => ({ updateModulePreference: mockUpdatePref }),
}))

vi.mock('@/components/additional-information/additional-info.vue', () => ({
  default: {
    name: 'AdditionalInfo',
    props: ['moduleName', 'resource', 'disabled', 'updateFn', 'searchQuery'],
    template: '<div class="additional-info" />',
  },
}))
vi.mock('@/components/sidebar-v2/panel-layout-footer.vue', () => ({
  default: {
    name: 'PanelLayoutFooter',
    props: ['order', 'sections', 'hints', 'visibleCount'],
    emits: ['save'],
    template: '<div class="panel-layout-footer" :data-visible="visibleCount" />',
  },
}))
vi.mock('@/components/sidebar-v2/field-filter-dropdown.vue', () => ({
  default: {
    name: 'FieldFilterDropdown',
    props: ['options', 'modelValue'],
    emits: ['change'],
    template: '<div class="field-filter" />',
  },
}))
vi.mock('@/components/sidebar-v2/fields-form-modal.vue', () => ({
  default: {
    name: 'FieldsFormModal',
    props: ['open', 'title', 'search', 'updating', 'visibleCount', 'totalCount'],
    emits: ['update:open', 'update:search', 'submit'],
    template: '<div class="fields-modal" :data-open="open"><slot /></div>',
  },
}))

import PanelProperties from '../../../components/asset-movement-detail/sidebar-v2/panel-properties.vue'

function fieldsApi(overrides = {}) {
  const api = {
    pinnedFieldKeys: [],
    bySection: { key: ['status', 'name'], more: ['notes'], system: ['createdBy'] },
    ...overrides,
  }
  return {
    pinnedFieldKeys: ref(api.pinnedFieldKeys),
    unpinnedFieldKeysBySection: computed(() => api.bySection),
    fieldLabel: (k) => `label:${k}`,
    fieldComponent: () => 'div',
    fieldProps: () => ({}),
  }
}

function mountPanel(props = {}, fieldsOverrides = {}) {
  mockUseFields.mockReturnValue(fieldsApi(fieldsOverrides))
  return mount(PanelProperties, {
    props: {
      resource: { id: 7, fieldValueDetails: { cf1: 'a', cf2: 'b' } },
      moduleName: 'asset_movement',
      updateApi: vi.fn().mockResolvedValue({}),
      ...props,
    },
    global: {
      stubs: {
        FlotoScrollView: { template: '<div><slot /></div>' },
        FieldValuePreviewProvider: { template: '<div><slot /></div>' },
        CustomFieldPinProvider: { template: '<div class="pin-provider"><slot /></div>' },
        MInput: {
          template:
            '<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /><slot name="prefix" />',
          props: ['modelValue'],
        },
        MIcon: { template: '<i class="icon" @click="$emit(\'click\', $event)" />' },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MCollapse: {
          props: ['activeKey'],
          emits: ['change'],
          template: '<div class="collapse"><slot /></div>',
        },
        MCollapsePanel: {
          props: ['stableKey'],
          template:
            '<section class="collapse-panel" :data-key="stableKey"><slot name="header" /><slot /></section>',
        },
        PinnableFieldRow: {
          template:
            '<div class="pinnable-field-row" :data-pinned="pinned !== undefined" @click="$emit(\'toggle-pin\')">{{ label }}</div>',
          props: ['label', 'component', 'componentProps', 'pinned'],
        },
      },
    },
  })
}

const sectionKeys = (w) => w.findAll('.collapse-panel').map((p) => p.attributes('data-key'))
const rowLabels = (w) => w.findAll('.pinnable-field-row').map((r) => r.text())

describe('AssetMovement sidebar-v2 PanelProperties', () => {
  beforeEach(() => {
    localStorage.clear()
    mockTogglePin.mockClear()
    mockPinnedCustom = []
    mockNoGetter = false
    mockFields.value = [{ id: 'cf1', title: 'Warranty', attributes: {} }]
  })

  it('renders key, custom and system sections', () => {
    const wrapper = mountPanel()
    expect(sectionKeys(wrapper)).toEqual(['key', 'custom', 'system'])
    expect(wrapper.text()).toContain('module_information:asset_movement')
  })

  it('toggles a pin from a field row', async () => {
    const wrapper = mountPanel()
    await wrapper.find('.pinnable-field-row').trigger('click')
    expect(mockTogglePin).toHaveBeenCalledWith('status')
  })

  it('hides secondary fields until View more is toggled', async () => {
    const wrapper = mountPanel()
    expect(rowLabels(wrapper)).not.toContain('label:notes')
    await wrapper.findComponent({ name: 'ViewMoreToggle' }).vm.$emit('toggle')
    expect(rowLabels(wrapper)).toContain('label:notes')
    await wrapper.findAll('.pinnable-field-row')[2].trigger('click')
    expect(mockTogglePin).toHaveBeenCalledWith('notes')
  })

  it('expands hidden fields while a search term is active', async () => {
    const wrapper = mountPanel()
    await wrapper.find('input').setValue('no')
    expect(rowLabels(wrapper)).toContain('label:notes')
    expect(mockUseFields.mock.calls.at(-1)[1].searchQuery.value).toBe('no')
  })

  it('applies the field filter chosen in the dropdown and resets it without a key', async () => {
    const wrapper = mountPanel()
    const dropdown = wrapper.findComponent({ name: 'FieldFilterDropdown' })
    dropdown.vm.$emit('change', { key: 'required' })
    await flushPromises()
    expect(mockUseFields.mock.calls.at(-1)[1].fieldFilter.value).toBe('required')
    expect(rowLabels(wrapper)).toContain('label:notes')
    dropdown.vm.$emit('change', undefined)
    await flushPromises()
    expect(mockUseFields.mock.calls.at(-1)[1].fieldFilter.value).toBe('all')
  })

  it('shows the pinned card for pinned system fields and toggles via its rows', async () => {
    const wrapper = mountPanel({}, { pinnedFieldKeys: ['status'] })
    expect(sectionKeys(wrapper)[0]).toBe('pinned')
    expect(wrapper.find('.detail-v2-tab-count').text()).toBe('1')
    await wrapper.find('.pinnable-field-row[data-pinned="true"]').trigger('click')
    expect(mockTogglePin).toHaveBeenCalledWith('status')
  })

  it('renders pinned custom fields read-only and counts them', () => {
    mockPinnedCustom = ['custom:cf1']
    const wrapper = mountPanel({}, { pinnedFieldKeys: ['status'] })
    expect(wrapper.find('.detail-v2-tab-count').text()).toBe('2')
    const info = wrapper.findAllComponents({ name: 'AdditionalInfo' })[0]
    expect(info.props('disabled')).not.toBe(false)
    expect(info.props('disabled')).not.toBeUndefined()
    expect(info.props('moduleName')).toBe('asset_movement')
  })

  it('updates the resource through updateApi from the read-only additional info', async () => {
    const updateApi = vi.fn().mockResolvedValue({ ok: true })
    const wrapper = mountPanel({ updateApi })
    const info = wrapper.findAllComponents({ name: 'AdditionalInfo' })[0]
    await info.props('updateFn')({ cf1: 'z' })
    expect(updateApi).toHaveBeenCalledWith({ id: 7, cf1: 'z' })
  })

  it('opens the full form modal from the expand icon and clears its search', async () => {
    const wrapper = mountPanel()
    expect(wrapper.find('.fields-modal').attributes('data-open')).toBe('false')
    await wrapper.find('.amv2-expand-icon').trigger('click')
    expect(wrapper.find('.fields-modal').attributes('data-open')).toBe('true')
    const modal = wrapper.findComponent({ name: 'FieldsFormModal' })
    modal.vm.$emit('update:search', 'abc')
    await flushPromises()
    expect(modal.props('search')).toBe('abc')
    modal.vm.$emit('update:open', false)
    await flushPromises()
    expect(modal.props('open')).toBe(false)
  })

  it('submits only changed custom fields, echoes fieldValueDetails and closes', async () => {
    const updateApi = vi.fn().mockResolvedValue({ done: 1 })
    const wrapper = mountPanel({ updateApi })
    await wrapper.find('.amv2-expand-icon').trigger('click')
    const modalForm = wrapper.findAllComponents({ name: 'AdditionalInfo' }).at(-1)
    const result = await modalForm.props('updateFn')({ cf1: 'a', cf2: 'changed' })
    await flushPromises()
    expect(result).toEqual({ done: 1 })
    expect(updateApi).toHaveBeenCalledWith({
      id: 7,
      cf2: 'changed',
      fieldValueDetails: { cf1: 'a', cf2: 'b' },
    })
    expect(wrapper.findComponent({ name: 'FieldsFormModal' }).props('open')).toBe(false)
  })

  it('keeps the modal open when the save fails', async () => {
    const updateApi = vi.fn().mockRejectedValue(new Error('nope'))
    const wrapper = mountPanel({ updateApi })
    await wrapper.find('.amv2-expand-icon').trigger('click')
    const modalForm = wrapper.findAllComponents({ name: 'AdditionalInfo' }).at(-1)
    await expect(modalForm.props('updateFn')({ cf1: 'x' })).rejects.toThrow('nope')
    expect(wrapper.findComponent({ name: 'FieldsFormModal' }).props('open')).toBe(true)
  })

  it('hides the expand control when disabled', () => {
    expect(mountPanel({ disabled: true }).find('.amv2-expand-icon').exists()).toBe(false)
  })

  it('passes the visible section count to the layout footer and accepts a saved order', async () => {
    const wrapper = mountPanel()
    const footer = wrapper.findComponent({ name: 'PanelLayoutFooter' })
    expect(footer.props('visibleCount')).toBe(3)
    footer.vm.$emit('save', [
      { key: 'system', label: 's' },
      { key: 'custom', label: 'c' },
      { key: 'key', label: 'k' },
    ])
    await flushPromises()
    expect(mockUpdatePref).toHaveBeenCalledWith({
      moduleName: 'asset_movement',
      sections: [
        { view: 'system_information', order: 1 },
        { view: 'custom_information', order: 2 },
        { view: 'key_information', order: 3 },
      ],
    })
    expect(sectionKeys(wrapper)).toEqual(['system', 'custom', 'key'])
  })

  it('treats fields as optional when the form has no getter', () => {
    mockNoGetter = true
    const wrapper = mountPanel()
    const opts = mockUseFields.mock.calls.at(-1)[1]
    expect(opts.isRequiredFn('status')).toBe(false)
    expect(sectionKeys(wrapper)).not.toContain('custom')
  })

  it('reports required fields from the module form', () => {
    mockFields.value = [{ paramName: 'status', required: true }, { paramName: 'name' }]
    mountPanel()
    const opts = mockUseFields.mock.calls.at(-1)[1]
    expect(opts.isRequiredFn('status')).toBe(true)
    expect(opts.isRequiredFn('name')).toBe(false)
  })
})
