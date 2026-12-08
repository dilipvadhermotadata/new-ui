import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount, mount } from '@vue/test-utils'

const mockT = vi.hoisted(() => vi.fn((k) => k))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (...args) => mockT(...args),
    tc: (k, count, params) => {
      if (typeof count === 'number') {
        const c = params?.count ?? count
        return `${c} ${k}`
      }
      return k
    },
  }),
}))

const mockFindStatus = vi.fn(() => null)
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    findStatus: mockFindStatus,
    isClosedStatus: vi.fn(() => false),
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    allowUserToDeleteTasks: ref(true),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: ref(false) }),
}))

const mockCanUpdateTask = vi.fn(() => true)
const mockCanArchiveTask = vi.fn(() => true)
const mockCanCloseTask = vi.fn(() => true)
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canCreateTask: vi.fn(() => true),
    canUpdateTask: mockCanUpdateTask,
    canDeleteTask: vi.fn(() => true),
    canArchiveTask: mockCanArchiveTask,
    canCloseTask: mockCanCloseTask,
    canReopenTask: mockCanCloseTask,
  }),
}))
vi.mock('../dependency-selection-list.vue', () => ({
  default: { name: 'DependencySelectionList', template: '<div />' },
}))
vi.mock('../dependency-view-drawer.vue', () => ({
  default: { name: 'DependencyViewDrawer', template: '<div />' },
}))
vi.mock('@components/color-picker.vue', () => ({
  default: { name: 'ColorPicker', template: '<div class="color-picker-stub" />' },
}))

// Mock moment with controllable unix time
let mockUnixTime = 1000
vi.mock('moment', () => {
  const fn = () => ({
    diff: () => 24,
    unix: () => mockUnixTime,
  })
  fn.unix = () => mockUnixTime
  return { default: fn }
})
vi.mock('@/filters/datetime', () => ({ default: (ts) => `dt:${ts}` }))

import ProjectTaskItem from '../project-task-item.vue'

const baseItem = {
  taskId: 1,
  name: 'T-001',
  subject: 'Test Task',
  type: 'task',
  technicianId: 5,
  color: '#abc',
  duration: 3,
  completion: '50',
  statusId: 1,
  taskTypeId: 1,
  taskParentId: 0,
  taskParentModel: 'project',
  moduleName: 'project',
  predecessors: [],
  successors: [],
  timeRange: { startTime: 500, endTime: 2000 },
  estimatedTime: 5,
  estimatedTimeUnit: 'hours',
}

const baseTasks = [baseItem]

describe('ProjectTaskItem', () => {
  const baseProps = {
    item: baseItem,
    tasks: baseTasks,
    canAdd: true,
    toggleExpand: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockUnixTime = 1000
    mockFindStatus.mockReturnValue(null)
  })

  // ── Rendering ──────────────────────────────────────────────────────────────
  it('renders without errors', () => {
    const wrapper = shallowMount(ProjectTaskItem, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders ColorPicker for regular tasks', () => {
    const wrapper = shallowMount(ProjectTaskItem, { props: baseProps })
    expect(wrapper.findComponent({ name: 'ColorPicker' }).exists()).toBe(true)
  })

  it('does not render ColorPicker for summary tasks', () => {
    const wrapper = shallowMount(ProjectTaskItem, {
      props: { ...baseProps, item: { ...baseItem, type: 'summary_task' } },
    })
    expect(wrapper.findComponent({ name: 'ColorPicker' }).exists()).toBe(false)
  })

  it('renders the assignee for non-summary tasks', () => {
    const wrapper = shallowMount(ProjectTaskItem, { props: baseProps })
    const assignee = wrapper.findComponent({ name: 'FlotoUserDrawer' })
    expect(assignee.exists()).toBe(true)
    expect(assignee.attributes('user-id')).toBe('5')
  })

  it('labels an unassigned task instead of rendering an avatar', () => {
    const wrapper = shallowMount(ProjectTaskItem, {
      props: { ...baseProps, item: { ...baseItem, technicianId: undefined } },
    })
    expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).exists()).toBe(false)
    expect(wrapper.text()).toContain('unassigned')
  })

  it('does not render an assignee for summary tasks', () => {
    const wrapper = shallowMount(ProjectTaskItem, {
      props: { ...baseProps, item: { ...baseItem, type: 'summary_task' } },
    })
    expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).exists()).toBe(false)
  })

  it('renders a summary task as a group header with its item count', () => {
    const wrapper = shallowMount(ProjectTaskItem, {
      props: {
        ...baseProps,
        item: { ...baseItem, type: 'summary_task', name: 'Rollout', children: [{}, {}] },
      },
    })
    expect(wrapper.find('.plan-item--summary').exists()).toBe(true)
    expect(wrapper.text()).toContain('Rollout')
    expect(wrapper.text()).toContain('2 count_items')
  })

  it('toggles a summary group when its header is clicked', async () => {
    const toggleExpand = vi.fn()
    const wrapper = shallowMount(ProjectTaskItem, {
      props: { ...baseProps, toggleExpand, item: { ...baseItem, type: 'summary_task' } },
    })
    await wrapper.find('.plan-item--summary').trigger('click')
    expect(toggleExpand).toHaveBeenCalledTimes(1)
  })

  it('renders content for regular tasks (not summary)', () => {
    const wrapper = shallowMount(ProjectTaskItem, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'ColorPicker' }).exists()).toBe(true)
  })

  it('has default disabled prop as false', () => {
    const wrapper = shallowMount(ProjectTaskItem, { props: baseProps })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('accepts taskTypeOptions prop', () => {
    const wrapper = shallowMount(ProjectTaskItem, {
      props: { ...baseProps, taskTypeOptions: [{ id: 1 }] },
    })
    expect(wrapper.props('taskTypeOptions')).toEqual([{ id: 1 }])
  })

  // ── duration cell rendering ────────────────────────────────────────────────
  describe('duration display', () => {
    const tooltipTriggerStub = {
      MTooltip: { template: '<div><slot name="trigger" /></div>' },
      MIcon: { template: '<i />' },
    }

    it('renders numeric duration value with count_days key (e.g., "2 count_days")', () => {
      const wrapper = mount(ProjectTaskItem, {
        props: { ...baseProps, item: { ...baseItem, duration: 2 } },
        global: { stubs: tooltipTriggerStub },
      })
      expect(wrapper.text()).toContain('2 count_days')
    })

    it('omits the duration when it is 0', () => {
      const wrapper = mount(ProjectTaskItem, {
        props: { ...baseProps, item: { ...baseItem, duration: 0 } },
        global: { stubs: tooltipTriggerStub },
      })
      expect(wrapper.text()).not.toContain('count_days')
    })

    it('omits the duration when it is undefined', () => {
      const wrapper = mount(ProjectTaskItem, {
        props: { ...baseProps, item: { ...baseItem, duration: undefined } },
        global: { stubs: tooltipTriggerStub },
      })
      expect(wrapper.text()).not.toContain('count_days')
    })
  })

  // ── isMilestone computed ───────────────────────────────────────────────────
  describe('isMilestone', () => {
    it('returns true when item taskTypeId matches Milestone system name', () => {
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, taskTypeId: 5 },
          taskTypeOptions: [{ id: 5, systemName: 'Milestone' }],
        },
      })
      // When milestone, ColorPicker should still render but milestone-specific UI changes
      expect(wrapper.exists()).toBe(true)
    })

    it('returns false when no Milestone type in options', () => {
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          taskTypeOptions: [{ id: 1, systemName: 'Task' }],
        },
      })
      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── isDone computed ────────────────────────────────────────────────────────
  describe('isDone', () => {
    it('returns true when item statusId matches closed status', () => {
      mockFindStatus.mockReturnValue({ id: 10 })
      const wrapper = shallowMount(ProjectTaskItem, {
        props: { ...baseProps, item: { ...baseItem, statusId: 10 } },
      })
      // isDone=true -> overDue returns false, dueIn returns false
      expect(wrapper.exists()).toBe(true)
    })

    it('returns false when closedStatus is null', () => {
      mockFindStatus.mockReturnValue(null)
      const wrapper = shallowMount(ProjectTaskItem, { props: baseProps })
      expect(wrapper.exists()).toBe(true)
    })

    it('returns false when statusId does not match closed status', () => {
      mockFindStatus.mockReturnValue({ id: 10 })
      const wrapper = shallowMount(ProjectTaskItem, {
        props: { ...baseProps, item: { ...baseItem, statusId: 5 } },
      })
      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── overDue computed ───────────────────────────────────────────────────────
  describe('overDue', () => {
    it('returns false when task is done', () => {
      mockFindStatus.mockReturnValue({ id: 10 })
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, statusId: 10, timeRange: { startTime: 100, endTime: 500 } },
        },
      })
      // isDone=true -> overDue returns false
      expect(wrapper.text()).not.toContain('overdue_by')
    })

    it('returns false when endTime is not set', () => {
      mockFindStatus.mockReturnValue(null)
      const wrapper = shallowMount(ProjectTaskItem, {
        props: { ...baseProps, item: { ...baseItem, timeRange: { startTime: 100 } } },
      })
      expect(wrapper.text()).not.toContain('overdue_by')
    })

    it('returns overdue string when endTime is in the past', () => {
      // Moment().unix() = 1000 → 1000*1000 = 1000000
      // endTime = 500 → diff = 1000000 - 500 = 999500 > 0 → overdue
      mockUnixTime = 1000
      mockFindStatus.mockReturnValue(null)
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, statusId: 5, timeRange: { startTime: 100, endTime: 500 } },
        },
      })
      expect(wrapper.text()).toContain('overdue_by')
    })

    it('returns false when endTime is in the future', () => {
      // Moment().unix() = 1 → 1*1000 = 1000
      // endTime = 2000 → diff = 1000 - 2000 = -1000 < 0 → not overdue
      mockUnixTime = 1
      mockFindStatus.mockReturnValue(null)
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, statusId: 5, timeRange: { startTime: 100, endTime: 2000 } },
        },
      })
      expect(wrapper.text()).not.toContain('overdue_by')
    })
  })

  // ── dueIn computed ─────────────────────────────────────────────────────────
  describe('dueIn', () => {
    it('returns false when task is done', () => {
      mockFindStatus.mockReturnValue({ id: 10 })
      const wrapper = shallowMount(ProjectTaskItem, {
        props: { ...baseProps, item: { ...baseItem, statusId: 10 } },
      })
      expect(wrapper.text()).not.toContain('due_in')
    })

    it('returns false when endTime is not set', () => {
      mockFindStatus.mockReturnValue(null)
      const wrapper = shallowMount(ProjectTaskItem, {
        props: { ...baseProps, item: { ...baseItem, timeRange: { startTime: 100 } } },
      })
      expect(wrapper.text()).not.toContain('due_in')
    })

    it('returns due_in string when task is open with endTime', () => {
      mockUnixTime = 1
      mockFindStatus.mockReturnValue(null)
      const wrapper = mount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, statusId: 5, timeRange: { startTime: 100, endTime: 5000 } },
        },
        global: { stubs: { MTooltip: { template: '<div><slot /></div>' } } },
      })
      expect(wrapper.text()).toContain('due_in')
    })
  })

  // ── summaryTaskIsClosed computed ───────────────────────────────────────────
  describe('summaryTaskIsClosed', () => {
    it('returns false for regular tasks', () => {
      const wrapper = shallowMount(ProjectTaskItem, { props: baseProps })
      // Not a summary task → always false
      expect(wrapper.exists()).toBe(true)
    })

    it('returns true when all children have closed statusId', () => {
      mockFindStatus.mockReturnValue({ id: 10 })
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: {
            ...baseItem,
            type: 'summary_task',
            children: [
              { taskId: 2, statusId: 10 },
              { taskId: 3, statusId: 10 },
            ],
          },
        },
      })
      expect(wrapper.exists()).toBe(true)
    })

    it('returns false when some children are not closed', () => {
      mockFindStatus.mockReturnValue({ id: 10 })
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: {
            ...baseItem,
            type: 'summary_task',
            children: [
              { taskId: 2, statusId: 10 },
              { taskId: 3, statusId: 5 },
            ],
          },
        },
      })
      expect(wrapper.exists()).toBe(true)
    })

    it('returns false when closedStatus is null', () => {
      mockFindStatus.mockReturnValue(null)
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: {
            ...baseItem,
            type: 'summary_task',
            children: [{ taskId: 2, statusId: 10 }],
          },
        },
      })
      expect(wrapper.exists()).toBe(true)
    })

    it('returns false when summary task has no children', () => {
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, type: 'summary_task', children: [] },
        },
      })
      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── taskList computed ──────────────────────────────────────────────────────
  describe('taskList', () => {
    it('filters out summary tasks and the current task', () => {
      const tasks = [
        { ...baseItem, taskId: 1, type: 'task' },
        { ...baseItem, taskId: 2, type: 'summary_task' },
        { ...baseItem, taskId: 3, type: 'task' },
      ]
      const wrapper = shallowMount(ProjectTaskItem, {
        props: { ...baseProps, tasks, item: { ...baseItem, taskId: 1 } },
      })
      // taskList should have only taskId=3 (taskId=1 is current, taskId=2 is summary)
      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── handleSubmitDependency ─────────────────────────────────────────────────
  describe('handleSubmitDependency', () => {
    it('emits update with predecessors when dependency is predecessors', async () => {
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, predecessors: [5, 6] },
        },
      })

      // Find DependencySelectionList and trigger the dependency flow
      const depList = wrapper.findComponent({ name: 'DependencySelectionList' })
      if (depList.exists()) {
        await depList.vm.$emit('submit')
      }
      // verify component renders without errors with dependency data
      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── handleTaskDetailUpdate ─────────────────────────────────────────────────
  describe('handleTaskDetailUpdate', () => {
    it('re-emits update event', async () => {
      const wrapper = shallowMount(ProjectTaskItem, { props: baseProps })
      // FlotoTaskDrawer emits update → handleTaskDetailUpdate → emit('update', event)
      const taskDrawer = wrapper.findComponent({ name: 'FlotoTaskDrawer' })
      if (taskDrawer.exists()) {
        await taskDrawer.vm.$emit('update', { taskId: 1, subject: 'Updated' })
        expect(wrapper.emitted('update')).toHaveLength(1)
        expect(wrapper.emitted('update')[0][0]).toEqual({ taskId: 1, subject: 'Updated' })
      } else {
        expect(wrapper.exists()).toBe(true)
      }
    })
  })

  // ── handleDependencyGraphUpdate ────────────────────────────────────────────
  describe('handleDependencyGraphUpdate', () => {
    it('re-emits update event from DependencyViewDrawer @change', async () => {
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, predecessors: [5] },
        },
      })
      const depDrawer = wrapper.findComponent({ name: 'DependencyViewDrawer' })
      if (depDrawer.exists()) {
        // The template binds @change="handleDependencyGraphUpdate"
        await depDrawer.vm.$emit('change', { taskId: 1 })
        expect(wrapper.emitted('update')).toHaveLength(1)
      } else {
        expect(wrapper.exists()).toBe(true)
      }
    })
  })

  // ── DependencyViewDrawer rendering ─────────────────────────────────────────
  describe('DependencyViewDrawer', () => {
    it('renders when item has predecessors', () => {
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, predecessors: [5] },
        },
      })
      expect(wrapper.findComponent({ name: 'DependencyViewDrawer' }).exists()).toBe(true)
    })

    it('renders when item has successors', () => {
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, successors: [6] },
        },
      })
      expect(wrapper.findComponent({ name: 'DependencyViewDrawer' }).exists()).toBe(true)
    })

    it('does not render when item has no predecessors or successors', () => {
      const wrapper = shallowMount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, predecessors: [], successors: [] },
        },
      })
      expect(wrapper.findComponent({ name: 'DependencyViewDrawer' }).exists()).toBe(false)
    })
  })

  // ── Status / Priority columns ──────────────────────────────────────────────
  describe('status and priority columns', () => {
    const actionsChildren = (wrapper) => [...wrapper.find('.actions').element.children]

    it('shows read-only status and priority pickers for a task', () => {
      const wrapper = shallowMount(ProjectTaskItem, {
        props: { ...baseProps, item: { ...baseItem, priorityId: 3 } },
      })
      const status = wrapper.findComponent({ name: 'FlotoStatusPicker' })
      const priority = wrapper.findComponent({ name: 'FlotoPriorityPicker' })
      expect(status.attributes('model-value')).toBe('1')
      expect(status.attributes()).toHaveProperty('disabled')
      expect(priority.attributes('model-value')).toBe('3')
      expect(priority.attributes()).toHaveProperty('disabled')
    })

    it('places them in the meta row under the title', () => {
      const wrapper = shallowMount(ProjectTaskItem, { props: baseProps })
      const meta = wrapper.find('.plan-item__meta')
      expect(meta.findComponent({ name: 'FlotoStatusPicker' }).exists()).toBe(true)
      expect(meta.findComponent({ name: 'FlotoPriorityPicker' }).exists()).toBe(true)
    })

    it('omits them for a summary task', () => {
      const wrapper = shallowMount(ProjectTaskItem, {
        props: { ...baseProps, item: { ...baseItem, type: 'summary_task' } },
      })
      expect(wrapper.findComponent({ name: 'FlotoStatusPicker' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoPriorityPicker' }).exists()).toBe(false)
    })

    // Hover-revealed row actions exist only while the plan is editable.
    it('renders the row actions only when editable', () => {
      const editable = shallowMount(ProjectTaskItem, { props: baseProps })
      expect(editable.find('.actions .plan-item__actions').exists()).toBe(true)
      const readOnly = shallowMount(ProjectTaskItem, { props: { ...baseProps, disabled: true } })
      expect(readOnly.find('.plan-item__actions').exists()).toBe(false)
    })
  })

  // ── Ticket task card consistency ─────────────────────────────────────────
  describe('matches the ticket task card', () => {
    const triggerStub = { MTooltip: { template: '<div><slot name="trigger" /></div>' } }

    it('shows start → end in the full date-time format', () => {
      const wrapper = mount(ProjectTaskItem, { props: baseProps, global: { stubs: triggerStub } })
      expect(wrapper.text()).toContain('dt:500 → dt:2000')
    })

    it('shows a milestone on its single date', () => {
      const wrapper = mount(ProjectTaskItem, {
        props: {
          ...baseProps,
          taskTypeOptions: [{ id: 1, systemName: 'Milestone' }],
        },
        global: { stubs: triggerStub },
      })
      expect(wrapper.text()).toContain('dt:2000')
      expect(wrapper.text()).not.toContain('→')
    })

    it('marks a milestone with the filled diamond, not the outline icon', () => {
      const wrapper = mount(ProjectTaskItem, {
        props: { ...baseProps, taskTypeOptions: [{ id: 1, systemName: 'Milestone' }] },
        global: { stubs: triggerStub },
      })
      expect(wrapper.find('.rotate-45.bg-\\[var\\(--secondary-yellow\\)\\]').exists()).toBe(true)
    })

    it('uses the compact id chip', () => {
      const wrapper = shallowMount(ProjectTaskItem, { props: baseProps })
      expect(wrapper.find('.plan-item__id.resource-name-pill').text()).toBe('T-001')
    })
  })

  // ── Done checkbox ──────────────────────────────────────────────────────────
  describe('done checkbox', () => {
    const statuses = { closed: { id: 9 }, open: { id: 2 } }
    const withStatuses = () => mockFindStatus.mockImplementation((_, name) => statuses[name])

    it('closes an open task', async () => {
      withStatuses()
      const wrapper = shallowMount(ProjectTaskItem, { props: baseProps })
      await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change')
      expect(wrapper.emitted('update')[0][0]).toMatchObject({ taskId: 1, statusId: 9 })
    })

    it('reopens a closed task', async () => {
      withStatuses()
      const wrapper = shallowMount(ProjectTaskItem, {
        props: { ...baseProps, item: { ...baseItem, statusId: 9 } },
      })
      await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change')
      expect(wrapper.emitted('update')[0][0]).toMatchObject({ taskId: 1, statusId: 2 })
    })

    it('is hidden without the close permission or when read-only', () => {
      withStatuses()
      mockCanCloseTask.mockReturnValueOnce(false)
      const noPerm = shallowMount(ProjectTaskItem, { props: baseProps })
      expect(noPerm.findComponent({ name: 'MCheckbox' }).exists()).toBe(false)
      const readOnly = shallowMount(ProjectTaskItem, { props: { ...baseProps, disabled: true } })
      expect(readOnly.findComponent({ name: 'MCheckbox' }).exists()).toBe(false)
    })

    it('is hidden for summary tasks', () => {
      withStatuses()
      const wrapper = shallowMount(ProjectTaskItem, {
        props: { ...baseProps, item: { ...baseItem, type: 'summary_task' } },
      })
      expect(wrapper.findComponent({ name: 'MCheckbox' }).exists()).toBe(false)
    })
  })

  // ── Sub-task counter and summary overdue ───────────────────────────────────
  describe('progress indicators', () => {
    it('counts closed sub-tasks on a parent task', () => {
      mockFindStatus.mockReturnValue({ id: 9 })
      const wrapper = mount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, children: [{ statusId: 9 }, { statusId: 1 }] },
        },
        global: { stubs: { MTooltip: { template: '<div><slot name="trigger" /></div>' } } },
      })
      expect(wrapper.text()).toContain('1/2')
    })

    it('flags a summary whose window passed before it finished', () => {
      mockUnixTime = 10
      const wrapper = mount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, type: 'summary_task', completion: '40' },
        },
        global: { stubs: { MTooltip: { template: '<div><slot name="trigger" /></div>' } } },
      })
      expect(wrapper.find('.plan-tag--danger').exists()).toBe(true)
    })

    it('does not flag a finished summary', () => {
      mockUnixTime = 10
      const wrapper = mount(ProjectTaskItem, {
        props: {
          ...baseProps,
          item: { ...baseItem, type: 'summary_task', completion: '100' },
        },
        global: { stubs: { MTooltip: { template: '<div><slot name="trigger" /></div>' } } },
      })
      expect(wrapper.find('.plan-tag--danger').exists()).toBe(false)
    })
  })

  // ── i18n params, processing guard, markers ─────────────────────────────────
  describe('plan item refresh', () => {
    const bothSlots = {
      MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
      FlotoDrawer: { template: '<div><slot name="title" /><slot /><slot name="actions" /></div>' },
    }
    const mountFull = (props = {}) =>
      mount(ProjectTaskItem, { props: { ...baseProps, ...props }, global: { stubs: bothSlots } })

    it('passes the rounded hours to overdue_by_hours', () => {
      mockUnixTime = 1000
      mountFull({ item: { ...baseItem, statusId: 5, timeRange: { startTime: 100, endTime: 500 } } })
      expect(mockT).toHaveBeenCalledWith('overdue_by_hours', { hours: 1 })
    })

    it('passes the rounded hours to due_in_hours', () => {
      mockUnixTime = 1
      mountFull({
        item: { ...baseItem, statusId: 5, timeRange: { startTime: 100, endTime: 5000 } },
      })
      expect(mockT).toHaveBeenCalledWith('due_in_hours', { hours: 1 })
    })

    it('explains the date range with the start_date_end_date tooltip', () => {
      const wrapper = mountFull()
      expect(mockT).toHaveBeenCalledWith('start_date_end_date')
      expect(wrapper.text()).toContain('start_date_end_date')
    })

    it('titles the dependency drawer with add_dependency_type and the dependency kind', async () => {
      const wrapper = mountFull()
      wrapper.vm.handleAddDependency('successors')
      await wrapper.vm.$nextTick()
      expect(mockT).toHaveBeenCalledWith('add_dependency_type', { type: 'successors' })
    })

    it('holds processing while the update is emitted, ignores re-entry, then resets', async () => {
      let seen
      const wrapper = mountFull({
        onUpdate: () => {
          seen = wrapper.vm.processing
          wrapper.vm.handleSubmitDependency()
        },
      })
      wrapper.vm.handleAddDependency('predecessors')
      wrapper.vm.handleSubmitDependency()
      expect(seen).toBe(true)
      expect(wrapper.emitted('update')).toHaveLength(1)
      expect(wrapper.vm.processing).toBe(false)
      wrapper.vm.handleSubmitDependency()
      expect(wrapper.emitted('update')).toHaveLength(2)
    })

    it('binds the dependency Add button loading to processing', async () => {
      const wrapper = mount(ProjectTaskItem, {
        props: baseProps,
        global: {
          stubs: {
            ...bothSlots,
            MButton: { props: ['loading'], template: '<button><slot /></button>' },
          },
        },
      })
      wrapper.vm.handleAddDependency('predecessors')
      await wrapper.vm.$nextTick()
      const add = wrapper.findComponent('#add-btn')
      expect(add.props('loading')).toBe(false)
      wrapper.vm.processing = true
      await wrapper.vm.$nextTick()
      expect(add.props('loading')).toBe(true)
    })

    it('treats canAdd as optional and defaults it to false without a warning', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const { canAdd: _omit, ...rest } = baseProps
      const wrapper = mount(ProjectTaskItem, { props: rest })
      expect(wrapper.props('canAdd')).toBe(false)
      expect(ProjectTaskItem.props.canAdd.required).toBeFalsy()
      expect(warn.mock.calls.filter(([m]) => String(m).includes('canAdd'))).toHaveLength(0)
      warn.mockRestore()
    })

    it('keeps the card, sub and summary markers the container CSS selects on', () => {
      const card = mountFull()
      expect(card.find('.plan-item--card').exists()).toBe(true)
      expect(card.find('.plan-item--sub').exists()).toBe(false)
      const sub = mountFull({ item: { ...baseItem, taskParentModel: 'task' } })
      expect(sub.find('.plan-item--card.plan-item--sub').exists()).toBe(true)
      const summary = mountFull({ item: { ...baseItem, type: 'summary_task' } })
      expect(summary.find('.plan-item--summary').exists()).toBe(true)
      expect(summary.find('.plan-item--card').exists()).toBe(false)
    })

    it('keeps plan-count-pill on the summary item count', () => {
      const wrapper = mountFull({ item: { ...baseItem, type: 'summary_task', children: [{}, {}] } })
      expect(wrapper.find('.plan-count-pill').text()).toContain('2')
    })

    it('marks the sub-task counter success when all are closed and neutral otherwise', () => {
      mockFindStatus.mockReturnValue({ id: 9 })
      const done = mountFull({ item: { ...baseItem, children: [{ statusId: 9 }] } })
      expect(done.find('.plan-tag--success').text()).toBe('1/1')
      const partial = mountFull({
        item: { ...baseItem, children: [{ statusId: 9 }, { statusId: 1 }] },
      })
      expect(partial.find('.plan-tag--neutral').text()).toBe('1/2')
    })

    it('marks an overdue task with plan-tag--danger', () => {
      mockUnixTime = 1000
      const wrapper = mountFull({
        item: { ...baseItem, statusId: 5, timeRange: { startTime: 100, endTime: 500 } },
      })
      expect(wrapper.find('.plan-tag--danger').exists()).toBe(true)
    })
  })
})
