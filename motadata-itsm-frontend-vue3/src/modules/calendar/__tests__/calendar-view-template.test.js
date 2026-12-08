import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

// components.test.js drives this component through shallowMount, so its
// header/toolbar/eventContent slots never render and none of the template
// handlers or the module-init watcher branches are reached.

const authUser = vi.hoisted(() => ({ current: null }))
const api = vi.hoisted(() => ({
  searchCalendarApi: vi.fn().mockResolvedValue({ items: [] }),
  initialEventAdapterForCalendar: vi.fn(() => ['adapted']),
}))
const initTicket = vi.hoisted(() => vi.fn().mockResolvedValue())
const initProject = vi.hoisted(() => vi.fn().mockResolvedValue())
const initTask = vi.hoisted(() => vi.fn().mockResolvedValue())

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@state/auth/helpers', async () => {
  const { ref } = await import('vue')
  authUser.current = ref({ id: 1, scope: 'global_access' })
  return { useAuthComputed: () => ({ user: authUser.current }) }
})
vi.mock('@filters', () => ({
  useFilters: () => ({ dateTime: (v) => `dt:${v}` }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    TASK: 'task',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
  },
}))
vi.mock('../calendar-api', () => api)
vi.mock('@/modules/ticket/composables/useInitTicketModule', () => ({
  useInitTicketModule: () => initTicket,
}))
vi.mock('@/modules/project/composables/useInitProjectModule', () => ({
  useInitProjectModule: () => initProject,
}))
vi.mock('@/modules/my-tasks/composables/useInitTaskModule', () => ({
  useInitTaskModule: () => initTask,
}))
vi.mock('@components/kanban-view/kanban-edit-modal.vue', () => ({
  default: {
    name: 'KanbanEditModal',
    props: ['moduleName', 'editingItem'],
    emits: ['cancel', 'submit'],
    template: '<div class="kanban-edit-modal" />',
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
vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', props: ['modelValue', 'textOnly'], template: '<div />' },
}))
vi.mock('@components/full-calendar/full-calendar.vue', () => ({
  default: { name: 'FullCalendar', props: ['calendarOptions'], template: '<div />' },
}))

import CalendarView from '../components/calendar-view.vue'

const calendarRefresh = vi.fn()

// Slot-rendering stubs — the global ones only render the default slot, which
// hides the header, the filter row and the event content entirely.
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
  FlotoTechnicianPicker: { name: 'FlotoTechnicianPicker', template: '<div class="tech-picker" />' },
  FlotoTechnicianGroupPicker: {
    name: 'FlotoTechnicianGroupPicker',
    template: '<div class="group-picker" />',
  },
  FullCalendar: {
    name: 'FullCalendar',
    props: ['calendarOptions'],
    methods: { refresh: calendarRefresh },
    template: '<div class="full-calendar"><slot name="eventContent" :event="sample" /></div>',
    data: () => ({
      sample: {
        timeText: '9:00 AM',
        event: { title: 'Deploy window', extendedProps: { id: 5, dueBy: 1700000000000 } },
      },
    }),
  },
}

const mountView = (props = {}) =>
  mount(CalendarView, { props: { initialDate: 1000, ...props }, global: { stubs } })

// The moduleName watcher fires immediately and awaits an init composable.
const mountReady = async (props) => {
  const wrapper = mountView(props)
  await nextTick()
  await nextTick()
  return wrapper
}

const setModule = async (wrapper, moduleName) => {
  wrapper.vm.$.setupState.dataFilter = { groupId: 0, technicianId: 0, moduleName }
  await nextTick()
  await nextTick()
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  authUser.current.value = { id: 1, scope: 'global_access' }
})

describe('CalendarView — header toolbar', () => {
  it('refreshes the calendar from the refresh button', async () => {
    const wrapper = await mountReady()
    calendarRefresh.mockClear()
    await wrapper.find('.tooltip button').trigger('click')
    expect(calendarRefresh).toHaveBeenCalled()
  })

  it('names the selected module in the toolbar', async () => {
    const wrapper = await mountReady()
    // the first available module is auto-selected by the immediate watcher
    expect(wrapper.text()).toContain('request')
  })

  it('shows the group and technician chips for an unrestricted user', async () => {
    const wrapper = await mountReady()
    expect(wrapper.find('.group-picker').exists()).toBe(true)
    expect(wrapper.find('.tech-picker').exists()).toBe(true)
  })

  it('hides the group and technician chips for a restricted user', async () => {
    authUser.current.value = { id: 1, scope: 'restricted' }
    const wrapper = await mountReady()
    expect(wrapper.find('.group-picker').exists()).toBe(false)
    expect(wrapper.find('.tech-picker').exists()).toBe(false)
  })

  it('shows the company chip only once a company is filtered', async () => {
    const wrapper = await mountReady()
    expect(wrapper.findComponent({ name: 'CompanyPicker' }).exists()).toBe(false)
    wrapper.vm.$.setupState.dataFilter = {
      groupId: 0,
      technicianId: 0,
      moduleName: 'request',
      companyId: 3,
    }
    await nextTick()
    expect(wrapper.findComponent({ name: 'CompanyPicker' }).exists()).toBe(true)
  })
})

describe('CalendarView — filter row', () => {
  it('keeps the filter row collapsed until the filter button is clicked', async () => {
    const wrapper = await mountReady()
    expect(wrapper.findComponent({ name: 'CalendarFilter' }).exists()).toBe(false)
  })

  it('expands the filter row from the filter button', async () => {
    const wrapper = await mountReady()
    await wrapper.findAll('.page-header button').at(-1).trigger('click')
    expect(wrapper.findComponent({ name: 'CalendarFilter' }).exists()).toBe(true)
  })

  it('collapses the filter row again on a second click', async () => {
    const wrapper = await mountReady()
    const button = wrapper.findAll('.page-header button').at(-1)
    await button.trigger('click')
    await button.trigger('click')
    expect(wrapper.findComponent({ name: 'CalendarFilter' }).exists()).toBe(false)
  })

  it('collapses the filter row when the filter emits close', async () => {
    const wrapper = await mountReady()
    await wrapper.findAll('.page-header button').at(-1).trigger('click')
    await wrapper.findComponent({ name: 'CalendarFilter' }).vm.$emit('close')
    await nextTick()
    expect(wrapper.findComponent({ name: 'CalendarFilter' }).exists()).toBe(false)
  })

  it('applies a filter change and refreshes the calendar', async () => {
    const wrapper = await mountReady()
    await wrapper.findAll('.page-header button').at(-1).trigger('click')
    calendarRefresh.mockClear()
    await wrapper
      .findComponent({ name: 'CalendarFilter' })
      .vm.$emit('change', { groupId: 4, technicianId: 9, moduleName: 'change' })
    expect(wrapper.vm.$.setupState.dataFilter).toMatchObject({ groupId: 4, technicianId: 9 })
    await vi.waitFor(() => expect(calendarRefresh).toHaveBeenCalled())
  })

  it('offers every non-disabled module to the filter', async () => {
    const wrapper = await mountReady()
    await wrapper.findAll('.page-header button').at(-1).trigger('click')
    const keys = wrapper
      .findComponent({ name: 'CalendarFilter' })
      .props('availableModules')
      .map((m) => m.key)
    expect(keys).toEqual(['request', 'task', 'problem', 'change', 'release', 'project'])
  })
})

describe('CalendarView — event content', () => {
  it('renders the event time and title', async () => {
    const wrapper = await mountReady()
    expect(wrapper.text()).toContain('9:00 AM')
    expect(wrapper.text()).toContain('Deploy window')
  })

  it('renders the due date from the module evaluation key', async () => {
    const wrapper = await mountReady()
    expect(wrapper.text()).toContain('dt:1700000000000')
  })

  it('opens the edit modal when the event title is clicked', async () => {
    const wrapper = await mountReady()
    await wrapper.find('.full-calendar .cursor-pointer').trigger('click')
    expect(wrapper.vm.$.setupState.editingItem).toEqual({ id: 5, dueBy: 1700000000000 })
    expect(wrapper.findComponent({ name: 'KanbanEditModal' }).exists()).toBe(true)
  })

  it('opens the edit modal from the tooltip link too', async () => {
    const wrapper = await mountReady()
    await wrapper.find('.full-calendar a').trigger('click')
    expect(wrapper.vm.$.setupState.editingItem).toEqual({ id: 5, dueBy: 1700000000000 })
  })
})

describe('CalendarView — edit modal', () => {
  const openModal = async () => {
    const wrapper = await mountReady()
    await wrapper.find('.full-calendar .cursor-pointer').trigger('click')
    return wrapper
  }

  it('passes the active module to the modal', async () => {
    const wrapper = await openModal()
    expect(wrapper.findComponent({ name: 'KanbanEditModal' }).props('moduleName')).toBe('request')
  })

  it('closes the modal on cancel without refreshing', async () => {
    const wrapper = await openModal()
    calendarRefresh.mockClear()
    await wrapper.findComponent({ name: 'KanbanEditModal' }).vm.$emit('cancel')
    await nextTick()
    expect(wrapper.vm.$.setupState.editingItem).toBeNull()
    expect(calendarRefresh).not.toHaveBeenCalled()
  })

  it('closes the modal and refreshes on submit', async () => {
    const wrapper = await openModal()
    calendarRefresh.mockClear()
    await wrapper.findComponent({ name: 'KanbanEditModal' }).vm.$emit('submit')
    await nextTick()
    expect(wrapper.vm.$.setupState.editingItem).toBeNull()
    expect(calendarRefresh).toHaveBeenCalled()
  })
})

describe('CalendarView — module initialisation', () => {
  it('initialises the ticket module for request by default', async () => {
    await mountReady()
    expect(initTicket).toHaveBeenCalledWith('request', false)
  })

  it('initialises the project module for project', async () => {
    const wrapper = await mountReady()
    await setModule(wrapper, 'project')
    expect(initProject).toHaveBeenCalled()
    expect(initTask).not.toHaveBeenCalled()
  })

  it('initialises the task module for task', async () => {
    const wrapper = await mountReady()
    await setModule(wrapper, 'task')
    expect(initTask).toHaveBeenCalledWith('task', false)
  })

  it.each(['problem', 'change', 'release'])(
    'initialises the ticket module for %s',
    async (moduleName) => {
      const wrapper = await mountReady()
      initTicket.mockClear()
      await setModule(wrapper, moduleName)
      expect(initTicket).toHaveBeenCalledWith(moduleName, false)
    }
  )

  it('clears the loading flag and refreshes once initialisation settles', async () => {
    const wrapper = await mountReady()
    calendarRefresh.mockClear()
    await setModule(wrapper, 'change')
    expect(wrapper.vm.$.setupState.loading).toBe(false)
    await vi.waitFor(() => expect(calendarRefresh).toHaveBeenCalled())
  })

  it('clears the loading flag even when initialisation rejects', async () => {
    const wrapper = await mountReady()
    initTicket.mockRejectedValueOnce(new Error('boom'))
    await setModule(wrapper, 'change')
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('does nothing when the module is cleared', async () => {
    const wrapper = await mountReady()
    initTicket.mockClear()
    await setModule(wrapper, null)
    expect(initTicket).not.toHaveBeenCalled()
  })
})

describe('CalendarView — calendar options', () => {
  it('fetches events for the visible window and adapts them', async () => {
    const wrapper = await mountReady()
    api.searchCalendarApi.mockResolvedValueOnce({ items: [{ id: 1 }] })
    const success = vi.fn()
    wrapper.vm.$.setupState.calendarOptions.events(
      { startStr: '2026-01-01T00:00:00Z', endStr: '2026-02-01T00:00:00Z' },
      success,
      vi.fn()
    )
    await vi.waitFor(() => expect(success).toHaveBeenCalledWith(['adapted']))
    const [moduleName, payload] = api.searchCalendarApi.mock.calls[0]
    expect(moduleName).toBe('request')
    expect(payload.startDate).toBe(Date.UTC(2026, 0, 1))
    expect(payload.endDate).toBe(Date.UTC(2026, 1, 1))
    expect(payload.evaluationKey).toBe('dueBy')
    expect(payload.qualEvaluationKey).toBe('dueBy')
  })

  it('queries with the task evaluation keys once the task module is active', async () => {
    const wrapper = await mountReady()
    await setModule(wrapper, 'task')
    api.searchCalendarApi.mockClear()
    wrapper.vm.$.setupState.calendarOptions.events(
      { startStr: '2026-01-01', endStr: '2026-01-31' },
      vi.fn(),
      vi.fn()
    )
    await vi.waitFor(() => expect(api.searchCalendarApi).toHaveBeenCalled())
    expect(api.searchCalendarApi.mock.calls[0][1].qualEvaluationKey).toBe('startTime,endTime')
  })

  it('opens the month view for tasks and the week view otherwise', async () => {
    const wrapper = await mountReady()
    expect(wrapper.vm.$.setupState.calendarOptions.initialView).toBe('timeGridWeek')
    await setModule(wrapper, 'task')
    expect(wrapper.vm.$.setupState.calendarOptions.initialView).toBe('dayGridMonth')
  })
})
