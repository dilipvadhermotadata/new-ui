import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/constants', () => ({ default: { PROJECT: 'project', TASK: 'task' } }))
vi.mock('@/state/task/helpers', () => ({
  useTaskComputed: () => ({ taskTypeOptions: { value: [] } }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense: { value: false } }),
}))
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canAssignTask: () => true,
    canUpdateTask: () => true,
    canUpdateTaskPriority: () => true,
    canUpdateTaskStatus: () => true,
  }),
}))
let mockTaskFields = []
const mockIsPortal = { value: false }
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ taskFields: () => mockTaskFields }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: mockIsPortal, user: { value: {} } }),
}))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: (fields) => fields,
}))
vi.mock('@/components/additional-information/additional-info.vue', () => ({
  default: {
    name: 'AdditionalInfo',
    props: {
      moduleName: String,
      resource: Object,
      disabled: Boolean,
      layout: String,
      updateFn: Function,
      searchQuery: String,
      isFormRulesAvailable: Boolean,
    },
    template: '<div class="stub-AdditionalInfo" />',
  },
}))
vi.mock('@/components/sidebar-v2/fields-form-modal.vue', () => ({
  default: {
    name: 'FieldsFormModal',
    props: ['open', 'title', 'search', 'updating', 'visibleCount', 'totalCount'],
    template: '<div class="stub-FieldsFormModal"><slot /></div>',
  },
}))

import { beforeEach } from 'vitest'
vi.mock('@/state/preference/api', () => ({
  getPreferenceApi: vi.fn().mockResolvedValue({}),
  getTenantPreferenceApi: vi.fn().mockResolvedValue({}),
  updatePreferenceApi: vi.fn().mockResolvedValue({}),
  updateTenantPreferenceApi: vi.fn().mockResolvedValue({}),
}))

import { seedPinnedFields, savedPinnedFields, resetPinSaves } from '@/tests/helpers/preference-pins'
import PanelProperties from '@/modules/my-tasks/components/detail/sidebar-v2/panel-properties.vue'

const ALL_FIELDS = [
  'statusId',
  'priorityId',
  'taskTypeId',
  'groupId',
  'technicianId',
  'startTime',
  'endTime',
]

beforeEach(() => {
  mockTaskFields = []
  mockIsPortal.value = false
})

function mountPanel(props = {}) {
  return mount(PanelProperties, {
    props: {
      resource: { id: 1, moduleName: 'request', statusId: 1, priorityId: 1 },
      allowedSystemFields: ALL_FIELDS,
      ...props,
    },
  })
}

describe('MyTaskPanelProperties', () => {
  it('renders without error', () => {
    expect(mountPanel().exists()).toBe(true)
  })

  it("renders every allowed field's label as real DOM text", () => {
    const wrapper = mountPanel()
    expect(wrapper.text()).toContain('status')
    expect(wrapper.text()).toContain('priority')
    expect(wrapper.text()).toContain('task_type')
  })

  // MInput is globally stubbed in tests (src/tests/setup.js) to a bare div —
  // no real <input> reaches the DOM — so the search box is exercised through
  // its exposed reactive state instead of a DOM interaction.
  it('filters the panel down via the search query', async () => {
    const wrapper = mountPanel()
    wrapper.vm.$.setupState.searchQuery = 'priority'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.fieldKeys).toEqual(['priorityId'])
  })

  it("a field picker change bubbles up as this component's own update:modelValue", async () => {
    const wrapper = mountPanel()
    wrapper.vm.$.setupState.fieldProps('priorityId')['onUpdate:modelValue'](3)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ priorityId: 3 }])
  })
})

describe('MyTaskPanelProperties — pinned fields', () => {
  const MODULE = 'task'
  beforeEach(() => resetPinSaves())

  it('pins nothing until the preference holds a pin set', () => {
    const state = mountPanel().vm.$.setupState
    expect(state.pinnedFieldKeys).toEqual([])
    expect(state.unpinnedFieldKeys).toContain('statusId')
  })

  it('reads the pinned set from the module preference', () => {
    seedPinnedFields(MODULE, ['taskTypeId'])
    const state = mountPanel().vm.$.setupState
    expect(state.pinnedFieldKeys).toEqual(['taskTypeId'])
    expect(state.unpinnedFieldKeys).toContain('statusId')
  })

  it('a row toggle-pin moves the field into the pinned card and persists it', async () => {
    seedPinnedFields(MODULE, [])
    const wrapper = mountPanel()
    const row = wrapper
      .findAllComponents({ name: 'PinnableFieldRow' })
      .find((r) => r.props('label') === 'task_type')
    row.vm.$emit('toggle-pin')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.pinnedFieldKeys).toEqual(['taskTypeId'])
    expect(savedPinnedFields(MODULE)).toEqual(['taskTypeId'])
    const pinnedRow = wrapper
      .findAllComponents({ name: 'PinnableFieldRow' })
      .find((r) => r.props('label') === 'task_type')
    expect(pinnedRow.props('pinned')).toBe(true)
  })

  it('search filters pinned fields too', async () => {
    seedPinnedFields(MODULE, ['statusId', 'priorityId'])
    const wrapper = mountPanel()
    wrapper.vm.$.setupState.searchQuery = 'status'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.pinnedFieldKeys).toEqual(['statusId'])
    expect(wrapper.vm.$.setupState.unpinnedFieldKeys).toEqual([])
  })
})

describe('MyTaskPanelProperties — custom fields', () => {
  const CUSTOM = [
    { id: 328, title: 'Text', useOnPortal: true },
    { id: 329, title: 'Dropdown', useOnPortal: false },
  ]

  it('hides the custom-fields card when the task form has no custom fields', () => {
    const wrapper = mountPanel()
    expect(wrapper.findComponent({ name: 'AdditionalInfo' }).exists()).toBe(false)
  })

  it('shows the card with a read-only horizontal AdditionalInfo for the task module', () => {
    mockTaskFields = CUSTOM
    const wrapper = mountPanel()
    expect(wrapper.vm.$.setupState.customFieldsLabel).toBe('module_information')
    const info = wrapper.findComponent({ name: 'AdditionalInfo' })
    expect(info.props('moduleName')).toBe('task')
    expect(info.props('layout')).toBe('horizontal')
    expect(info.props('disabled')).toBe(true)
  })

  it('passes the sidebar search query to the custom fields', async () => {
    mockTaskFields = CUSTOM
    const wrapper = mountPanel()
    wrapper.vm.$.setupState.searchQuery = 'text'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'AdditionalInfo' }).props('searchQuery')).toBe('text')
  })

  it('drops the custom-fields card when the search matches none of its fields', async () => {
    mockTaskFields = CUSTOM
    const wrapper = mountPanel()
    wrapper.vm.$.setupState.searchQuery = 'no such field'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.hasCustomFields).toBe(false)
  })

  it('on the portal, shows the card only when a field is marked useOnPortal', () => {
    mockIsPortal.value = true
    mockTaskFields = [CUSTOM[1]]
    expect(mountPanel().vm.$.setupState.hasCustomFields).toBe(false)
    mockTaskFields = CUSTOM
    expect(mountPanel().vm.$.setupState.hasCustomFields).toBe(true)
  })

  it('the maximize control is a labelled FlotoAnchorLink that opens the modal', async () => {
    mockTaskFields = CUSTOM
    const wrapper = mount(PanelProperties, {
      props: { resource: { id: 1, moduleName: 'request' }, allowedSystemFields: ALL_FIELDS },
      global: {
        stubs: {
          MCollapsePanel: { template: '<div><slot name="header" /><slot /></div>' },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        },
      },
    })
    const link = wrapper
      .findAllComponents({ name: 'FlotoAnchorLink' })
      .find((l) => l.attributes('aria-label') === 'open_full_form')
    expect(link).toBeTruthy()
    link.vm.$emit('click', { stopPropagation: () => {} })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.customFieldsModalOpen).toBe(true)
  })

  it('openCustomFieldsModal opens the modal with a cleared search', async () => {
    mockTaskFields = CUSTOM
    const wrapper = mountPanel()
    const state = wrapper.vm.$.setupState
    state.customFieldsSearch = 'old'
    state.openCustomFieldsModal()
    await wrapper.vm.$nextTick()
    expect(state.customFieldsModalOpen).toBe(true)
    expect(state.customFieldsSearch).toBe('')
    expect(wrapper.findComponent({ name: 'FieldsFormModal' }).props('open')).toBe(true)
  })

  it('submitCustomFields emits only changed keys plus fieldValueDetails, then closes the modal', async () => {
    mockTaskFields = CUSTOM
    const wrapper = mountPanel({
      resource: { id: 1, moduleName: 'request', fieldValueDetails: { 328: 'a', 329: 1 } },
    })
    const state = wrapper.vm.$.setupState
    state.customFieldsModalOpen = true
    await state.submitCustomFields({ 328: 'b', 329: 1 })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([
      { 328: 'b', fieldValueDetails: { 328: 'a', 329: 1 } },
    ])
    expect(state.customFieldsModalOpen).toBe(false)
  })
})

describe('MyTaskPanelProperties — pinned custom fields', () => {
  const CUSTOM = [
    { id: 328, title: 'Text', useOnPortal: true },
    { id: 329, title: 'Dropdown', useOnPortal: true },
  ]
  beforeEach(() => resetPinSaves())

  it('shows the Pinned card with the pinned custom field, counted in its badge', () => {
    mockTaskFields = CUSTOM
    seedPinnedFields('task', ['328'])
    const wrapper = mountPanel()
    const pinned = wrapper.find('.sidebar-pinned-custom-fields')
    expect(pinned.exists()).toBe(true)
    expect(pinned.findComponent({ name: 'AdditionalInfo' }).props()).toMatchObject({
      moduleName: 'task',
      layout: 'horizontal',
      disabled: true,
    })
    expect(wrapper.vm.$.setupState.activePinnedCustomKeys).toEqual(['custom:328'])
  })

  it('adds pinned custom fields to the system pins in the badge', () => {
    mockTaskFields = CUSTOM
    seedPinnedFields('task', ['statusId', '328'])
    const wrapper = mount(PanelProperties, {
      props: { resource: { id: 1, moduleName: 'request' }, allowedSystemFields: ALL_FIELDS },
      global: {
        stubs: { MCollapsePanel: { template: '<div><slot name="header" /><slot /></div>' } },
      },
    })
    expect(wrapper.find('.bg-neutral-lightest').text()).toBe('2')
  })

  it('follows the sidebar search into the pinned custom fields', async () => {
    mockTaskFields = CUSTOM
    seedPinnedFields('task', ['328'])
    const wrapper = mountPanel()
    wrapper.vm.$.setupState.searchQuery = 'text'
    await wrapper.vm.$nextTick()
    const pinnedInfo = wrapper.find('.sidebar-pinned-custom-fields').findComponent({
      name: 'AdditionalInfo',
    })
    expect(pinnedInfo.props('searchQuery')).toBe('text')
    wrapper.vm.$.setupState.searchQuery = 'no such field'
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sidebar-pinned-custom-fields').exists()).toBe(false)
  })

  it('shows no pinned custom block when the pinned field is not on the form', () => {
    mockTaskFields = CUSTOM
    seedPinnedFields('task', ['999'])
    expect(mountPanel().find('.sidebar-pinned-custom-fields').exists()).toBe(false)
  })
})
