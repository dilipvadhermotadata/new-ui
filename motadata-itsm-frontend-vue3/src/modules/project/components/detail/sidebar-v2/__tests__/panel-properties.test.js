import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k) => `tc_${k}`,
  }),
}))

const mockTogglePin = vi.fn()
const mockPinnedCustom = ref([])
vi.mock('@/composables/usePinnedFields', () => ({
  usePinnedFields: () => ({
    isPinned: (k) => k === 'priorityId',
    togglePin: mockTogglePin,
    pinnedCustomFieldKeys: mockPinnedCustom,
  }),
}))
vi.mock('@/composables/useCustomizableLayout', () => ({
  useCustomizableLayout: (_m, sections) => ({
    order: ref(sections.map((s) => ({ key: s.key, label: s.label }))),
    setOrder: vi.fn(),
    orderIndex: (key) => sections.findIndex((s) => s.key === key),
  }),
}))

const mockPinned = ref([])
const mockBySection = ref({ key: [], more: [], system: [] })
let capturedOpts
let capturedProps
const mockFieldProps = vi.fn((key) => ({ key }))
vi.mock('@/modules/project/composables/useProjectFields', () => ({
  useProjectFields: (props, opts) => {
    capturedProps = props
    capturedOpts = opts
    return {
      pinnedFieldKeys: mockPinned,
      unpinnedFieldKeysBySection: mockBySection,
      fieldLabel: (k) => `label_${k}`,
      fieldComponent: () => 'div',
      fieldProps: mockFieldProps,
    }
  },
}))

let mockFormFields = []
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ projectFields: () => mockFormFields }),
}))
let mockSplit = { pinnedKeys: [], unpinnedCount: 0 }
vi.mock('@data/form', () => ({ sidebarCustomFieldSplit: () => mockSplit }))

const stubs = {
  MCollapse: { template: '<div class="collapse"><slot /></div>' },
  MCollapsePanel: { template: '<section class="panel"><slot name="header" /><slot /></section>' },
  MTooltip: { template: '<span><slot name="trigger" /><slot /></span>' },
  PinnableFieldRow: {
    name: 'PinnableFieldRow',
    props: { label: String, pinned: Boolean, componentProps: Object },
    template: '<div class="row">{{ label }}</div>',
  },
  PanelLayoutFooter: { name: 'PanelLayoutFooter', template: '<div />' },
  ViewMoreToggle: {
    name: 'ViewMoreToggle',
    props: ['expanded'],
    template: '<button class="more" @click="$emit(\'toggle\')" />',
  },
  FieldValuePreviewProvider: { template: '<div><slot /></div>' },
  CustomFieldPinProvider: { name: 'CustomFieldPinProvider', template: '<div><slot /></div>' },
  AdditionalInfo: {
    name: 'AdditionalInfo',
    props: ['moduleName', 'searchQuery', 'updateFn', 'disabled'],
    template: '<div class="info" />',
  },
}

import PanelProperties from '../panel-properties.vue'

function mountPanel(props = {}) {
  return mount(PanelProperties, {
    props: {
      resource: { id: 7 },
      moduleName: 'project',
      updateApi: vi.fn().mockResolvedValue({}),
      ...props,
    },
    global: { stubs },
  })
}

beforeEach(() => {
  mockTogglePin.mockClear()
  mockPinned.value = []
  mockBySection.value = { key: [], more: [], system: [] }
  mockPinnedCustom.value = []
  mockSplit = { pinnedKeys: [], unpinnedCount: 0 }
  mockFormFields = []
})

// Panel state lives in the shared base the wrapper renders.
const baseState = (wrapper) =>
  wrapper.findComponent({ name: 'PanelPropertiesBase' }).vm.$.setupState

describe('project PanelProperties', () => {
  it('renders the key, projectInfo and system sections when each has content', () => {
    mockBySection.value = { key: ['status'], more: [], system: ['createdAt'] }
    mockSplit = { pinnedKeys: [], unpinnedCount: 2 }
    const text = mountPanel().text()
    expect(text).toContain('key_information')
    expect(text).toContain('system_information')
    expect(text).toContain('label_status')
    expect(text).toContain('label_createdAt')
  })

  it('builds the project info title from module_information with the project label', () => {
    mockSplit = { pinnedKeys: [], unpinnedCount: 1 }
    const text = mountPanel().text()
    expect(text).toContain('module_information:{"module":"tc_project"}')
  })

  it('drops sections that have nothing left to show', () => {
    const wrapper = mountPanel()
    expect(wrapper.findAll('.panel')).toHaveLength(0)
  })

  it('renders the pinned card with a count of pinned system and custom fields', () => {
    mockPinned.value = ['priorityId']
    mockSplit = { pinnedKeys: ['custom:1', 'custom:2'], unpinnedCount: 0 }
    const wrapper = mountPanel()
    expect(wrapper.text()).toContain('pinned_fields')
    expect(wrapper.find('.detail-v2-tab-count').text()).toBe('3')
    const row = wrapper.findComponent({ name: 'PinnableFieldRow' })
    expect(row.props('pinned')).toBe(true)
    expect(wrapper.findComponent({ name: 'CustomFieldPinProvider' }).exists()).toBe(true)
  })

  it('omits the pinned card when nothing is pinned', () => {
    mockBySection.value = { key: ['status'], more: [], system: [] }
    expect(mountPanel().text()).not.toContain('pinned_fields')
  })

  it('a row toggle-pin calls togglePin with the field key', async () => {
    mockBySection.value = { key: ['status'], more: [], system: [] }
    const wrapper = mountPanel()
    wrapper.findComponent({ name: 'PinnableFieldRow' }).vm.$emit('toggle-pin')
    expect(mockTogglePin).toHaveBeenCalledWith('status')
  })

  it('hides the more fields until View more is toggled', async () => {
    mockBySection.value = { key: ['status'], more: ['locationId'], system: [] }
    const wrapper = mountPanel()
    expect(wrapper.text()).not.toContain('label_locationId')
    await wrapper.find('.more').trigger('click')
    expect(wrapper.text()).toContain('label_locationId')
  })

  it('a live search expands the more fields and reaches AdditionalInfo', async () => {
    mockBySection.value = { key: ['status'], more: ['locationId'], system: [] }
    mockSplit = { pinnedKeys: [], unpinnedCount: 1 }
    const wrapper = mountPanel()
    baseState(wrapper).searchQuery = 'loc'
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('label_locationId')
    expect(wrapper.findComponent({ name: 'AdditionalInfo' }).props('searchQuery')).toBe('loc')
  })

  it('hands the search/filter refs to the field composable', async () => {
    const wrapper = mountPanel()
    baseState(wrapper).searchQuery = 'abc'
    await wrapper.vm.$nextTick()
    expect(capturedOpts.searchQuery.value).toBe('abc')
    expect(capturedOpts.fieldFilter.value).toBe('all')
  })

  it('the filter dropdown change stores the option key and falls back to all', async () => {
    const wrapper = mountPanel()
    const state = baseState(wrapper)
    state.handleFieldFilterChange({ key: 'required' })
    expect(state.fieldFilter).toBe('required')
    state.handleFieldFilterChange(undefined)
    expect(state.fieldFilter).toBe('all')
  })

  it('field changes from the composable bubble up as update:modelValue', () => {
    const wrapper = mountPanel()
    capturedOpts.emit('update:modelValue', { priorityId: 2 })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ priorityId: 2 }])
  })

  it('projectInfo expand control is shown only when not disabled', () => {
    mockSplit = { pinnedKeys: [], unpinnedCount: 1 }
    const wrapper = mountPanel()
    expect(mountPanel({ disabled: true }).text()).not.toContain('open_full_form')
    expect(wrapper.text()).toContain('open_full_form')
  })

  it('updateResource merges the resource id into the update payload', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountPanel({ updateApi })
    await baseState(wrapper).updateResource({ name: 'x' })
    expect(updateApi).toHaveBeenCalledWith({ id: 7, name: 'x' })
  })

  // useProjectFields disables the created/updated-by user drawers on the portal.
  it('forwards isPortal to the field composable', () => {
    mountPanel({ isPortal: true })
    expect(capturedProps.isPortal).toBe(true)
    mountPanel()
    expect(capturedProps.isPortal).toBe(false)
  })

  it('isRequiredFn reads the module form fields for the required asterisk', () => {
    mockFormFields = [{ paramName: 'name', required: true }]
    mountPanel()
    expect(typeof capturedOpts.isRequiredFn).toBe('function')
    expect(() => capturedOpts.isRequiredFn('name')).not.toThrow()
  })
})
