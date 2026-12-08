import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    resolve: vi.fn((route) => ({ href: `/mock/${route.name}` })),
  }),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((mod, quals) => ({ quals: quals || [] })),
  transformSearchCriteriaForServer: vi.fn((mod, criteria) => criteria),
}))

const mockSearchMyTasksApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@modules/my-tasks/my-tasks-api', () => ({
  searchMyTasksApi: (...args) => mockSearchMyTasksApi(...args),
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}` })),
  }),
}))

vi.mock('@state/task/helpers', () => ({
  useTaskComputed: () => ({
    taskTypeOptions: { value: [{ id: 100, systemName: 'Milestone' }] },
  }),
}))

vi.mock('@state/status/helpers', () => ({
  useStatusComputed: () => ({
    taskStatus: {
      value: [
        { key: 1, systemName: 'Open' },
        { key: 2, systemName: 'Closed' },
      ],
    },
  }),
}))

vi.mock('@composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canUpdateTaskStatus: vi.fn(() => true),
    canUpdateTaskPriority: vi.fn(() => true),
  }),
}))

vi.mock('@/composables/useItemSelectionList', () => ({
  useItemSelectionList: () => ({ initModule: vi.fn() }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
    TASK: 'task',
  },
}))

import MyTaskList from '../my-task-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'scrollable', 'moduleName', 'immediate', 'fetchFn', 'columns', 'selectable'],
  template:
    '<div><slot name="add-controls" :refreshList="() => {}" /><slot :items="[]" :refreshList="() => {}" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(MyTaskList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('MyTaskList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('moduleName')).toBe('project')
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('searchable')).toBe(false)
    expect(wrapper.props('scrollable')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('hiddenColumns')).toEqual([])
    expect(wrapper.props('excludeItemsById')).toEqual([])
    expect(wrapper.props('hoverableActions')).toBe(false)
    expect(wrapper.props('hideSearchSelector')).toBe(false)
    expect(wrapper.props('notifyOnDefaultChange')).toBe(true)
  })

  it('tableColumns includes core columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('subject')
    expect(keys).toContain('reference')
    expect(keys).toContain('taskTypeId')
    expect(keys).toContain('status')
    expect(keys).toContain('priority')
    expect(keys).toContain('due_by')
  })

  it('tableColumns includes actions when hasActions=true', () => {
    const wrapper = mountComp({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns excludes actions when hasActions=false', () => {
    const wrapper = mountComp({ hasActions: false })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('fetchTicketFn returns empty when searchable and no search selected', async () => {
    const wrapper = mountComp({ searchable: true })
    const state = wrapper.vm.$.setupState
    state.currentSelectedSearch = null
    const result = await state.fetchTicketFn(10, 0)
    expect(result.items).toEqual([])
    expect(result.total).toBe(0)
    expect(mockSearchMyTasksApi).not.toHaveBeenCalled()
  })

  it('fetchTicketFn calls searchMyTasksApi when not searchable', async () => {
    const wrapper = mountComp({ searchable: false })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockSearchMyTasksApi).toHaveBeenCalled()
  })

  it('fetchTicketFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(customFn).toHaveBeenCalled()
    expect(mockSearchMyTasksApi).not.toHaveBeenCalled()
  })

  it('getItemStatus returns systemName for matching status', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.getItemStatus({ statusId: 2 })).toBe('Closed')
  })

  it('getItemStatus returns undefined for non-matching status', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.getItemStatus({ statusId: 999 })).toBeUndefined()
  })

  it('isProjectMilestoneTask returns true for project milestone', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isProjectMilestoneTask({ moduleName: 'project', taskTypeId: 100 })).toBe(true)
  })

  it('isProjectMilestoneTask returns false for non-milestone', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isProjectMilestoneTask({ moduleName: 'project', taskTypeId: 999 })).toBe(false)
  })

  it('stickActionFor adds item id to actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 5 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).toContain(5)
  })

  it('unStickActionFor removes item id from actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [5, 10]
    state.unStickActionFor({ id: 5 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).not.toContain(5)
    expect(state.actionSticked).toContain(10)
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    expect(typeof wrapper.vm.$.exposed.refresh).toBe('function')
  })
})
