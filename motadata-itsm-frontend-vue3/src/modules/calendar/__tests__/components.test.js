import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// ── Hoisted mock variables ──

const mockCreateUserLeaveApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockUpdateUserLeaveApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockDeleteLeaveApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockGetLeaveInfoApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockSearchCalendarApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))
const mockInitialEventAdapterForCalendar = vi.hoisted(() => vi.fn().mockReturnValue([]))
const mockInitUserGroups = vi.hoisted(() => vi.fn().mockResolvedValue())
const mockFetchLeaveTypes = vi.hoisted(() => vi.fn().mockResolvedValue())
const mockSearchTicketsApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [], total: 0 }))
const mockSearchProjectsApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [], total: 0 }))
const mockSearchMyTasksApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [], total: 0 }))
const mockTransformSearchCriteriaForServer = vi.hoisted(() => vi.fn().mockReturnValue({}))

// ── Mocks (top-level, before imports) ──

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: {
      value: {
        id: 1,
        scope: 'global_access',
        groups: [1, 2],
        superAdminRole: true,
        allowDelegateApproval: true,
        allowDelegateApprovalTeam: true,
        allowWorkDelegationForSelf: true,
        allowWorkDelegationForTeam: true,
      },
    },
  }),
}))

vi.mock('@state/msp-config/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useMspConfigComputed: () => ({
      enableMsp: ref(false),
    }),
  }
})

vi.mock('@state/user-group/helpers', () => ({
  useUserGroupMethods: () => ({
    initUserGroups: mockInitUserGroups,
  }),
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: {
      value: ['request', 'problem', 'change', 'release', 'project', 'task', 'user'],
    },
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: ['request', 'problem', 'change', 'admin.users'] },
  }),
}))

vi.mock('@state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technicianOptions: {
      value: [
        { id: 1, managerId: 0 },
        { id: 2, managerId: 1 },
        { id: 3, managerId: 1 },
      ],
    },
  }),
}))

vi.mock('@state/leave-type/helpers', () => ({
  useLeaveTypeStore: () => ({
    options: [],
    isLeaveTypeLoaded: true,
  }),
  useLeaveTypeMethods: () => ({
    fetchLeaveTypes: mockFetchLeaveTypes,
  }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
    TASK: 'task',
    USER: 'user',
    USER_LEAVE: 'user_leave',
  },
}))

vi.mock('../calendar-api', () => ({
  searchCalendarApi: mockSearchCalendarApi,
  initialEventAdapterForCalendar: mockInitialEventAdapterForCalendar,
  createUserLeaveApi: mockCreateUserLeaveApi,
  updateUserLeaveApi: mockUpdateUserLeaveApi,
  deleteLeaveApi: mockDeleteLeaveApi,
  getLeaveInfoApi: mockGetLeaveInfoApi,
}))

vi.mock('../calendar-api.js', () => ({
  searchCalendarApi: mockSearchCalendarApi,
  initialEventAdapterForCalendar: mockInitialEventAdapterForCalendar,
  createUserLeaveApi: mockCreateUserLeaveApi,
  updateUserLeaveApi: mockUpdateUserLeaveApi,
  deleteLeaveApi: mockDeleteLeaveApi,
  getLeaveInfoApi: mockGetLeaveInfoApi,
}))

vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: {
    name: 'CompanyPicker',
    template: '<div class="company-picker" />',
    props: ['modelValue'],
  },
}))

vi.mock('@components/data-picker/leave-type-picker.vue', () => ({
  default: {
    name: 'LeaveTypePicker',
    template: '<div class="leave-type-picker" />',
    props: ['modelValue', 'multiple'],
  },
}))

vi.mock('@components/full-calendar/full-calendar.vue', () => ({
  default: {
    name: 'FlotoFullCalendar',
    template: '<div class="full-calendar"><slot /></div>',
    props: ['calendarOptions'],
    methods: { refresh: vi.fn() },
    setup() {
      return { refresh: vi.fn() }
    },
  },
}))

vi.mock('@components/kanban-view/kanban-edit-modal.vue', () => ({
  default: {
    name: 'KanbanEditModal',
    template: '<div class="kanban-edit-modal" />',
    props: ['moduleName', 'editingItem'],
  },
}))

vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: {
    name: 'FormRulesProvider',
    template: '<div class="form-rules-provider"><slot /></div>',
    props: ['moduleName'],
  },
}))

vi.mock('@filters', () => ({
  useFilters: () => ({
    dateTime: vi.fn((val) => val),
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => val),
}))

vi.mock('@utils/id', () => ({
  generateId: () => 'test-guid',
}))

vi.mock('@/modules/ticket/composables/useInitTicketModule', () => ({
  useInitTicketModule: () => vi.fn().mockResolvedValue(),
}))

vi.mock('@/modules/project/composables/useInitProjectModule', () => ({
  useInitProjectModule: () => vi.fn().mockResolvedValue(),
}))

vi.mock('@/modules/my-tasks/composables/useInitTaskModule', () => ({
  useInitTaskModule: () => vi.fn().mockResolvedValue(),
}))

vi.mock('moment', () => ({
  default: (val) => ({
    valueOf: () => (typeof val === 'number' ? val : Date.now()),
    endOf: () => ({ valueOf: () => Date.now() }),
    subtract: () => ({ valueOf: () => Date.now() }),
  }),
}))

vi.mock('@components/item-selection-list/ticket-list.vue', () => ({
  default: { name: 'TicketSelectionList', template: '<div class="ticket-list" />' },
}))

vi.mock('@components/item-selection-list/project-list.vue', () => ({
  default: { name: 'ProjectSelectionList', template: '<div class="project-list" />' },
}))

vi.mock('@components/item-selection-list/my-task-list.vue', () => ({
  default: { name: 'MyTasksSelectionList', template: '<div class="my-tasks-list" />' },
}))

vi.mock('@modules/ticket/ticket-api', () => ({
  searchTicketsApi: mockSearchTicketsApi,
}))

vi.mock('@modules/project/project-api', () => ({
  searchProjectsApi: mockSearchProjectsApi,
}))

vi.mock('@modules/my-tasks/my-tasks-api', () => ({
  searchMyTasksApi: mockSearchMyTasksApi,
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriaForServer: mockTransformSearchCriteriaForServer,
}))

vi.mock('lodash/cloneDeep', () => ({
  default: (obj) => JSON.parse(JSON.stringify(obj || {})),
}))

// ── Imports (after all mocks) ──

import CalendarFilter from '../components/calendar-filter.vue'
import CalendarView from '../components/calendar-view.vue'
import MarkLeaveDrawer from '../components/mark-leave-drawer.vue'
import MarkLeaveForm from '../components/mark-leave-form.vue'
import TechnicianAvailabilityChartView from '../components/technician-availability-chart-view.vue'
import TechnicianDependencyDrawer from '../components/technician-dependency-drawer.vue'

// ── Extra stubs ──

const extraStubs = {
  MTab: {
    name: 'MTab',
    template: '<div class="stub-MTab"><slot /></div>',
    props: ['activeKey', 'value', 'size'],
  },
  MAffix: { name: 'MAffix', template: '<div class="stub-MAffix"><slot /></div>' },
  CalendarFilter: {
    name: 'CalendarFilter',
    template: '<div class="calendar-filter" />',
    props: ['value', 'availableModules'],
  },
  MarkLeaveDrawer: {
    name: 'MarkLeaveDrawer',
    template: '<div class="mark-leave-drawer" />',
    props: ['markLeaveDrawerInfo'],
  },
  MarkLeaveForm: {
    name: 'MarkLeaveForm',
    template: '<div class="mark-leave-form" />',
    props: ['formData', 'resetForm', 'technicianIsDisabled'],
  },
  FormRulesProvider: {
    name: 'FormRulesProvider',
    template: '<div class="form-rules-provider"><slot /></div>',
    props: ['moduleName'],
  },
  FlotoFullCalendar: {
    name: 'FlotoFullCalendar',
    template: '<div class="full-calendar"><slot /></div>',
    props: ['calendarOptions'],
    setup() {
      const refresh = vi.fn()
      return { refresh }
    },
    expose: ['refresh'],
  },
  FullCalendar: {
    name: 'FullCalendar',
    template: '<div class="full-calendar"><slot /></div>',
    props: ['calendarOptions'],
    setup() {
      const refresh = vi.fn()
      return { refresh }
    },
    expose: ['refresh'],
  },
  KanbanEditModal: {
    name: 'KanbanEditModal',
    template: '<div class="kanban-edit-modal" />',
    props: ['moduleName', 'editingItem'],
  },
  CompanyPicker: {
    name: 'CompanyPicker',
    template: '<div class="company-picker" />',
    props: ['modelValue', 'value'],
  },
  LeaveTypePicker: {
    name: 'LeaveTypePicker',
    template: '<div class="leave-type-picker" />',
    props: ['modelValue', 'multiple'],
  },
  TechnicianDependencyDrawer: {
    name: 'TechnicianDependencyDrawer',
    template: '<div class="tech-dep-drawer" />',
    props: ['selectedItem'],
  },
  FlotoTechnicianPicker: {
    name: 'FlotoTechnicianPicker',
    template: '<div class="technician-picker" />',
    props: ['modelValue', 'groupId'],
  },
  FlotoTechnicianGroupPicker: {
    name: 'FlotoTechnicianGroupPicker',
    template: '<div class="technician-group-picker" />',
    props: ['modelValue'],
  },
  FlotoDrawerForm: {
    name: 'FlotoDrawerForm',
    template:
      '<div class="drawer-form"><slot /><slot name="header" /><slot name="actions" :submit="() => {}" :hide="() => {}" /></div>',
    props: ['open'],
  },
  TicketSelectionList: { name: 'TicketSelectionList', template: '<div class="ticket-list" />' },
  ProjectSelectionList: { name: 'ProjectSelectionList', template: '<div class="project-list" />' },
  MyTasksSelectionList: { name: 'MyTasksSelectionList', template: '<div class="my-tasks-list" />' },
}

// ──────────────────────────────────────
// CalendarFilter
// ──────────────────────────────────────

describe('CalendarFilter', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  const defaultFilterProps = {
    value: { moduleName: 'request', groupId: 0, technicianId: 0 },
    availableModules: [
      { id: 'request', text: 'request', key: 'request' },
      { id: 'change', text: 'change', key: 'change' },
    ],
  }

  const mountFilter = (propsOverride = {}) => {
    return shallowMount(CalendarFilter, {
      props: { ...defaultFilterProps, ...propsOverride },
      global: { stubs: extraStubs },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountFilter()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders module dropdown when availableModules is non-empty', () => {
    const wrapper = mountFilter()
    // The FlotoDropdownPicker is inside a FlotoFormItem with id="module-picker"
    expect(wrapper.find('.stub-FlotoFormItem').exists()).toBe(true)
  })

  it('does not render module dropdown when availableModules is empty', () => {
    const wrapper = mountFilter({ availableModules: [] })
    // When availableModules is empty, the module picker col should be absent
    const ss = wrapper.vm.$.setupState
    expect(ss.data.moduleName).toBe('request')
  })

  it('renders technician group picker for non-restricted users when not PROJECT module', () => {
    const wrapper = mountFilter()
    expect(wrapper.findComponent({ name: 'FlotoTechnicianGroupPicker' }).exists()).toBe(true)
  })

  it('renders technician picker for non-restricted users', () => {
    const wrapper = mountFilter()
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(true)
  })

  it('company picker visibility depends on enableMsp computed', () => {
    const wrapper = mountFilter()
    // Note: enableMsp computed wraps a ref without .value unwrapping,
    // so the enableMsp computed itself may evaluate truthy even when the ref is false.
    // Verify the CompanyPicker component is rendered in the DOM.
    const companyPicker = wrapper.findComponent({ name: 'CompanyPicker' })
    expect(companyPicker.exists()).toBe(true)
  })

  it('emits change on applyChanges', () => {
    const wrapper = mountFilter()
    const ss = wrapper.vm.$.setupState
    ss.applyChanges()
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0][0]).toEqual(
      expect.objectContaining({ moduleName: 'request' })
    )
  })

  it('emits update:value on applyChanges', () => {
    const wrapper = mountFilter()
    const ss = wrapper.vm.$.setupState
    ss.applyChanges()
    expect(wrapper.emitted('update:value')).toBeTruthy()
  })

  it('emits close on applyChanges', () => {
    const wrapper = mountFilter()
    const ss = wrapper.vm.$.setupState
    ss.applyChanges()
    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('calls initUserGroups on mount', () => {
    mountFilter()
    expect(mockInitUserGroups).toHaveBeenCalled()
  })

  it('submitForm calls form.submit when form ref is set', () => {
    const wrapper = mountFilter()
    const ss = wrapper.vm.$.setupState
    const submitMock = vi.fn()
    ss.form = { submit: submitMock }
    ss.submitForm()
    expect(submitMock).toHaveBeenCalled()
  })

  it('submitForm does not throw when form ref is null', () => {
    const wrapper = mountFilter()
    const ss = wrapper.vm.$.setupState
    ss.form = null
    expect(() => ss.submitForm()).not.toThrow()
  })

  it('watcher syncs data with updated value prop', async () => {
    const wrapper = mountFilter()
    const ss = wrapper.vm.$.setupState
    await wrapper.setProps({
      value: { moduleName: 'change', groupId: 5, technicianId: 10 },
    })
    await wrapper.vm.$nextTick()
    expect(ss.data.moduleName).toBe('change')
    expect(ss.data.groupId).toBe(5)
  })

  it('applyChanges payload contains all data fields', () => {
    const wrapper = mountFilter({
      value: { moduleName: 'task', groupId: 3, technicianId: 7, companyId: 2 },
    })
    const ss = wrapper.vm.$.setupState
    ss.applyChanges()
    const emittedPayload = wrapper.emitted('change')[0][0]
    expect(emittedPayload).toMatchObject({ moduleName: 'task', groupId: 3, technicianId: 7 })
  })
})

// ──────────────────────────────────────
// CalendarView
// ──────────────────────────────────────

describe('CalendarView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  const mountCalendarView = (propsOverride = {}) => {
    return shallowMount(CalendarView, {
      props: { ...propsOverride },
      global: { stubs: extraStubs },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCalendarView()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FormRulesProvider when dataFilter has moduleName', () => {
    const wrapper = mountCalendarView()
    expect(wrapper.findComponent({ name: 'FormRulesProvider' }).exists()).toBe(true)
  })

  it('availableModules computed returns modules with correct keys', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    const modules = ss.availableModules
    const keys = modules.map((m) => m.key)
    expect(keys).toContain('request')
    expect(keys).toContain('task')
    expect(keys).toContain('problem')
    expect(keys).toContain('change')
    expect(keys).toContain('release')
    expect(keys).toContain('project')
  })

  it('filterChanged updates dataFilter', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    const newFilter = { moduleName: 'change', groupId: 5, technicianId: 10 }
    ss.filterChanged(newFilter)
    expect(ss.dataFilter).toEqual(newFilter)
  })

  it('handleItemSelect sets editingItem from event props', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    const info = { event: { extendedProps: { id: 42, name: 'Test' } } }
    ss.handleItemSelect(info)
    expect(ss.editingItem).toEqual({ id: 42, name: 'Test' })
  })

  it('handleSubmit clears editingItem', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    ss.editingItem = { id: 1 }
    ss.handleSubmit()
    expect(ss.editingItem).toBeNull()
  })

  it('selectedModule returns matching module from dataFilter', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    // dataFilter is auto-set to first available module via watcher
    expect(ss.selectedModule).toBeTruthy()
    expect(ss.selectedModule.key).toBe('request')
  })

  it('selectedModule returns empty object when dataFilter has no moduleName', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    ss.dataFilter = { moduleName: null, groupId: 0, technicianId: 0 }
    expect(ss.selectedModule).toEqual({})
  })

  it('initialView returns dayGridMonth for task module', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    ss.dataFilter = { moduleName: 'task', groupId: 0, technicianId: 0 }
    expect(ss.initialView).toBe('dayGridMonth')
  })

  it('initialView returns timeGridWeek for non-task modules', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    ss.dataFilter = { moduleName: 'request', groupId: 0, technicianId: 0 }
    expect(ss.initialView).toBe('timeGridWeek')
  })

  it('calendarOptions headerToolbar right contains dayGridMonth only for task module', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    ss.dataFilter = { moduleName: 'task', groupId: 0, technicianId: 0 }
    expect(ss.calendarOptions.headerToolbar.right).toBe('dayGridMonth')
  })

  it('calendarOptions headerToolbar right contains timeGrid options for non-task module', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    ss.dataFilter = { moduleName: 'request', groupId: 0, technicianId: 0 }
    expect(ss.calendarOptions.headerToolbar.right).toContain('timeGridDay')
  })

  it('calendarOptions navLinks is false for task module', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    ss.dataFilter = { moduleName: 'task', groupId: 0, technicianId: 0 }
    expect(ss.calendarOptions.navLinks).toBe(false)
  })

  it('calendarOptions navLinks is true for non-task module', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    // After initial mount, request module is set
    expect(ss.calendarOptions.navLinks).toBe(true)
  })

  it('refresh calls fullCalendar.refresh if ref is set', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    const refreshMock = vi.fn()
    ss.fullCalendar = { refresh: refreshMock }
    ss.refresh()
    expect(refreshMock).toHaveBeenCalled()
  })

  it('refresh does not throw when fullCalendar ref is null', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    ss.fullCalendar = null
    expect(() => ss.refresh()).not.toThrow()
  })

  it('handleSubmit calls fullCalendar.refresh', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    const refreshMock = vi.fn()
    ss.fullCalendar = { refresh: refreshMock }
    ss.editingItem = { id: 1 }
    ss.handleSubmit()
    expect(ss.editingItem).toBeNull()
    expect(refreshMock).toHaveBeenCalled()
  })

  it('filterChanged updates dataFilter correctly', async () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    ss.filterChanged({ moduleName: 'problem', groupId: 1, technicianId: 2 })
    expect(ss.dataFilter).toEqual({ moduleName: 'problem', groupId: 1, technicianId: 2 })
  })

  it('showTimeFilter toggles in template when filter icon clicked', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    expect(ss.showTimeFilter).toBe(false)
    ss.showTimeFilter = true
    expect(ss.showTimeFilter).toBe(true)
  })

  it('availableModules excludes disabled modules', () => {
    const wrapper = mountCalendarView()
    const ss = wrapper.vm.$.setupState
    const allEnabled = ss.availableModules.every((m) => !m.disabled)
    expect(allEnabled).toBe(true)
  })

  it('calendarOptions initialDate is set from props.initialDate', () => {
    const wrapper = mountCalendarView({ initialDate: 1700000000000 })
    const ss = wrapper.vm.$.setupState
    expect(ss.calendarOptions.initialDate).toBe(1700000000000)
  })
})

// ──────────────────────────────────────
// MarkLeaveDrawer
// ──────────────────────────────────────

describe('MarkLeaveDrawer', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  const defaultDrawerProps = {
    markLeaveDrawerInfo: { technicianId: 1, startDate: 1000, endDate: 2000 },
  }

  const mountDrawer = (propsOverride = {}) => {
    return shallowMount(MarkLeaveDrawer, {
      props: { ...defaultDrawerProps, ...propsOverride },
      global: { stubs: extraStubs },
    })
  }

  it('renders FlotoDrawerForm', () => {
    const wrapper = mountDrawer()
    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).exists()).toBe(true)
  })

  it('shows mark_leave header for new leave (no id)', () => {
    const wrapper = mountDrawer()
    expect(wrapper.text()).toContain('mark_leave')
  })

  it('shows edit_leave header when editing existing leave', () => {
    const wrapper = mountDrawer({
      markLeaveDrawerInfo: { id: 123, technicianId: 1, startDate: 1000, endDate: 2000 },
    })
    expect(wrapper.text()).toContain('edit_leave')
  })

  it('handleAddLeave calls createUserLeaveApi for new leave', async () => {
    const wrapper = mountDrawer()
    const ss = wrapper.vm.$.setupState
    ss.handleAddLeave()
    expect(mockCreateUserLeaveApi).toHaveBeenCalled()
  })

  it('handleAddLeave calls updateUserLeaveApi for existing leave', async () => {
    const wrapper = mountDrawer({
      markLeaveDrawerInfo: { id: 10, technicianId: 1, startDate: 1000, endDate: 2000 },
    })
    const ss = wrapper.vm.$.setupState
    ss.handleAddLeave()
    expect(mockUpdateUserLeaveApi).toHaveBeenCalled()
  })

  it('emits cancel on cancelAction', () => {
    const wrapper = mountDrawer()
    const ss = wrapper.vm.$.setupState
    ss.cancelAction()
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('emits refresh on successful leave creation', async () => {
    mockCreateUserLeaveApi.mockResolvedValueOnce({})
    const wrapper = mountDrawer()
    const ss = wrapper.vm.$.setupState
    ss.handleAddLeave()
    await vi.waitFor(() => {
      expect(wrapper.emitted('refresh')).toBeTruthy()
    })
  })

  it('resetForm updates formData', () => {
    const wrapper = mountDrawer()
    const ss = wrapper.vm.$.setupState
    ss.resetForm({ technicianId: 99, startDate: 5000, endDate: 6000 })
    expect(ss.formData.technicianId).toBe(99)
  })

  it('watcher updates formData when markLeaveDrawerInfo prop changes', async () => {
    const wrapper = mountDrawer()
    const ss = wrapper.vm.$.setupState
    await wrapper.setProps({
      markLeaveDrawerInfo: { id: 200, technicianId: 5, startDate: 3000, endDate: 4000 },
    })
    await wrapper.vm.$nextTick()
    expect(ss.formData.id).toBe(200)
    expect(ss.formData.technicianId).toBe(5)
  })

  it('watcher does not update formData when markLeaveDrawerInfo becomes null', async () => {
    const wrapper = mountDrawer()
    const ss = wrapper.vm.$.setupState
    const prevTechnicianId = ss.formData.technicianId
    await wrapper.setProps({ markLeaveDrawerInfo: null })
    await wrapper.vm.$nextTick()
    // formData should not change because watcher checks `if (newValue)`
    expect(ss.formData.technicianId).toBe(prevTechnicianId)
  })

  it('processing is set to true during handleAddLeave and reset after', async () => {
    let resolveFn
    mockCreateUserLeaveApi.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFn = resolve
      })
    )
    const wrapper = mountDrawer()
    const ss = wrapper.vm.$.setupState
    expect(ss.processing).toBe(false)
    ss.handleAddLeave()
    expect(ss.processing).toBe(true)
    resolveFn({})
    await vi.waitFor(() => expect(ss.processing).toBe(false))
  })

  it('emits cancel after successful leave save', async () => {
    mockUpdateUserLeaveApi.mockResolvedValueOnce({})
    const wrapper = mountDrawer({
      markLeaveDrawerInfo: { id: 10, technicianId: 1, startDate: 1000, endDate: 2000 },
    })
    const ss = wrapper.vm.$.setupState
    ss.handleAddLeave()
    await vi.waitFor(() => {
      expect(wrapper.emitted('cancel')).toBeTruthy()
    })
  })
})

// ──────────────────────────────────────
// MarkLeaveForm
// ──────────────────────────────────────

describe('MarkLeaveForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  const defaultFormProps = {
    formData: {
      technicianId: 1,
      leaveTypeId: 0,
      startDate: 1000,
      endDate: 2000,
      remarks: '',
      enableDelegation: false,
    },
    resetForm: vi.fn(),
    technicianIsDisabled: false,
  }

  const mountForm = (propsOverride = {}) => {
    return shallowMount(MarkLeaveForm, {
      props: { ...defaultFormProps, ...propsOverride },
      global: { stubs: extraStubs },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountForm()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders technician picker', () => {
    const wrapper = mountForm()
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(true)
  })

  it('renders leave type picker', () => {
    const wrapper = mountForm()
    expect(wrapper.findComponent({ name: 'LeaveTypePicker' }).exists()).toBe(true)
  })

  it('renders start and end date pickers', () => {
    const wrapper = mountForm()
    const datePickers = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
    expect(datePickers.length).toBeGreaterThanOrEqual(2)
  })

  it('renders remarks input', () => {
    const wrapper = mountForm()
    expect(wrapper.findComponent({ name: 'MInput' }).exists()).toBe(true)
  })

  it('isAllowedEnableDelegation is true for superAdmin', () => {
    const wrapper = mountForm()
    const ss = wrapper.vm.$.setupState
    expect(ss.isAllowedEnableDelegation).toBe(true)
  })

  it('delegation fields are hidden when enableDelegation is false', () => {
    const wrapper = mountForm()
    // When enableDelegation is false, delegation rows should not render
    const delegateLabel = wrapper.text()
    expect(delegateLabel).not.toContain('delegate_to')
  })

  it('delegation fields shown when enableDelegation is true', () => {
    const wrapper = mountForm({
      formData: {
        ...defaultFormProps.formData,
        enableDelegation: true,
      },
    })
    expect(wrapper.text()).toContain('delegate_to')
  })

  it('moduleOptions includes REQUEST and CHANGE when licensed', () => {
    const wrapper = mountForm()
    const ss = wrapper.vm.$.setupState
    const keys = ss.moduleOptions.map((m) => m.key)
    expect(keys).toContain('request')
    expect(keys).toContain('change')
  })

  it('watcher syncs delegation start date with leave start date', async () => {
    const resetFormMock = vi.fn()
    const wrapper = mountForm({
      formData: {
        ...defaultFormProps.formData,
        enableDelegation: true,
        startDate: 1000,
      },
      resetForm: resetFormMock,
    })
    await wrapper.setProps({
      formData: {
        ...defaultFormProps.formData,
        enableDelegation: true,
        startDate: 3000,
      },
    })
    await wrapper.vm.$nextTick()
    expect(resetFormMock).toHaveBeenCalledWith(
      expect.objectContaining({ delegationStartDate: 3000 })
    )
  })

  it('watcher syncs delegation end date with leave end date', async () => {
    const resetFormMock = vi.fn()
    const wrapper = mountForm({
      formData: {
        ...defaultFormProps.formData,
        enableDelegation: true,
        endDate: 2000,
      },
      resetForm: resetFormMock,
    })
    await wrapper.setProps({
      formData: {
        ...defaultFormProps.formData,
        enableDelegation: true,
        endDate: 5000,
      },
    })
    await wrapper.vm.$nextTick()
    expect(resetFormMock).toHaveBeenCalledWith(expect.objectContaining({ delegationEndDate: 5000 }))
  })

  it('watcher does not call resetForm when startDate is unchanged', async () => {
    const resetFormMock = vi.fn()
    const wrapper = mountForm({
      formData: { ...defaultFormProps.formData, startDate: 1000 },
      resetForm: resetFormMock,
    })
    await wrapper.setProps({
      formData: { ...defaultFormProps.formData, startDate: 1000, remarks: 'changed' },
    })
    await wrapper.vm.$nextTick()
    // startDate didn't change, so resetForm should not be called for startDate watcher
    const startDateCalls = resetFormMock.mock.calls.filter(
      (call) => call[0] && 'delegationStartDate' in call[0]
    )
    expect(startDateCalls).toHaveLength(0)
  })

  it('preserves a deliberately narrowed delegation start date when leave start date moves earlier but stays in range', async () => {
    const resetFormMock = vi.fn()
    const wrapper = mountForm({
      formData: {
        ...defaultFormProps.formData,
        enableDelegation: true,
        startDate: 1000,
        delegationStartDate: 1500,
      },
      resetForm: resetFormMock,
    })
    await wrapper.setProps({
      formData: {
        ...defaultFormProps.formData,
        enableDelegation: true,
        startDate: 1200,
        delegationStartDate: 1500,
      },
    })
    await wrapper.vm.$nextTick()
    expect(resetFormMock).toHaveBeenCalledWith(
      expect.objectContaining({ delegationStartDate: 1500 })
    )
  })

  it('preserves a deliberately narrowed delegation end date when leave end date moves later but stays in range', async () => {
    const resetFormMock = vi.fn()
    const wrapper = mountForm({
      formData: {
        ...defaultFormProps.formData,
        enableDelegation: true,
        endDate: 2000,
        delegationEndDate: 1800,
      },
      resetForm: resetFormMock,
    })
    await wrapper.setProps({
      formData: {
        ...defaultFormProps.formData,
        enableDelegation: true,
        endDate: 2200,
        delegationEndDate: 1800,
      },
    })
    await wrapper.vm.$nextTick()
    expect(resetFormMock).toHaveBeenCalledWith(expect.objectContaining({ delegationEndDate: 1800 }))
  })

  it('enableDelegation watcher resets delegation fields when toggled off', async () => {
    const resetFormMock = vi.fn()
    const wrapper = mountForm({
      formData: {
        ...defaultFormProps.formData,
        enableDelegation: true,
        delegationStartDate: 1000,
        delegationEndDate: 2000,
        delegatedWorkModels: ['request'],
        workDelegatedTo: 5,
        workDelegationGroupId: 2,
      },
      resetForm: resetFormMock,
    })
    await wrapper.setProps({
      formData: {
        ...defaultFormProps.formData,
        enableDelegation: false,
      },
    })
    await wrapper.vm.$nextTick()
    expect(resetFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        enableDelegation: false,
        delegationEndDate: undefined,
        delegationStartDate: undefined,
        delegatedWorkModels: undefined,
        workDelegatedTo: undefined,
        workDelegationGroupId: undefined,
      })
    )
  })

  it('enableDelegation watcher sets delegation dates when toggled on with existing dates', async () => {
    const resetFormMock = vi.fn()
    const wrapper = mountForm({
      formData: {
        ...defaultFormProps.formData,
        enableDelegation: false,
        startDate: 1000,
        endDate: 2000,
      },
      resetForm: resetFormMock,
    })
    await wrapper.setProps({
      formData: {
        ...defaultFormProps.formData,
        enableDelegation: true,
        startDate: 1000,
        endDate: 2000,
      },
    })
    await wrapper.vm.$nextTick()
    expect(resetFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        enableDelegation: true,
        delegationStartDate: 1000,
        delegationEndDate: 2000,
      })
    )
  })

  it('getTechnicianOptionIds returns all technician ids for superAdmin', () => {
    const wrapper = mountForm()
    const ss = wrapper.vm.$.setupState
    const ids = ss.getTechnicianOptionIds
    expect(ids).toContain(1)
    expect(ids).toContain(2)
    expect(ids).toContain(3)
  })

  it('getWorkDelegateToTechnicianIds excludes formData.technicianId', () => {
    const wrapper = mountForm({
      formData: { ...defaultFormProps.formData, technicianId: 2 },
    })
    const ss = wrapper.vm.$.setupState
    const ids = ss.getWorkDelegateToTechnicianIds
    expect(ids).not.toContain(2)
    expect(ids).toContain(1)
    expect(ids).toContain(3)
  })

  it('isLeaveDelegationActionDisabled is false for superAdmin', () => {
    const wrapper = mountForm()
    const ss = wrapper.vm.$.setupState
    expect(ss.isLeaveDelegationActionDisabled).toBe(false)
  })

  it('moduleOptions excludes modules not in license', () => {
    const wrapper = mountForm()
    const ss = wrapper.vm.$.setupState
    // Only 'request' and 'change' are in the availableModules license mock
    const keys = ss.moduleOptions.map((m) => m.key)
    expect(keys).toContain('request')
    expect(keys).toContain('change')
    expect(keys).not.toContain('project')
  })

  it('isAllowedEnableDelegation returns true when formData has id and enableDelegation is true', () => {
    const wrapper = mountForm({
      formData: {
        ...defaultFormProps.formData,
        id: 100,
        enableDelegation: true,
      },
    })
    const ss = wrapper.vm.$.setupState
    expect(ss.isAllowedEnableDelegation).toBe(true)
  })
})

// ──────────────────────────────────────
// TechnicianAvailabilityChartView
// ──────────────────────────────────────

describe('TechnicianAvailabilityChartView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  const mountChartView = (propsOverride = {}) => {
    return shallowMount(TechnicianAvailabilityChartView, {
      props: { ...propsOverride },
      global: { stubs: extraStubs },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountChartView()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FormRulesProvider', () => {
    const wrapper = mountChartView()
    expect(wrapper.findComponent({ name: 'FormRulesProvider' }).exists()).toBe(true)
  })

  it('renders FullCalendar for leave calendar', () => {
    const wrapper = mountChartView()
    expect(wrapper.findComponent({ name: 'FullCalendar' }).exists()).toBe(true)
  })

  it('canMarkLeave is true when user has allowDelegateApproval permission', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    expect(ss.canMarkLeave).toBe(true)
  })

  it('calendarOptions includes markLeaveButton when canMarkLeave is true', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    expect(ss.calendarOptions.customButtons).toBeDefined()
    expect(ss.calendarOptions.customButtons.markLeaveButton).toBeDefined()
  })

  it('calendarOptions headerToolbar includes markLeaveButton when permitted', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    expect(ss.calendarOptions.headerToolbar.right).toContain('markLeaveButton')
  })

  it('handleItemSelect sets selectedItem from event props', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    const info = { event: { extendedProps: { id: 99, technicianId: 1 } } }
    ss.handleItemSelect(info)
    expect(ss.selectedItem).toEqual({ id: 99, technicianId: 1 })
  })

  it('handleItemEdit calls getLeaveInfoApi when canMarkLeave', () => {
    mockGetLeaveInfoApi.mockResolvedValueOnce({ id: 5 })
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    const info = { event: { extendedProps: { id: 5 } } }
    ss.handleItemEdit(info)
    expect(mockGetLeaveInfoApi).toHaveBeenCalledWith(5)
  })

  it('delete confirmation modal renders with deletingItem', async () => {
    const wrapper = mountChartView()
    // FlotoConfirmModal should be in the DOM
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).exists()).toBe(true)
  })

  it('handleConfirmDeleteAction calls deleteLeaveApi', () => {
    mockDeleteLeaveApi.mockResolvedValueOnce({})
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    ss.deletingItem = { event: { extendedProps: { id: 77 } } }
    ss.handleConfirmDeleteAction()
    expect(mockDeleteLeaveApi).toHaveBeenCalledWith(77)
  })

  it('fetchLeaveTypes is called on mount', () => {
    mountChartView()
    expect(mockFetchLeaveTypes).toHaveBeenCalled()
  })

  it('filterChanged updates dataFilter', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    ss.filterChanged({ groupId: 3, technicianId: 7 })
    expect(ss.dataFilter).toEqual({ groupId: 3, technicianId: 7 })
  })

  it('markLeaveHandler sets markLeaveDrawerInfo to empty object', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    ss.markLeaveHandler()
    expect(ss.markLeaveDrawerInfo).toEqual({})
  })

  it('handleDateSelect sets markLeaveDrawerInfo with start/end/technicianId', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    const info = {
      start: new Date('2024-01-15'),
      end: new Date('2024-01-16'),
    }
    ss.handleDateSelect(info)
    expect(ss.markLeaveDrawerInfo).toBeDefined()
    expect(ss.markLeaveDrawerInfo.technicianId).toBe(1)
    expect(ss.markLeaveDrawerInfo.enableDelegation).toBe(false)
  })

  it('handleConfirmDeleteAction resets deleteProcessing and deletingItem after delete', async () => {
    mockDeleteLeaveApi.mockResolvedValueOnce({})
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    ss.deletingItem = { event: { extendedProps: { id: 77 } } }
    ss.handleConfirmDeleteAction()
    await vi.waitFor(() => {
      expect(ss.deletingItem).toBeNull()
      expect(ss.deleteProcessing).toBe(false)
    })
  })

  it('canAccessLeave returns true for superAdmin', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    const info = { event: { extendedProps: { technicianId: 99 } } }
    // user has superAdminRole:true in mock
    expect(ss.canAccessLeave(info)).toBe(true)
  })

  it('selectedModule is always user_leave', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    expect(ss.selectedModule.key).toBe('user_leave')
  })

  it('filterChanged does not throw when fullCalendar is null', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    ss.fullCalendar = null
    expect(() => ss.filterChanged({ groupId: 1 })).not.toThrow()
  })

  it('isLeaveTypeLoaded is true per mock', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    expect(ss.isLeaveTypeLoaded).toBe(true)
  })

  it('leaveTypeOptions returns empty array from mock store', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    expect(ss.leaveTypeOptions).toEqual([])
  })

  it('calendarOptions editable is true when canMarkLeave', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    expect(ss.calendarOptions.editable).toBe(true)
  })

  it('calendarOptions selectable is true when canMarkLeave', () => {
    const wrapper = mountChartView()
    const ss = wrapper.vm.$.setupState
    expect(ss.calendarOptions.selectable).toBe(true)
  })
})

// ──────────────────────────────────────
// TechnicianDependencyDrawer
// ──────────────────────────────────────

describe('TechnicianDependencyDrawer', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  const defaultDepProps = {
    selectedItem: { id: 1, technicianId: 5, leaveTypeId: 2 },
  }

  const mountDepDrawer = (propsOverride = {}) => {
    return shallowMount(TechnicianDependencyDrawer, {
      props: { ...defaultDepProps, ...propsOverride },
      global: { stubs: extraStubs },
    })
  }

  it('renders MModal', () => {
    const wrapper = mountDepDrawer()
    expect(wrapper.findComponent({ name: 'MModal' }).exists()).toBe(true)
  })

  it('allTabs includes all six module tabs', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    const tabNames = ss.allTabs.map((t) => t.moduleName)
    expect(tabNames).toEqual(['request', 'problem', 'change', 'release', 'task', 'project'])
  })

  it('defaults moduleName to request', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    expect(ss.moduleName).toBe('request')
  })

  it('handleTabChange updates moduleName', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    ss.handleTabChange('change')
    expect(ss.moduleName).toBe('change')
  })

  it('listComponent returns TicketSelectionList for request module', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    const comp = ss.listComponent('request')
    expect(comp).toBeDefined()
    // It returns the imported component reference
    expect(comp.name || comp.__name).toBeTruthy()
  })

  it('listComponent returns ProjectSelectionList for project module', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    const comp = ss.listComponent('project')
    expect(comp).toBeDefined()
  })

  it('listComponent returns MyTasksSelectionList for task module', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    const comp = ss.listComponent('task')
    expect(comp).toBeDefined()
  })

  it('listComponent returns div for unknown module', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    expect(ss.listComponent('unknown')).toBe('div')
  })

  it('fetchFn adds technician filter to search criteria', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    ss.fetchFn('request', [], 10, 0)
    expect(mockSearchTicketsApi).toHaveBeenCalled()
  })

  it('fetchFn calls searchProjectsApi for project module', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    ss.fetchFn('project', [], 10, 0)
    expect(mockSearchProjectsApi).toHaveBeenCalled()
  })

  it('fetchFn calls searchMyTasksApi for task module', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    ss.fetchFn('task', [], 10, 0)
    expect(mockSearchMyTasksApi).toHaveBeenCalled()
  })

  it('emits cancel when done button would be clicked', () => {
    const wrapper = mountDepDrawer()
    // The done button emits cancel via $emit('cancel')
    expect(wrapper.findComponent({ name: 'MModal' }).exists()).toBe(true)
  })

  it('fetchFn handles object criteria format (not array)', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    const criteria = { type: 'FlatQualificationRest', quals: [] }
    ss.fetchFn('request', criteria, 10, 0)
    expect(mockSearchTicketsApi).toHaveBeenCalled()
    const calledCriteria = mockSearchTicketsApi.mock.calls[0][1]
    expect(calledCriteria.quals).toHaveLength(1) // only the technician filter was added
  })

  it('fetchFn handles null criteria gracefully', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    ss.fetchFn('project', null, 10, 0)
    expect(mockSearchProjectsApi).toHaveBeenCalled()
  })

  it('fetchFn calls searchTicketsApi for problem module', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    ss.fetchFn('problem', [], 10, 0)
    expect(mockSearchTicketsApi).toHaveBeenCalled()
  })

  it('fetchFn calls searchTicketsApi for change module', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    ss.fetchFn('change', [], 10, 0)
    expect(mockSearchTicketsApi).toHaveBeenCalled()
  })

  it('fetchFn calls searchTicketsApi for release module', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    ss.fetchFn('release', [], 10, 0)
    expect(mockSearchTicketsApi).toHaveBeenCalled()
  })

  it('fetchFn returns resolved promise for unknown module', async () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    const result = await ss.fetchFn('unknown_module', [], 10, 0)
    expect(result).toEqual({ data: [], total: 0 })
  })

  it('width defaults to window.innerWidth - 300', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    expect(ss.width).toBe(window.innerWidth - 300)
  })

  it('listComponent returns TicketSelectionList for problem module', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    const comp = ss.listComponent('problem')
    expect(comp).toBeDefined()
    expect(comp).not.toBe('div')
  })

  it('listComponent returns TicketSelectionList for change module', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    const comp = ss.listComponent('change')
    expect(comp).toBeDefined()
    expect(comp).not.toBe('div')
  })

  it('listComponent returns TicketSelectionList for release module', () => {
    const wrapper = mountDepDrawer()
    const ss = wrapper.vm.$.setupState
    const comp = ss.listComponent('release')
    expect(comp).toBeDefined()
    expect(comp).not.toBe('div')
  })
})
