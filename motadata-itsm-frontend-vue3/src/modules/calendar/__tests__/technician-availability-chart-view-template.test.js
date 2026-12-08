import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

// Covers the header, the eventContent slot and the drawer/confirm wiring, none
// of which render under the shallowMount used elsewhere.

const authUser = vi.hoisted(() => ({ current: null }))
const allowedModules = vi.hoisted(() => ({ current: null }))
const technicians = vi.hoisted(() => ({ current: null }))
const api = vi.hoisted(() => ({
  searchCalendarApi: vi.fn().mockResolvedValue({ items: [] }),
  initialEventAdapterForCalendar: vi.fn(() => []),
  deleteLeaveApi: vi.fn().mockResolvedValue({}),
  getLeaveInfoApi: vi.fn().mockResolvedValue({ id: 42 }),
}))
const mockFetchLeaveTypes = vi.hoisted(() => vi.fn().mockResolvedValue())

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

vi.mock('@state/auth/helpers', async () => {
  const { ref } = await import('vue')
  authUser.current = ref({ id: 7, scope: 'global_access', superAdminRole: true })
  return { useAuthComputed: () => ({ user: authUser.current }) }
})
vi.mock('@state/preference/helpers', async () => {
  const { ref } = await import('vue')
  allowedModules.current = ref(['admin.users', 'user'])
  return { usePreferenceComputed: () => ({ myAllowedModules: allowedModules.current }) }
})
vi.mock('@state/technician/helpers', async () => {
  const { ref } = await import('vue')
  technicians.current = ref([{ id: 7, managerId: 0 }])
  return { useTechnicianComputed: () => ({ technicianOptions: technicians.current }) }
})
vi.mock('@state/leave-type/helpers', () => ({
  useLeaveTypeStore: () => ({ options: [], isLeaveTypeLoaded: true }),
  useLeaveTypeMethods: () => ({ fetchLeaveTypes: mockFetchLeaveTypes }),
}))
vi.mock('@constants', () => ({ default: { USER: 'user', USER_LEAVE: 'user_leave' } }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('../calendar-api', () => api)
vi.mock('@components/full-calendar/full-calendar.vue', () => ({
  default: { name: 'FullCalendar', props: ['calendarOptions'], template: '<div />' },
}))
vi.mock('../components/calendar-filter.vue', () => ({
  default: {
    name: 'CalendarFilter',
    props: ['value', 'availableModules'],
    emits: ['change', 'close', 'update:value'],
    template: '<div class="calendar-filter" />',
  },
}))
vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', props: ['moduleName'], template: '<div><slot /></div>' },
}))
vi.mock('@components/data-picker/leave-type-picker.vue', () => ({
  default: {
    name: 'LeaveTypePicker',
    props: ['modelValue'],
    template: '<div class="leave-type" />',
  },
}))
vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', props: ['modelValue'], template: '<div class="company" />' },
}))
vi.mock('../components/technician-dependency-drawer.vue', () => ({
  default: {
    name: 'TechnicianDependencyDrawer',
    props: ['selectedItem'],
    emits: ['cancel'],
    template: '<div class="dependency-drawer" />',
  },
}))
vi.mock('../components/mark-leave-drawer.vue', () => ({
  default: {
    name: 'MarkLeaveDrawer',
    props: ['markLeaveDrawerInfo'],
    emits: ['cancel', 'refresh'],
    template: '<div class="mark-leave-drawer" />',
  },
}))

import ChartView from '../components/technician-availability-chart-view.vue'

const ME = 7
const STRANGER = 9
const calendarRefresh = vi.fn()

const leaveInfo = (technicianId = ME) => ({
  event: {
    extendedProps: {
      id: 5,
      technicianId,
      leaveTypeId: 2,
      remarks: 'Annual leave',
      startDate: 1000,
      endDate: 2000,
    },
  },
})

const stubs = {
  FlotoPageHeader: {
    name: 'FlotoPageHeader',
    template:
      '<div class="page-header"><slot name="after-title" /><slot name="additional-rows" /><slot /></div>',
  },
  MTooltip: {
    name: 'MTooltip',
    template: '<div class="tooltip"><slot name="trigger" /><slot /></div>',
  },
  FlotoExpand: { name: 'FlotoExpand', template: '<div><slot /></div>' },
  FlotoContentLoader: { name: 'FlotoContentLoader', template: '<div><slot /></div>' },
  MCol: { name: 'MCol', template: '<div><slot /></div>' },
  MButton: { name: 'MButton', template: '<button><slot /></button>' },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-icon="name" />' },
  MDivider: { name: 'MDivider', template: '<hr />' },
  FlotoUserAvatar: {
    name: 'FlotoUserAvatar',
    props: ['userId'],
    template: '<div class="avatar" />',
  },
  FlotoTechnicianPicker: { name: 'FlotoTechnicianPicker', template: '<div class="tech-picker" />' },
  FlotoTechnicianGroupPicker: {
    name: 'FlotoTechnicianGroupPicker',
    template: '<div class="group-picker" />',
  },
  FlotoConfirmModal: {
    name: 'FlotoConfirmModal',
    props: ['open', 'processing'],
    emits: ['cancel', 'confirm'],
    template: '<div class="confirm-modal"><slot name="icon" /><slot name="message" /></div>',
  },
  FullCalendar: {
    name: 'FullCalendar',
    props: ['calendarOptions'],
    methods: { refresh: calendarRefresh },
    template: '<div class="full-calendar"><slot name="eventContent" :event="sample" /></div>',
    data: () => ({ sample: leaveInfo() }),
  },
}

const mountView = (over = {}) =>
  mount(ChartView, {
    props: { initialDate: 1000 },
    global: { stubs: { ...stubs, ...over } },
  })

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  authUser.current.value = { id: ME, scope: 'global_access', superAdminRole: true }
  allowedModules.current.value = ['admin.users', 'user']
  technicians.current.value = [{ id: ME, managerId: 0 }]
})

describe('TechnicianAvailabilityChartView — header', () => {
  it('refreshes from the refresh button', async () => {
    const wrapper = mountView()
    calendarRefresh.mockClear()
    await wrapper.find('.tooltip button').trigger('click')
    expect(calendarRefresh).toHaveBeenCalled()
  })

  it('shows the group and technician chips for an unrestricted user', () => {
    const wrapper = mountView()
    expect(wrapper.find('.group-picker').exists()).toBe(true)
    expect(wrapper.find('.tech-picker').exists()).toBe(true)
  })

  it('hides the chips and the filter toggle for a restricted user', () => {
    authUser.current.value = { id: ME, scope: 'restricted', superAdminRole: true }
    const wrapper = mountView()
    expect(wrapper.find('.group-picker').exists()).toBe(false)
    expect(wrapper.findAll('.page-header button')).toHaveLength(1)
  })

  it('shows the company chip only once a company is filtered', async () => {
    const wrapper = mountView()
    expect(wrapper.find('.company').exists()).toBe(false)
    wrapper.vm.$.setupState.dataFilter = { groupId: 0, technicianId: 0, companyId: 4 }
    await nextTick()
    expect(wrapper.find('.company').exists()).toBe(true)
  })
})

describe('TechnicianAvailabilityChartView — filter row', () => {
  const openFilter = async (wrapper) => {
    await wrapper.findAll('.page-header button').at(-1).trigger('click')
    return wrapper.findComponent({ name: 'CalendarFilter' })
  }

  it('stays collapsed until the filter button is clicked', () => {
    expect(mountView().findComponent({ name: 'CalendarFilter' }).exists()).toBe(false)
  })

  it('expands and collapses on the filter button', async () => {
    const wrapper = mountView()
    expect((await openFilter(wrapper)).exists()).toBe(true)
    await wrapper.findAll('.page-header button').at(-1).trigger('click')
    expect(wrapper.findComponent({ name: 'CalendarFilter' }).exists()).toBe(false)
  })

  it('collapses when the filter emits close', async () => {
    const wrapper = mountView()
    const filter = await openFilter(wrapper)
    await filter.vm.$emit('close')
    await nextTick()
    expect(wrapper.findComponent({ name: 'CalendarFilter' }).exists()).toBe(false)
  })

  it('applies a filter change and refreshes', async () => {
    const wrapper = mountView()
    const filter = await openFilter(wrapper)
    calendarRefresh.mockClear()
    await filter.vm.$emit('change', { groupId: 2, technicianId: 3 })
    expect(wrapper.vm.$.setupState.dataFilter).toEqual({ groupId: 2, technicianId: 3 })
    await vi.waitFor(() => expect(calendarRefresh).toHaveBeenCalled())
  })
})

describe('TechnicianAvailabilityChartView — event content', () => {
  it('renders the technician, leave type and remarks', () => {
    const wrapper = mountView()
    expect(wrapper.find('.full-calendar .avatar').exists()).toBe(true)
    expect(wrapper.find('.full-calendar .leave-type').exists()).toBe(true)
    expect(wrapper.text()).toContain('Annual leave')
  })

  it('renders the leave window through the datetime filter', () => {
    const wrapper = mountView()
    expect(wrapper.text()).toContain('dt:1000')
    expect(wrapper.text()).toContain('dt:2000')
  })

  it('opens the dependency drawer when the event is clicked', async () => {
    const wrapper = mountView()
    await wrapper.find('.full-calendar .cursor-pointer').trigger('click')
    const drawer = wrapper.findComponent({ name: 'TechnicianDependencyDrawer' })
    expect(drawer.exists()).toBe(true)
    expect(drawer.props('selectedItem')).toMatchObject({ id: 5, technicianId: ME })
  })

  it('closes the dependency drawer on cancel', async () => {
    const wrapper = mountView()
    await wrapper.find('.full-calendar .cursor-pointer').trigger('click')
    await wrapper.findComponent({ name: 'TechnicianDependencyDrawer' }).vm.$emit('cancel')
    await nextTick()
    expect(wrapper.findComponent({ name: 'TechnicianDependencyDrawer' }).exists()).toBe(false)
  })

  it('offers edit and delete on a leave the user may access', () => {
    const wrapper = mountView()
    expect(wrapper.find('#edit-btn').exists()).toBe(true)
    expect(wrapper.find('#delete-btn').exists()).toBe(true)
  })

  it('hides edit and delete on a leave the user may not access', () => {
    authUser.current.value = { id: ME, scope: 'global_access', superAdminRole: false }
    const wrapper = mountView({
      FullCalendar: { ...stubs.FullCalendar, data: () => ({ sample: leaveInfo(STRANGER) }) },
    })
    expect(wrapper.find('#edit-btn').exists()).toBe(false)
    expect(wrapper.find('#delete-btn').exists()).toBe(false)
  })

  it('loads the leave record when edit is clicked', async () => {
    const wrapper = mountView()
    await wrapper.find('#edit-btn').trigger('click')
    await vi.waitFor(() =>
      expect(wrapper.findComponent({ name: 'MarkLeaveDrawer' }).exists()).toBe(true)
    )
    expect(api.getLeaveInfoApi).toHaveBeenCalledWith(5)
  })
})

describe('TechnicianAvailabilityChartView — delete confirmation', () => {
  const armDelete = async (wrapper) => {
    await wrapper.find('#delete-btn').trigger('click')
    return wrapper.findComponent({ name: 'FlotoConfirmModal' })
  }

  it('keeps the confirmation closed until delete is clicked', () => {
    expect(mountView().findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
  })

  it('opens the confirmation from the delete icon', async () => {
    const wrapper = mountView()
    expect((await armDelete(wrapper)).props('open')).toBe(true)
  })

  it('dismisses the confirmation on cancel without deleting', async () => {
    const wrapper = mountView()
    const modal = await armDelete(wrapper)
    await modal.vm.$emit('cancel')
    await nextTick()
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
    expect(api.deleteLeaveApi).not.toHaveBeenCalled()
  })

  it('deletes the leave and refreshes on confirm', async () => {
    const wrapper = mountView()
    const modal = await armDelete(wrapper)
    calendarRefresh.mockClear()
    await modal.vm.$emit('confirm')
    await vi.waitFor(() => expect(api.deleteLeaveApi).toHaveBeenCalledWith(5))
    await vi.waitFor(() => expect(calendarRefresh).toHaveBeenCalled())
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
  })
})

describe('TechnicianAvailabilityChartView — mark leave drawer', () => {
  const openDrawer = async (wrapper) => {
    wrapper.vm.$.setupState.markLeaveDrawerInfo = { id: 3 }
    await nextTick()
    return wrapper.findComponent({ name: 'MarkLeaveDrawer' })
  }

  it('stays hidden until a leave is being marked', () => {
    expect(mountView().findComponent({ name: 'MarkLeaveDrawer' }).exists()).toBe(false)
  })

  it('closes on cancel', async () => {
    const wrapper = mountView()
    await (await openDrawer(wrapper)).vm.$emit('cancel')
    await nextTick()
    expect(wrapper.findComponent({ name: 'MarkLeaveDrawer' }).exists()).toBe(false)
  })

  it('refreshes the calendar on refresh', async () => {
    const wrapper = mountView()
    const drawer = await openDrawer(wrapper)
    calendarRefresh.mockClear()
    await drawer.vm.$emit('refresh')
    expect(calendarRefresh).toHaveBeenCalled()
  })
})
