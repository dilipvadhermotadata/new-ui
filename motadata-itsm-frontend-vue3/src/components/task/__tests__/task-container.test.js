import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockGetTaskStagesApi = vi.fn().mockResolvedValue({
  total: 0,
  activeStage: 0,
  stages: [],
})

const mockFetchTaskStatus = vi.fn()
const mockFetchPriorities = vi.fn()
const mockFetchTaskType = vi.fn()
const pageState = vi.hoisted(() => ({ pages: { value: {} }, setPageListFilters: vi.fn() }))

vi.mock('@/composables/usePersistedSearch', () => ({ usePersistedSearch: vi.fn() }))
vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => ({ pages: pageState.pages }),
  usePageMethods: () => ({ setPageListFilters: pageState.setPageListFilters }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn(() => ({})),
  }),
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({}),
}))

vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>' },
}))

vi.mock('@/utils/get-module-detail-link', () => ({
  getDetailLinkForModule: vi.fn(() => ({ link: '/test' })),
}))

const mockTaskStatus = { value: [] }
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({ fetchTaskStatus: mockFetchTaskStatus }),
  useStatusComputed: () => ({ taskStatus: mockTaskStatus }),
}))

vi.mock('@/state/priority/helpers', () => ({
  usePriorityMethods: () => ({ fetchPriorities: mockFetchPriorities }),
}))

vi.mock('@/state/task/helpers', () => ({
  useTaskMethods: () => ({ fetchTaskType: mockFetchTaskType }),
}))

vi.mock('../api', () => ({
  getTaskStagesApi: (...args) => mockGetTaskStagesApi(...args),
}))

vi.mock('@/components/numeric-slider/progress-viewver.vue', () => ({
  default: { name: 'ProgressViewer', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: { TASK: 'task' },
}))

vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canViewTask: vi.fn(() => true),
    canUpdateTask: vi.fn(() => true),
    canCreateTask: vi.fn(() => true),
  }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormMethods: () => ({
    fetchForm: vi.fn(),
  }),
}))

import { nextTick } from 'vue'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import TaskContainer from '../task-container.vue'

describe('TaskContainer', () => {
  beforeEach(() => {
    mockGetTaskStagesApi.mockClear()
    mockFetchTaskStatus.mockClear()
    mockFetchPriorities.mockClear()
    mockFetchTaskType.mockClear()
    vi.mocked(usePersistedSearch).mockClear()
    pageState.setPageListFilters.mockClear()
    pageState.pages.value = {}
  })

  const mountComponent = (props = {}) =>
    shallowMount(TaskContainer, {
      props: {
        resourceId: 1,
        moduleName: 'request',
        ...props,
      },
      global: { renderStubDefaultSlot: true },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name TaskContainer', () => {
    expect(mountComponent().vm.$options.name).toBe('TaskContainer')
  })

  it('defaults disabled to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.props.disabled).toBe(false)
  })

  it('initializes filters with sortBy', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.filters).toEqual({ sortBy: 'createdTime', statusFilter: 'all' })
  })

  describe('search persistence', () => {
    it('keeps the search per record (Edit / Create -> back) via usePersistedSearch', () => {
      mountComponent({ moduleName: 'change', resourceId: 5 })
      expect(usePersistedSearch).toHaveBeenCalledWith('task', { key: 'task_change_5' })
    })

    it('restores the keyword and sort saved for this record', () => {
      pageState.pages.value = {
        task_change_5: { listFilters: { keyword: 'nhv', sortBy: '-createdTime' } },
      }
      const wrapper = mountComponent({ moduleName: 'change', resourceId: 5 })
      expect(wrapper.vm.$.setupState.filters).toEqual({
        keyword: 'nhv',
        sortBy: '-createdTime',
        statusFilter: 'all',
      })
    })

    it("does not pick up another record's search", () => {
      pageState.pages.value = { task_change_2: { listFilters: { keyword: 'other' } } }
      const wrapper = mountComponent({ moduleName: 'change', resourceId: 5 })
      expect(wrapper.vm.$.setupState.filters).toEqual({
        sortBy: 'createdTime',
        statusFilter: 'all',
      })
    })

    it('saves each search change for this record', async () => {
      const wrapper = mountComponent({ moduleName: 'change', resourceId: 5 })
      wrapper.vm.$.setupState.filters = { sortBy: 'createdTime', keyword: 'vpn' }
      await nextTick()
      expect(pageState.setPageListFilters).toHaveBeenCalledWith('task_change_5', {
        sortBy: 'createdTime',
        keyword: 'vpn',
      })
    })
  })

  it('fetches task stages on mount when hasStages is true', async () => {
    mockGetTaskStagesApi.mockResolvedValue({
      total: 3,
      activeStage: 1,
      stages: [{ total: 5, completed: 2 }],
    })
    mountComponent({ hasStages: true })
    await flushPromises()
    expect(mockGetTaskStagesApi).toHaveBeenCalledWith('request', 1)
  })

  it('does not fetch stages when hasStages is false', async () => {
    mountComponent({ hasStages: false })
    await flushPromises()
    expect(mockGetTaskStagesApi).not.toHaveBeenCalled()
  })

  it('warms task status/priority/task-type option lists on mount (asset/CI self-sufficiency)', async () => {
    mountComponent()
    await flushPromises()
    expect(mockFetchTaskStatus).toHaveBeenCalled()
    expect(mockFetchPriorities).toHaveBeenCalled()
    expect(mockFetchTaskType).toHaveBeenCalled()
  })

  it('activeStageCountRenderer caps at totalStages', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.activeStage = 5
    wrapper.vm.$.setupState.totalStages = 3
    expect(wrapper.vm.$.setupState.activeStageCountRenderer).toBe(3)
  })

  it('activeStageCountRenderer returns activeStage when less than total', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.activeStage = 2
    wrapper.vm.$.setupState.totalStages = 5
    expect(wrapper.vm.$.setupState.activeStageCountRenderer).toBe(2)
  })

  it('refreshTicket emits refresh', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.refreshTicket()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('handleCollapseChange sets isActive', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleCollapseChange(['service_catalog_task'])
    expect(wrapper.vm.$.setupState.isActive).toBe(true)
    wrapper.vm.$.setupState.handleCollapseChange([])
    expect(wrapper.vm.$.setupState.isActive).toBe(false)
  })

  it('handleCollapseChange handles null keys without crashing', () => {
    const wrapper = mountComponent()
    expect(() => wrapper.vm.$.setupState.handleCollapseChange(null)).not.toThrow()
    expect(wrapper.vm.$.setupState.isActive).toBeFalsy()
  })

  it('getTaskStages populates totalStages, stages, activeStage from API', async () => {
    mockGetTaskStagesApi.mockResolvedValueOnce({
      total: 4,
      activeStage: 2,
      stages: [{ total: 1, completed: 0 }],
    })
    const wrapper = mountComponent({ hasStages: true })
    await flushPromises()
    expect(wrapper.vm.$.setupState.totalStages).toBe(4)
    expect(wrapper.vm.$.setupState.activeStage).toBe(2)
    expect(wrapper.vm.$.setupState.stages).toEqual([{ total: 1, completed: 0 }])
  })

  it('refreshList tolerates missing crud refs', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.stageCrudContainer = null
    wrapper.vm.$.setupState.manualCrudContainer = null
    expect(() => wrapper.vm.$.setupState.refreshList()).not.toThrow()
  })

  it('refreshList invokes stage crud refresh when ref present', () => {
    const wrapper = mountComponent()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.stageCrudContainer = { refresh }
    wrapper.vm.$.setupState.manualCrudContainer = null
    wrapper.vm.$.setupState.refreshList()
    expect(refresh).toHaveBeenCalled()
  })

  it('refreshList invokes manual crud refresh when ref present', () => {
    const wrapper = mountComponent()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.stageCrudContainer = null
    wrapper.vm.$.setupState.manualCrudContainer = { refresh }
    wrapper.vm.$.setupState.refreshList()
    expect(refresh).toHaveBeenCalled()
  })

  it('handleCreate triggers router.push without throwing', () => {
    const wrapper = mountComponent()
    expect(() => wrapper.vm.$.setupState.handleCreate()).not.toThrow()
  })

  it('handleEdit accepts task with id and pushes route', () => {
    const wrapper = mountComponent()
    expect(() => wrapper.vm.$.setupState.handleEdit({ id: 99 })).not.toThrow()
  })

  it('exposes refreshList and getTaskStages', () => {
    const wrapper = mountComponent()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.refreshList).toBe('function')
    expect(typeof exposed.getTaskStages).toBe('function')
  })

  // With no stages and no tasks the Add action belongs to the empty state, so
  // the toolbar button is deliberately withheld — mount with stages to get it.
  const mountWithTasks = async (props = {}) => {
    mockGetTaskStagesApi.mockResolvedValue({
      total: 3,
      activeStage: 1,
      stages: [{ total: 5, completed: 2 }],
    })
    const wrapper = mountComponent({ hasStages: true, ...props })
    await flushPromises()
    return wrapper
  }

  const createButtons = (wrapper) => wrapper.findAllComponents({ name: 'MButton' })
  const crudAllowsCreate = (wrapper) =>
    wrapper.findComponent({ name: 'TaskCrud' }).props('allowCreate')

  it('renders the toolbar Create button once the list has tasks', async () => {
    expect(createButtons(await mountWithTasks()).length).toBeGreaterThan(0)
  })

  it('does not render the toolbar Create button when disabled', async () => {
    expect(createButtons(await mountWithTasks({ disabled: true }))).toHaveLength(0)
  })

  it('does not render the toolbar Create button while the list is empty', () => {
    expect(createButtons(mountComponent({ disabled: false }))).toHaveLength(0)
  })

  // The action moves rather than disappearing: an empty list offers it through
  // the crud's own empty state instead of the toolbar.
  it('hands the create action to the empty state while the list is empty', () => {
    expect(crudAllowsCreate(mountComponent({ disabled: false }))).toBe(true)
  })

  it('withholds the empty-state create action when disabled', () => {
    expect(crudAllowsCreate(mountComponent({ disabled: true }))).toBe(false)
  })

  it('searchAffixed defaults to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.searchAffixed).toBe(false)
  })

  it('isActive defaults to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.isActive).toBe(false)
  })

  it('emits refresh once per refreshTicket call', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.refreshTicket()
    wrapper.vm.$.setupState.refreshTicket()
    expect(wrapper.emitted('refresh')).toHaveLength(2)
  })

  describe('status filter', () => {
    beforeEach(() => {
      mockTaskStatus.value = [
        { id: 1, systemName: 'Open' },
        { id: 2, systemName: 'Closed' },
        { id: 3, systemName: 'Cancelled' },
        { id: 4, systemName: 'Resolved' },
        { id: 5, systemName: 'In Progress' },
      ]
    })

    it('passes filters through untouched for all tasks', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.$.setupState.crudFilters).toEqual({ sortBy: 'createdTime' })
    })

    it('excludes every terminal status for unresolved tasks', () => {
      const wrapper = mountComponent()
      wrapper.vm.$.setupState.filters.statusFilter = 'unresolved'
      expect(wrapper.vm.$.setupState.crudFilters).toMatchObject({
        statusIds: [2, 3, 4],
        statusOperator: 'not_in',
      })
    })

    it('restricts to terminal statuses for closed tasks', () => {
      const wrapper = mountComponent()
      wrapper.vm.$.setupState.filters.statusFilter = 'closed'
      expect(wrapper.vm.$.setupState.crudFilters).toMatchObject({
        statusIds: [2, 3, 4],
        statusOperator: 'in',
      })
    })

    it('hands TaskCrud the derived filters rather than the raw statusFilter', async () => {
      const wrapper = mountComponent()
      wrapper.vm.$.setupState.filters.statusFilter = 'unresolved'
      await wrapper.vm.$nextTick()
      // The shallow stub declares no props, so read what the parent put on its vnode.
      const crudFilters = wrapper.findComponent({ name: 'TaskCrud' }).vm.$.vnode.props.filters
      expect(crudFilters).toEqual({
        sortBy: 'createdTime',
        statusIds: [2, 3, 4],
        statusOperator: 'not_in',
      })
      expect(crudFilters).not.toHaveProperty('statusFilter')
    })

    it('does not let a status-filtered fetch overwrite the tab count', () => {
      const wrapper = mountComponent()
      wrapper.vm.$.setupState.handleManualTotalCount(5)
      wrapper.vm.$.setupState.filters.statusFilter = 'closed'
      wrapper.vm.$.setupState.handleManualTotalCount(1)
      expect(wrapper.vm.$.setupState.manualTaskCount).toBe(5)
    })
  })
})

describe('TaskContainer archived resource (TFS-49328)', () => {
  it('isResourceArchived defaults to false', () => {
    const wrapper = shallowMount(TaskContainer, {
      props: { resourceId: 1, moduleName: 'asset_hardware' },
      global: { renderStubDefaultSlot: true },
    })
    expect(wrapper.vm.$.props.isResourceArchived).toBe(false)
  })
})
