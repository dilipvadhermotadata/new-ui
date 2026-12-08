import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// Companion to components.test.js, which pins the auth user to a superAdmin at
// module scope and so cannot reach the permission branches below.

const authUser = vi.hoisted(() => ({ value: {} }))
const allowedModules = vi.hoisted(() => ({ value: [] }))
const technicians = vi.hoisted(() => ({ value: [] }))
const api = vi.hoisted(() => ({
  searchCalendarApi: vi.fn().mockResolvedValue({ items: [] }),
  initialEventAdapterForCalendar: vi.fn(() => ['adapted']),
  deleteLeaveApi: vi.fn().mockResolvedValue({}),
  getLeaveInfoApi: vi.fn().mockResolvedValue({ id: 42 }),
}))
const mockFetchLeaveTypes = vi.hoisted(() => vi.fn().mockResolvedValue())

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@state/auth/helpers', () => ({ useAuthComputed: () => ({ user: authUser }) }))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: allowedModules }),
}))
vi.mock('@state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions: technicians }),
}))
vi.mock('@state/leave-type/helpers', () => ({
  useLeaveTypeStore: () => ({ options: [], isLeaveTypeLoaded: true }),
  useLeaveTypeMethods: () => ({ fetchLeaveTypes: mockFetchLeaveTypes }),
}))

vi.mock('@constants', () => ({ default: { USER: 'user', USER_LEAVE: 'user_leave' } }))

vi.mock('../calendar-api', () => api)

vi.mock('@components/full-calendar/full-calendar.vue', () => ({
  default: {
    name: 'FullCalendar',
    props: ['calendarOptions'],
    methods: { refresh() {} },
    template: '<div />',
  },
}))
vi.mock('../components/calendar-filter.vue', () => ({
  default: { name: 'CalendarFilter', template: '<div />' },
}))
vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>' },
}))
vi.mock('@components/data-picker/leave-type-picker.vue', () => ({
  default: { name: 'LeaveTypePicker', template: '<div />' },
}))
vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />' },
}))
vi.mock('../components/technician-dependency-drawer.vue', () => ({
  default: { name: 'TechnicianDependencyDrawer', template: '<div />' },
}))
vi.mock('../components/mark-leave-drawer.vue', () => ({
  default: { name: 'MarkLeaveDrawer', template: '<div />' },
}))

import ChartView from '../components/technician-availability-chart-view.vue'

const ME = 7
const MY_REPORT = 8
const STRANGER = 9

const asUser = (overrides = {}) => ({
  id: ME,
  superAdminRole: false,
  allowDelegateApproval: false,
  allowDelegateApprovalTeam: false,
  ...overrides,
})

// shallowMount auto-stubs children, which would drop the refresh() the
// component calls through its fullCalendar template ref.
const calendarRefresh = vi.fn()
const FullCalendarStub = {
  name: 'FullCalendar',
  props: ['calendarOptions'],
  methods: { refresh: calendarRefresh },
  template: '<div />',
}

const setup = (user = {}, modules = []) => {
  authUser.value = asUser(user)
  allowedModules.value = modules
  const wrapper = shallowMount(ChartView, {
    props: { initialDate: 1000 },
    global: { stubs: { FullCalendar: FullCalendarStub } },
  })
  return { wrapper, ss: wrapper.vm.$.setupState }
}

const leaveEvent = (technicianId, id = 1) => ({
  event: { extendedProps: { technicianId, id } },
})

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  technicians.value = [
    { id: ME, managerId: 0 },
    { id: MY_REPORT, managerId: ME },
    { id: STRANGER, managerId: 99 },
  ]
})

describe('TechnicianAvailabilityChartView — canMarkLeave', () => {
  it.each([
    ['a super admin', { superAdminRole: true }, []],
    ['a self delegator', { allowDelegateApproval: true }, []],
    ['a team delegator', { allowDelegateApprovalTeam: true }, []],
    ['a user administrator', {}, ['admin.users']],
  ])('allows marking leave for %s', (_label, user, modules) => {
    expect(setup(user, modules).ss.canMarkLeave).toBe(true)
  })

  it('blocks marking leave for a plain technician', () => {
    expect(setup({}, ['request']).ss.canMarkLeave).toBe(false)
  })
})

describe('TechnicianAvailabilityChartView — calendarOptions', () => {
  it('adds the mark-leave button and makes the calendar editable when permitted', () => {
    const { ss } = setup({ superAdminRole: true })
    expect(ss.calendarOptions.customButtons.markLeaveButton).toBeDefined()
    expect(ss.calendarOptions.headerToolbar.right).toContain('markLeaveButton')
    expect(ss.calendarOptions.editable).toBe(true)
    expect(ss.calendarOptions.selectable).toBe(true)
  })

  it('omits the mark-leave button and locks the calendar when not permitted', () => {
    const { ss } = setup({})
    expect(ss.calendarOptions.customButtons).toBeUndefined()
    expect(ss.calendarOptions.headerToolbar.right).toBe('dayGridWeek,dayGridMonth')
    expect(ss.calendarOptions.editable).toBe(false)
    expect(ss.calendarOptions.selectable).toBe(false)
  })

  it('passes the initialDate prop through to the calendar', () => {
    expect(setup({}).ss.calendarOptions.initialDate).toBe(1000)
  })

  it('opens an empty mark-leave drawer from the custom button', () => {
    const { ss } = setup({ superAdminRole: true })
    ss.calendarOptions.customButtons.markLeaveButton.click()
    expect(ss.markLeaveDrawerInfo).toEqual({})
  })

  it('fetches events for the requested window and adapts them', async () => {
    const { ss } = setup({ superAdminRole: true })
    api.searchCalendarApi.mockResolvedValueOnce({ items: [{ id: 1 }] })
    const success = vi.fn()
    ss.calendarOptions.events(
      { startStr: '2026-01-01T00:00:00Z', endStr: '2026-02-01T00:00:00Z' },
      success,
      vi.fn()
    )
    await vi.waitFor(() => expect(success).toHaveBeenCalledWith(['adapted']))
    const [moduleName, payload] = api.searchCalendarApi.mock.calls[0]
    expect(moduleName).toBe('user_leave')
    expect(payload.startDate).toBe(Date.UTC(2026, 0, 1))
    expect(payload.endDate).toBe(Date.UTC(2026, 1, 1))
    expect(payload.evaluationKey).toBe('endDate')
    expect(payload.dataFilter).toMatchObject({ moduleName: 'user_leave' })
  })

  it('sends the active filter with the event query', async () => {
    const { ss } = setup({ superAdminRole: true })
    ss.filterChanged({ groupId: 3, technicianId: MY_REPORT })
    ss.calendarOptions.events({ startStr: '2026-01-01', endStr: '2026-01-31' }, vi.fn(), vi.fn())
    await vi.waitFor(() => expect(api.searchCalendarApi).toHaveBeenCalled())
    expect(api.searchCalendarApi.mock.calls[0][1].dataFilter).toMatchObject({
      groupId: 3,
      technicianId: MY_REPORT,
    })
  })

  it('marks the module disabled when the user module is not licensed', () => {
    expect(setup({}, []).ss.selectedModule.disabled).toBe(true)
    expect(setup({}, ['user']).ss.selectedModule.disabled).toBe(false)
  })
})

describe('TechnicianAvailabilityChartView — canAccessLeave', () => {
  it('grants a super admin access to any leave', () => {
    expect(setup({ superAdminRole: true }).ss.canAccessLeave(leaveEvent(STRANGER))).toBe(true)
  })

  it('grants a team-only delegator access to a direct report leave', () => {
    const { ss } = setup({ allowDelegateApprovalTeam: true })
    expect(ss.canAccessLeave(leaveEvent(MY_REPORT))).toBe(true)
  })

  it('denies a team-only delegator access to an outsider leave', () => {
    const { ss } = setup({ allowDelegateApprovalTeam: true })
    expect(ss.canAccessLeave(leaveEvent(STRANGER))).toBe(false)
  })

  it('grants a self-only delegator access to their own leave', () => {
    const { ss } = setup({ allowDelegateApproval: true })
    expect(ss.canAccessLeave(leaveEvent(ME))).toBe(true)
  })

  it('denies a self-only delegator access to another leave', () => {
    const { ss } = setup({ allowDelegateApproval: true })
    expect(ss.canAccessLeave(leaveEvent(MY_REPORT))).toBe(false)
  })

  it.each([
    ['their own', ME, true],
    ['a direct report', MY_REPORT, true],
    ['an outsider', STRANGER, false],
  ])('resolves %s leave for a full delegator', (_label, technicianId, expected) => {
    const { ss } = setup({ allowDelegateApproval: true, allowDelegateApprovalTeam: true })
    expect(ss.canAccessLeave(leaveEvent(technicianId))).toBe(expected)
  })

  it('denies a technician with no delegation permissions', () => {
    expect(setup({}).ss.canAccessLeave(leaveEvent(ME))).toBe(false)
  })

  it('denies access when the leave technician is not in the technician list', () => {
    const { ss } = setup({ allowDelegateApprovalTeam: true })
    expect(ss.canAccessLeave(leaveEvent(404))).toBe(false)
  })
})

describe('TechnicianAvailabilityChartView — handlers', () => {
  it('selects an item by its extended props', () => {
    const { ss } = setup({ superAdminRole: true })
    ss.handleItemSelect({ event: { extendedProps: { id: 5, technicianId: ME } } })
    expect(ss.selectedItem).toEqual({ id: 5, technicianId: ME })
  })

  it('loads the full leave record before opening the edit drawer', async () => {
    const { ss } = setup({ superAdminRole: true })
    ss.handleItemEdit(leaveEvent(ME, 42))
    await vi.waitFor(() => expect(ss.markLeaveDrawerInfo).toEqual({ id: 42 }))
    expect(api.getLeaveInfoApi).toHaveBeenCalledWith(42)
  })

  it('does not open the edit drawer without permission', () => {
    const { ss } = setup({})
    ss.handleItemEdit(leaveEvent(ME, 42))
    expect(api.getLeaveInfoApi).not.toHaveBeenCalled()
    expect(ss.markLeaveDrawerInfo).toBeNull()
  })

  it('does not open the create drawer without permission', () => {
    const { ss } = setup({})
    ss.markLeaveHandler()
    expect(ss.markLeaveDrawerInfo).toBeNull()
  })

  it('seeds a new leave from the selected date range', () => {
    const { ss } = setup({ superAdminRole: true })
    const start = new Date('2026-03-01T00:00:00Z')
    const end = new Date('2026-03-03T00:00:00Z')
    ss.handleDateSelect({ start, end })
    expect(ss.markLeaveDrawerInfo).toEqual({
      startDate: start.valueOf(),
      // FullCalendar end dates are exclusive, so the stored end is the last
      // millisecond of the previous day.
      endDate: end.valueOf() - 1,
      technicianId: ME,
      enableDelegation: false,
    })
  })

  it('ignores a date selection without permission', () => {
    const { ss } = setup({})
    ss.handleDateSelect({ start: new Date(), end: new Date() })
    expect(ss.markLeaveDrawerInfo).toBeNull()
  })

  it('deletes the pending leave and clears the processing state', async () => {
    const { ss } = setup({ superAdminRole: true })
    ss.deletingItem = leaveEvent(ME, 77)
    ss.handleConfirmDeleteAction()
    await vi.waitFor(() => expect(ss.deleteProcessing).toBe(false))
    expect(api.deleteLeaveApi).toHaveBeenCalledWith(77)
    expect(ss.deletingItem).toBeNull()
    expect(calendarRefresh).toHaveBeenCalled()
  })

  it('refreshes the calendar when the filter changes', async () => {
    const { ss } = setup({ superAdminRole: true })
    ss.filterChanged({ groupId: 3, technicianId: MY_REPORT })
    expect(ss.dataFilter).toEqual({ groupId: 3, technicianId: MY_REPORT })
    await vi.waitFor(() => expect(calendarRefresh).toHaveBeenCalled())
  })

  it('fetches leave types on mount', () => {
    setup({})
    expect(mockFetchLeaveTypes).toHaveBeenCalled()
  })
})
