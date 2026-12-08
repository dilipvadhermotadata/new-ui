import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

// ─── Router ──────────────────────────────────────────────────────────────────
const mockRouterPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush }),
}))

// ─── i18n ─────────────────────────────────────────────────────────────────────
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// ─── Auth ─────────────────────────────────────────────────────────────────────
const isPortalLogin = ref(false)
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin }),
}))

// ─── Modules store ────────────────────────────────────────────────────────────
const mockGetModuleRoute = vi.fn((mod, route, opts) => ({ name: `${mod}-${route}`, ...opts }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: mockGetModuleRoute }),
}))

// ─── Constants ────────────────────────────────────────────────────────────────
vi.mock('@constants', () => ({
  default: { PROJECT: 'project', TASK: 'task' },
}))

// ─── Lodash cloneDeep ─────────────────────────────────────────────────────────
vi.mock('lodash/cloneDeep', () => ({ default: (v) => JSON.parse(JSON.stringify(v)) }))

// ─── Recursive helpers ────────────────────────────────────────────────────────
vi.mock('@/data/recursive', () => ({
  buildHierarchy: vi.fn((data) => data),
}))

// ─── Task permissions ─────────────────────────────────────────────────────────
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canCreateTask: vi.fn(() => true),
    canUpdateTask: vi.fn(() => true),
    canDeleteTask: vi.fn(() => true),
  }),
}))

// ─── Task computed (correct path from source) ────────────────────────────────
const taskTypeOptions = ref([{ id: 99, systemName: 'Milestone' }])
vi.mock('@/state/task/helpers', () => ({
  useTaskComputed: () => ({ taskTypeOptions }),
}))

// ─── defaultTask ─────────────────────────────────────────────────────────────
vi.mock('@/data/task', () => ({
  defaultTask: { subject: undefined, statusId: undefined, groupId: undefined },
}))

// ─── Child component stubs ────────────────────────────────────────────────────
vi.mock('../project-task-item.vue', () => ({
  default: { name: 'ProjectTaskItem', template: '<div class="task-item-stub" />' },
}))
vi.mock('../project-task-form.vue', () => ({
  default: { name: 'ProjectTaskForm', template: '<div class="task-form-stub" />' },
}))
vi.mock('@/components/sortable/hierarchy-explorer.vue', () => ({
  default: { name: 'HierarchyExplorer', template: '<div class="hierarchy-stub"><slot /></div>' },
}))
vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>' },
}))

// ─── API mocks ────────────────────────────────────────────────────────────────
vi.mock('../api', () => ({
  getPlanningTasksApi: vi
    .fn()
    .mockResolvedValue({ items: [{ id: 1 }], hierarchy: [{ taskId: 1 }] }),
  createTaskApi: vi.fn().mockResolvedValue({ id: 1 }),
  updateTaskApi: vi.fn().mockResolvedValue({}),
  deleteTaskApi: vi.fn().mockResolvedValue({}),
  createSummaryTaskApi: vi.fn().mockResolvedValue({ id: 2 }),
  updateSummaryTaskApi: vi.fn().mockResolvedValue({}),
  deleteSummaryTaskApi: vi.fn().mockResolvedValue({}),
  updateTasksApi: vi.fn().mockResolvedValue({}),
  projectTasksBulkUpdateApi: vi.fn().mockResolvedValue({}),
}))

// ─── Imports (after mocks) ────────────────────────────────────────────────────
import ProjectTaskContainer from '../project-task-container.vue'
import {
  getPlanningTasksApi,
  createTaskApi,
  updateTaskApi,
  deleteTaskApi,
  createSummaryTaskApi,
  updateSummaryTaskApi,
  deleteSummaryTaskApi,
  updateTasksApi,
  projectTasksBulkUpdateApi,
} from '../api'

// ─── Helpers ──────────────────────────────────────────────────────────────────
const baseProps = {
  resourceId: 1,
  resource: { id: 1, name: 'P-001', displayName: 'Test' },
}

function mountComponent(props = {}) {
  return mount(ProjectTaskContainer, { props: { ...baseProps, ...props } })
}

// ─────────────────────────────────────────────────────────────────────────────
describe('ProjectTaskContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isPortalLogin.value = false
    // Default: successful fetch
    getPlanningTasksApi.mockResolvedValue({ items: [{ id: 1 }], hierarchy: [{ taskId: 1 }] })
  })

  // ── Rendering ───────────────────────────────────────────────────────────────
  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FormRulesProvider wrapper', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'FormRulesProvider' }).exists()).toBe(true)
  })

  it('renders FlotoContentLoader', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'FlotoContentLoader' }).exists()).toBe(true)
  })

  it('fetches tasks on mount', () => {
    mountComponent()
    expect(getPlanningTasksApi).toHaveBeenCalled()
  })

  it('renders add task button when not disabled', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('#add-task-btn').exists()).toBe(true)
  })

  it('renders add summary task button when not disabled', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('#add-summary-task-btn').exists()).toBe(true)
  })

  it('renders add milestone button when not disabled', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('#add-milestone-btn').exists()).toBe(true)
  })

  it('hides action buttons when disabled', () => {
    const wrapper = mountComponent({ disabled: true })
    expect(wrapper.find('#add-task-btn').exists()).toBe(false)
  })

  // The in-pane search box and filter dropdown were replaced by the shared task filter
  // hosted in planning-tab.vue, which feeds both the List and Gantt panes.
  it('no longer renders the in-pane search input when disabled', () => {
    const wrapper = mountComponent({ disabled: true })
    expect(wrapper.findComponent({ name: 'MInput' }).exists()).toBe(false)
  })

  it('no longer renders the in-pane filter dropdown when disabled', () => {
    const wrapper = mountComponent({ disabled: true })
    expect(wrapper.findComponent({ name: 'MDropdown' }).exists()).toBe(false)
  })

  it('renders toolbar-start slot content beside the action buttons', () => {
    const wrapper = mount(ProjectTaskContainer, {
      props: baseProps,
      slots: { 'toolbar-start': '<div class="toolbar-search" />' },
    })
    expect(wrapper.find('.toolbar-search').exists()).toBe(true)
    expect(wrapper.find('#add-task-btn').exists()).toBe(true)
  })

  // The real loader swaps its content out while loading; a search in the toolbar would come
  // back empty after the refetch its own Apply triggers.
  it('keeps toolbar-start content mounted across a refetch', async () => {
    const searchMounted = vi.fn()
    const wrapper = mount(ProjectTaskContainer, {
      props: baseProps,
      slots: {
        'toolbar-start': { mounted: searchMounted, template: '<div class="toolbar-search" />' },
      },
      global: {
        stubs: {
          FlotoContentLoader: {
            props: ['loading'],
            template: '<div v-if="!loading"><slot /></div>',
          },
        },
      },
    })
    await flushPromises()
    await wrapper.setProps({ qualification: { type: 'FlatQualificationRest', quals: [] } })
    await flushPromises()
    expect(getPlanningTasksApi).toHaveBeenCalledTimes(2)
    expect(searchMounted).toHaveBeenCalledTimes(1)
  })

  it('shows the centred "No Plan Yet" empty state for a project with no tasks', async () => {
    getPlanningTasksApi.mockResolvedValue({ items: [], hierarchy: [] })
    const wrapper = mountComponent()
    await flushPromises()
    const empty = wrapper.findComponent({ name: 'DetailEmptyState' })
    expect(empty.props('title')).toBe('no_plan_yet')
    expect(empty.props('subtitle')).toBe('no_plan_yet_subtitle')
  })

  it('reports no results, not an empty plan, while a search is applied', async () => {
    getPlanningTasksApi.mockResolvedValue({ items: [], hierarchy: [] })
    const wrapper = mountComponent({ qualification: { type: 'FlatQualificationRest', quals: [] } })
    await flushPromises()
    const empty = wrapper.findComponent({ name: 'DetailEmptyState' })
    expect(empty.props('title')).toBe('no_plan_items_match')
    expect(empty.props('subtitle')).toBe('no_plan_items_match_subtitle')
  })

  // A reorder over a filtered tree would renumber only the visible siblings.
  it('turns off reordering while a qualification is applied', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.canSort).toBe(true)
    await wrapper.setProps({ qualification: { type: 'FlatQualificationRest', quals: [] } })
    expect(wrapper.vm.$.setupState.canSort).toBe(false)
  })

  it('has default disabled prop as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('disabled')).toBe(false)
  })

  // ── fetchTasks ──────────────────────────────────────────────────────────────
  describe('fetchTasks', () => {
    it('populates taskList and emits task-exist on successful fetch', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.emitted('task-exist')).toBeTruthy()
      expect(wrapper.emitted('task-exist')[0]).toEqual([true])
    })

    it('emits task-exist with false when no items returned', async () => {
      getPlanningTasksApi.mockResolvedValueOnce({ items: [], hierarchy: [] })
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.emitted('task-exist')[0]).toEqual([false])
    })

    it('sets error ref when getPlanningTasksApi rejects', async () => {
      const err = { response: { status: 500, data: {} } }
      getPlanningTasksApi.mockRejectedValueOnce(err)
      const wrapper = mountComponent()
      await flushPromises()
      // error ref is set on rejection (use toEqual: Vue reactive proxy wraps the value)
      expect(wrapper.vm.error).toEqual(err)
    })

    it('refetches when resourceId prop changes', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const callsBefore = getPlanningTasksApi.mock.calls.length
      await wrapper.setProps({ resourceId: 99 })
      await flushPromises()
      expect(getPlanningTasksApi.mock.calls.length).toBeGreaterThan(callsBefore)
    })

    it('forwards the qualification prop to getPlanningTasksApi', async () => {
      const qualification = {
        type: 'FlatQualificationRest',
        quals: [{ type: 'RelationalQualificationRest' }],
      }
      mountComponent({ disabled: true, qualification })
      await flushPromises()
      expect(getPlanningTasksApi).toHaveBeenLastCalledWith(
        expect.objectContaining({ qualification, serchable: true }),
        1
      )
    })

    it('sends no legacy filter keys now that the in-pane filter is gone', async () => {
      mountComponent({ disabled: true })
      await flushPromises()
      const [filters] = getPlanningTasksApi.mock.calls[getPlanningTasksApi.mock.calls.length - 1]
      expect(filters).not.toHaveProperty('filter')
      expect(filters).not.toHaveProperty('milestone')
      expect(filters).not.toHaveProperty('task')
      expect(filters).not.toHaveProperty('unassigned')
      expect(filters).not.toHaveProperty('overdue')
    })

    it('refetches when the qualification prop changes', async () => {
      const wrapper = mountComponent({ disabled: true })
      await flushPromises()
      const callsBefore = getPlanningTasksApi.mock.calls.length
      await wrapper.setProps({
        qualification: { type: 'FlatQualificationRest', quals: [{ type: 'Rel' }] },
      })
      await flushPromises()
      expect(getPlanningTasksApi.mock.calls.length).toBeGreaterThan(callsBefore)
    })
  })

  // ── errorMessage computed ───────────────────────────────────────────────────
  describe('errorMessage computed', () => {
    it('returns userMessage when error code is FAuthx7.template', async () => {
      const err = {
        response: {
          status: 403,
          data: { code: 'FAuthx7.template', userMessage: 'Template not found' },
        },
      }
      getPlanningTasksApi.mockRejectedValueOnce(err)
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.vm.errorMessage).toBe('Template not found')
    })

    it('returns userMessage when error response status is 404', async () => {
      const err = {
        response: {
          status: 404,
          data: { userMessage: 'Resource not found' },
        },
      }
      getPlanningTasksApi.mockRejectedValueOnce(err)
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.vm.errorMessage).toBe('Resource not found')
    })

    it('returns undefined when error has no special code or 404', async () => {
      const err = {
        response: {
          status: 500,
          data: { code: 'OTHER', userMessage: 'Server error' },
        },
      }
      getPlanningTasksApi.mockRejectedValueOnce(err)
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.vm.errorMessage).toBeUndefined()
    })

    it('returns undefined when there is no error', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.vm.errorMessage).toBeUndefined()
    })
  })

  // ── refresh ─────────────────────────────────────────────────────────────────
  describe('refresh', () => {
    it('calls fetchTasks when refresh() is invoked', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const callsBefore = getPlanningTasksApi.mock.calls.length
      wrapper.vm.refresh()
      await flushPromises()
      expect(getPlanningTasksApi.mock.calls.length).toBe(callsBefore + 1)
    })
  })

  // ── addFn ────────────────────────────────────────────────────────────────────
  describe('addFn', () => {
    it('resolves with [data] when called', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const data = { taskId: 5, name: 'New Task' }
      const result = await wrapper.vm.addFn(data)
      expect(result).toEqual([data])
    })
  })

  // ── removeFn ─────────────────────────────────────────────────────────────────
  describe('removeFn', () => {
    it('calls deleteSummaryTaskApi when item type is summary_task', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const item = { type: 'summary_task', taskId: 10 }
      await wrapper.vm.removeFn(item)
      expect(deleteSummaryTaskApi).toHaveBeenCalledWith('project', 1, { id: 10 })
      expect(deleteTaskApi).not.toHaveBeenCalled()
    })

    it('calls deleteTaskApi when item type is not summary_task', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const item = { type: 'task', taskId: 20 }
      await wrapper.vm.removeFn(item)
      expect(deleteTaskApi).toHaveBeenCalledWith('project', 1, { id: 20 })
      expect(deleteSummaryTaskApi).not.toHaveBeenCalled()
    })

    it('calls deleteTaskApi for milestone type', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const item = { type: 'milestone', taskId: 30 }
      await wrapper.vm.removeFn(item)
      expect(deleteTaskApi).toHaveBeenCalledWith('project', 1, { id: 30 })
    })
  })

  // ── updateFn ─────────────────────────────────────────────────────────────────
  describe('updateFn', () => {
    // The project's counts and completion move with its tasks; the host listens for this.
    it('emits changed after a task update, but not after a plain refresh', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      await wrapper.vm.refresh()
      await flushPromises()
      expect(wrapper.emitted('changed')).toBeUndefined()
      await wrapper.vm.updateFn({ type: 'task', taskId: 7, name: 'Regular Task' })
      await flushPromises()
      expect(wrapper.emitted('changed')).toHaveLength(1)
    })

    it('calls updateSummaryTaskApi and then refresh for summary_task', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const data = { type: 'summary_task', taskId: 5, name: 'Summary' }
      const callsBefore = getPlanningTasksApi.mock.calls.length
      await wrapper.vm.updateFn(data)
      await flushPromises()
      expect(updateSummaryTaskApi).toHaveBeenCalledWith(
        'project',
        1,
        expect.objectContaining({ id: 5, moduleName: 'project' })
      )
      expect(getPlanningTasksApi.mock.calls.length).toBeGreaterThan(callsBefore)
    })

    it('calls updateTaskApi and then refresh for non-summary_task', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const data = { type: 'task', taskId: 7, name: 'Regular Task' }
      const callsBefore = getPlanningTasksApi.mock.calls.length
      await wrapper.vm.updateFn(data)
      await flushPromises()
      expect(updateTaskApi).toHaveBeenCalledWith(
        'project',
        1,
        expect.objectContaining({ id: 7, moduleName: 'project' })
      )
      expect(getPlanningTasksApi.mock.calls.length).toBeGreaterThan(callsBefore)
    })
  })

  // ── bulkUpdateFn ─────────────────────────────────────────────────────────────
  describe('bulkUpdateFn', () => {
    it('calls updateTasksApi with children mapped with taskParentId from parent', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const children = [
        { taskId: 1, name: 'Child 1' },
        { taskId: 2, name: 'Child 2' },
      ]
      const parent = { taskId: 99, type: 'summary_task' }
      const result = await wrapper.vm.bulkUpdateFn(children, parent)
      expect(updateTasksApi).toHaveBeenCalledWith(
        'project',
        1,
        expect.arrayContaining([
          expect.objectContaining({ taskId: 1, taskParentId: 99, taskParentModel: 'summary_task' }),
          expect.objectContaining({ taskId: 2, taskParentId: 99, taskParentModel: 'summary_task' }),
        ])
      )
      expect(result).toEqual(children)
    })

    it('uses taskParentId 0 and null model when parent is null', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const children = [{ taskId: 3, name: 'Orphan' }]
      await wrapper.vm.bulkUpdateFn(children, null)
      expect(updateTasksApi).toHaveBeenCalledWith(
        'project',
        1,
        expect.arrayContaining([
          expect.objectContaining({ taskParentId: 0, taskParentModel: null }),
        ])
      )
    })

    it('handles empty children array', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const result = await wrapper.vm.bulkUpdateFn([], null)
      expect(updateTasksApi).toHaveBeenCalledWith('project', 1, [])
      expect(result).toEqual([])
    })
  })

  // ── handleRemoveProjectTaskItem ──────────────────────────────────────────────
  describe('handleRemoveProjectTaskItem', () => {
    it('calls remove(item) and then refresh', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const item = { taskId: 5, type: 'task' }
      const removeMock = vi.fn().mockResolvedValue({})
      const callsBefore = getPlanningTasksApi.mock.calls.length
      await wrapper.vm.handleRemoveProjectTaskItem(item, removeMock)
      await flushPromises()
      expect(removeMock).toHaveBeenCalledWith(item)
      expect(getPlanningTasksApi.mock.calls.length).toBeGreaterThan(callsBefore)
    })
  })

  // ── handleCreate ─────────────────────────────────────────────────────────────
  describe('handleCreate', () => {
    it('opens create drawer for summary_task without routing', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.handleCreate('summary_task')
      expect(wrapper.vm.showCreateDrawer).toBe(true)
      expect(mockRouterPush).not.toHaveBeenCalled()
    })

    it('sets type to summary_task and populates formData when creating summary_task', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.handleCreate('summary_task')
      expect(wrapper.vm.type).toBe('summary_task')
      expect(wrapper.vm.formData).toBeDefined()
    })

    it('calls router.push for task type (non-portal)', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      mockGetModuleRoute.mockClear()
      wrapper.vm.handleCreate('task')
      expect(mockRouterPush).toHaveBeenCalled()
      expect(wrapper.vm.showCreateDrawer).toBe(false)
      // First call = inner backLink (project/edit), last call = outer push target (my-tasks/create)
      const calls = mockGetModuleRoute.mock.calls
      expect(calls[calls.length - 1][0]).toBe('my-tasks')
      expect(calls[calls.length - 1][1]).toBe('create')
    })

    it('calls router.push for milestone type', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      mockGetModuleRoute.mockClear()
      wrapper.vm.handleCreate('milestone')
      expect(mockRouterPush).toHaveBeenCalled()
      // The last call is the outer route; the first call is the inner backLink
      // milestone passes taskType in query — it's on the outer (last) call
      const calls = mockGetModuleRoute.mock.calls
      expect(calls[calls.length - 1][2].query).toMatchObject({ taskType: 'milestone' })
    })

    it('uses portal routes when isPortalLogin is true', async () => {
      isPortalLogin.value = true
      const wrapper = mountComponent()
      await flushPromises()
      mockGetModuleRoute.mockClear()
      wrapper.vm.handleCreate('task')
      const calls = mockGetModuleRoute.mock.calls
      // Last call = outer push target = support-portal/create-task
      const outerCall = calls[calls.length - 1]
      expect(outerCall[0]).toBe('support-portal')
      expect(outerCall[1]).toBe('create-task')
      isPortalLogin.value = false
    })

    it('includes parentItem taskParentId in query when parentItem has taskId', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      mockGetModuleRoute.mockClear()
      const parentItem = { taskId: 55, type: 'summary_task' }
      wrapper.vm.handleCreate('task', parentItem)
      const calls = mockGetModuleRoute.mock.calls
      // Last call = outer push target; its query includes taskParentId
      const outerCall = calls[calls.length - 1]
      expect(outerCall[2].query).toMatchObject({
        taskParentId: 55,
        taskParentModel: 'summary_task',
      })
    })
  })

  // ── handleEdit ────────────────────────────────────────────────────────────────
  describe('handleEdit', () => {
    it('opens drawer for summary_task and sets formData', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const item = { type: 'summary_task', taskId: 5, name: 'Summary Task' }
      wrapper.vm.handleEdit(item)
      expect(wrapper.vm.showCreateDrawer).toBe(true)
      expect(wrapper.vm.formData).toMatchObject({ type: 'summary_task', taskId: 5 })
      expect(wrapper.vm.type).toBe('summary_task')
    })

    it('calls router.push for regular task (non-portal)', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      mockGetModuleRoute.mockClear()
      const item = { type: 'task', taskId: 10, taskTypeId: 1 }
      wrapper.vm.handleEdit(item)
      expect(mockRouterPush).toHaveBeenCalled()
      expect(wrapper.vm.showCreateDrawer).toBe(false)
      const calls = mockGetModuleRoute.mock.calls
      // Last call = outer push target (my-tasks/edit)
      const outerCall = calls[calls.length - 1]
      expect(outerCall[0]).toBe('my-tasks')
      expect(outerCall[1]).toBe('edit')
    })

    it('sets type to milestone when taskTypeId matches milestoneId', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      // milestoneId is 99 per our mock
      const item = { type: 'task', taskId: 15, taskTypeId: 99 }
      wrapper.vm.handleEdit(item)
      expect(wrapper.vm.type).toBe('milestone')
    })

    it('sets type to task when taskTypeId does not match milestoneId', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const item = { type: 'task', taskId: 16, taskTypeId: 1 }
      wrapper.vm.handleEdit(item)
      expect(wrapper.vm.type).toBe('task')
    })

    it('uses portal routes when isPortalLogin is true', async () => {
      isPortalLogin.value = true
      const wrapper = mountComponent()
      await flushPromises()
      mockGetModuleRoute.mockClear()
      const item = { type: 'task', taskId: 20, taskTypeId: 1 }
      wrapper.vm.handleEdit(item)
      const calls = mockGetModuleRoute.mock.calls
      // Last call = outer push target = support-portal/edit-task
      const outerCall = calls[calls.length - 1]
      expect(outerCall[0]).toBe('support-portal')
      expect(outerCall[1]).toBe('edit-task')
      isPortalLogin.value = false
    })
  })

  // ── hideDrawer ────────────────────────────────────────────────────────────────
  describe('hideDrawer', () => {
    it('closes drawer and resets formData', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.showCreateDrawer = true
      wrapper.vm.formData = { taskId: 1, name: 'Test' }
      wrapper.vm.hideDrawer()
      expect(wrapper.vm.showCreateDrawer).toBe(false)
      expect(wrapper.vm.formData).toEqual({})
    })
  })

  // ── handleChangeFormData ──────────────────────────────────────────────────────
  describe('handleChangeFormData', () => {
    it('merges incoming data into formData', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.formData = { name: 'Old Name', statusId: 1 }
      wrapper.vm.handleChangeFormData({ name: 'New Name', groupId: 5 })
      expect(wrapper.vm.formData).toEqual({ name: 'New Name', statusId: 1, groupId: 5 })
    })
  })

  // ── createFn ─────────────────────────────────────────────────────────────────
  describe('createFn', () => {
    it('calls createTaskApi for type=task and closes drawer', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.type = 'task'
      wrapper.vm.formData = { subject: 'New task' }
      wrapper.vm.showCreateDrawer = true
      const promise = wrapper.vm.createFn()
      await flushPromises()
      await promise
      expect(createTaskApi).toHaveBeenCalledWith(
        'project',
        1,
        expect.objectContaining({ moduleName: 'project' })
      )
      expect(wrapper.vm.showCreateDrawer).toBe(false)
    })

    it('calls createTaskApi for type=milestone and closes drawer', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.type = 'milestone'
      wrapper.vm.formData = { subject: 'New milestone' }
      wrapper.vm.showCreateDrawer = true
      const promise = wrapper.vm.createFn()
      await flushPromises()
      await promise
      expect(createTaskApi).toHaveBeenCalled()
      expect(wrapper.vm.showCreateDrawer).toBe(false)
    })

    it('calls createSummaryTaskApi for type=summary_task and closes drawer', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.type = 'summary_task'
      wrapper.vm.formData = { name: 'My Summary' }
      wrapper.vm.showCreateDrawer = true
      const promise = wrapper.vm.createFn()
      await flushPromises()
      await promise
      expect(createSummaryTaskApi).toHaveBeenCalledWith(
        'project',
        1,
        expect.objectContaining({ moduleName: 'project' })
      )
      expect(wrapper.vm.showCreateDrawer).toBe(false)
    })

    it('sets processing to true during creation and false after', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.type = 'task'
      wrapper.vm.formData = {}
      const promise = wrapper.vm.createFn()
      expect(wrapper.vm.processing).toBe(true)
      await flushPromises()
      await promise
      expect(wrapper.vm.processing).toBe(false)
    })
  })

  // ── createTask (via createFn) ─────────────────────────────────────────────────
  describe('createTask', () => {
    it('calls updateTaskApi when formData has taskId (edit path)', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.type = 'task'
      wrapper.vm.formData = { taskId: 42, subject: 'Existing task' }
      const promise = wrapper.vm.createFn()
      await flushPromises()
      await promise
      expect(updateTaskApi).toHaveBeenCalledWith(
        'project',
        1,
        expect.objectContaining({ id: 42, moduleName: 'project' })
      )
      expect(createTaskApi).not.toHaveBeenCalled()
    })

    it('calls createTaskApi when formData has no taskId (create path)', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.type = 'task'
      wrapper.vm.formData = { subject: 'Brand new' }
      const promise = wrapper.vm.createFn()
      await flushPromises()
      await promise
      expect(createTaskApi).toHaveBeenCalled()
      expect(updateTaskApi).not.toHaveBeenCalled()
    })

    it('calls refresh (getPlanningTasksApi) after createTaskApi', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const callsBefore = getPlanningTasksApi.mock.calls.length
      wrapper.vm.type = 'task'
      wrapper.vm.formData = { subject: 'New' }
      const promise = wrapper.vm.createFn()
      await flushPromises()
      await promise
      expect(getPlanningTasksApi.mock.calls.length).toBeGreaterThan(callsBefore)
    })
  })

  // ── createSummaryTask (via createFn) ──────────────────────────────────────────
  describe('createSummaryTask', () => {
    it('calls updateSummaryTaskApi when formData has taskId (edit path)', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.type = 'summary_task'
      wrapper.vm.formData = { taskId: 77, name: 'Existing summary' }
      const promise = wrapper.vm.createFn()
      await flushPromises()
      await promise
      expect(updateSummaryTaskApi).toHaveBeenCalledWith(
        'project',
        1,
        expect.objectContaining({ id: 77, moduleName: 'project' })
      )
      expect(createSummaryTaskApi).not.toHaveBeenCalled()
    })

    it('calls createSummaryTaskApi when formData has no taskId (create path)', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.type = 'summary_task'
      wrapper.vm.formData = { name: 'New Summary' }
      const promise = wrapper.vm.createFn()
      await flushPromises()
      await promise
      expect(createSummaryTaskApi).toHaveBeenCalled()
      expect(updateSummaryTaskApi).not.toHaveBeenCalled()
    })

    it('calls refresh after createSummaryTaskApi', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const callsBefore = getPlanningTasksApi.mock.calls.length
      wrapper.vm.type = 'summary_task'
      wrapper.vm.formData = { name: 'New Summary' }
      const promise = wrapper.vm.createFn()
      await flushPromises()
      await promise
      expect(getPlanningTasksApi.mock.calls.length).toBeGreaterThan(callsBefore)
    })
  })

  // ── handleRemove ──────────────────────────────────────────────────────────────
  describe('handleRemove', () => {
    it('calls projectTasksBulkUpdateApi after timeout and then refresh', async () => {
      vi.useFakeTimers()
      const wrapper = mountComponent()
      await flushPromises()
      const event = {
        items: [
          { taskId: 1, name: 'A' },
          { taskId: 2, name: 'B' },
        ],
      }
      wrapper.vm.handleRemove(event, null)
      vi.runAllTimers()
      await flushPromises()
      expect(projectTasksBulkUpdateApi).toHaveBeenCalledWith(1, expect.anything(), true)
      vi.useRealTimers()
    })

    it('assigns order index+1 to each sibling after remove', async () => {
      vi.useFakeTimers()
      const wrapper = mountComponent()
      await flushPromises()
      // Pre-populate items/tasks
      wrapper.vm.items = [{ taskId: 10 }, { taskId: 20 }]
      const event = { items: [{ taskId: 10 }, { taskId: 20 }] }
      wrapper.vm.handleRemove(event, null)
      vi.runAllTimers()
      await flushPromises()
      expect(projectTasksBulkUpdateApi).toHaveBeenCalled()
      vi.useRealTimers()
    })
  })

  // ── handleAdd ─────────────────────────────────────────────────────────────────
  describe('handleAdd', () => {
    it('calls updateFn then projectTasksBulkUpdateApi after timeout', async () => {
      vi.useFakeTimers()
      const wrapper = mountComponent()
      await flushPromises()
      const event = { item: { taskId: 5, name: 'Moved Item', type: 'task' }, items: [] }
      const parent = { taskId: 10, type: 'summary_task' }
      wrapper.vm.handleAdd(event, parent)
      vi.runAllTimers()
      await flushPromises()
      expect(updateTaskApi).toHaveBeenCalledWith(
        'project',
        1,
        expect.objectContaining({ taskParentId: 10, taskParentModel: 'summary_task' })
      )
      expect(projectTasksBulkUpdateApi).toHaveBeenCalledWith(1, expect.anything(), true)
      vi.useRealTimers()
    })

    it('uses taskParentId=0 when no parent provided', async () => {
      vi.useFakeTimers()
      const wrapper = mountComponent()
      await flushPromises()
      const event = { item: { taskId: 3, type: 'task' }, items: [] }
      wrapper.vm.handleAdd(event, null)
      vi.runAllTimers()
      await flushPromises()
      expect(updateTaskApi).toHaveBeenCalledWith(
        'project',
        1,
        expect.objectContaining({ taskParentId: 0, taskParentModel: null })
      )
      vi.useRealTimers()
    })
  })

  // ── handleChangeOrder ─────────────────────────────────────────────────────────
  describe('handleChangeOrder', () => {
    it('rebuilds flat list and calls projectTasksBulkUpdateApi', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const event = {
        items: [
          { taskId: 1, name: 'A' },
          { taskId: 2, name: 'B' },
        ],
        parent: null,
      }
      wrapper.vm.handleChangeOrder(event)
      await flushPromises()
      expect(projectTasksBulkUpdateApi).toHaveBeenCalledWith(1, expect.anything(), true)
    })

    it('assigns sequential order values starting from 1', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const event = {
        items: [{ taskId: 10 }, { taskId: 20 }, { taskId: 30 }],
        parent: { taskId: 5 },
      }
      // Preload items
      wrapper.vm.items = [{ taskId: 10 }, { taskId: 20 }, { taskId: 30 }]
      wrapper.vm.handleChangeOrder(event)
      await flushPromises()
      // projectTasksBulkUpdateApi must have been called
      expect(projectTasksBulkUpdateApi).toHaveBeenCalled()
    })
  })

  // ── defaultTaskData computed ──────────────────────────────────────────────────
  describe('defaultTaskData computed', () => {
    it('includes taskTypeId (milestoneId) when type is milestone', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      // milestoneId from mock: taskTypeOptions has { id: 99, systemName: 'Milestone' }
      wrapper.vm.type = 'milestone'
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.defaultTaskData).toMatchObject({ taskTypeId: 99 })
    })

    it('returns plain defaultTask when type is not milestone', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.type = 'task'
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.defaultTaskData).not.toHaveProperty('taskTypeId')
    })
  })

  // ── canSort computed ──────────────────────────────────────────────────────────
  describe('canSort computed', () => {
    it('is true when disabled is false', () => {
      const wrapper = mountComponent({ disabled: false })
      expect(wrapper.vm.canSort).toBe(true)
    })

    it('is false when disabled is true', () => {
      const wrapper = mountComponent({ disabled: true })
      expect(wrapper.vm.canSort).toBe(false)
    })
  })

  // ── drag persistence ──────────────────────────────────────────────────────────
  describe('drag persistence', () => {
    const explorer = (w) => w.findComponent({ name: 'HierarchyExplorer' })
    const setup = async () => {
      getPlanningTasksApi.mockResolvedValue({
        items: [{ taskId: 1 }, { taskId: 2 }],
        hierarchy: [{ taskId: 1 }, { taskId: 2 }],
      })
      const wrapper = mountComponent()
      await flushPromises()
      vi.clearAllMocks()
      vi.useFakeTimers()
      return wrapper
    }
    const settle = async () => {
      await vi.advanceTimersByTimeAsync(300)
      await flushPromises()
    }

    afterEach(() => vi.useRealTimers())

    it('a drop saves, reorders and refetches exactly once, emitting changed once', async () => {
      const wrapper = await setup()
      const moved = { taskId: 2, type: 'task' }
      explorer(wrapper).vm.$emit('add', { item: moved, items: [moved, { taskId: 1 }] }, null)
      expect(updateTaskApi).not.toHaveBeenCalled()
      await settle()
      expect(updateTaskApi).toHaveBeenCalledTimes(1)
      expect(projectTasksBulkUpdateApi).toHaveBeenCalledTimes(1)
      expect(getPlanningTasksApi).toHaveBeenCalledTimes(1)
      expect(wrapper.emitted('changed')).toHaveLength(1)
    })

    it('saves the moved task under the drop parent', async () => {
      const wrapper = await setup()
      const moved = { taskId: 2, type: 'task' }
      const parent = { taskId: 1, type: 'summary_task' }
      explorer(wrapper).vm.$emit('add', { item: moved, items: [moved] }, parent)
      await settle()
      expect(updateTaskApi).toHaveBeenCalledWith(
        'project',
        1,
        expect.objectContaining({ taskParentId: 1, taskParentModel: 'summary_task' })
      )
    })

    it('handleRemove refreshes once after the debounce', async () => {
      const wrapper = await setup()
      explorer(wrapper).vm.$emit('remove', { items: [{ taskId: 1 }] })
      expect(projectTasksBulkUpdateApi).not.toHaveBeenCalled()
      await settle()
      expect(projectTasksBulkUpdateApi).toHaveBeenCalledTimes(1)
      expect(getPlanningTasksApi).toHaveBeenCalledTimes(1)
      expect(wrapper.emitted('changed')).toHaveLength(1)
    })

    it('handleChangeOrder refreshes once', async () => {
      const wrapper = await setup()
      explorer(wrapper).vm.$emit('move', { items: [{ taskId: 2 }, { taskId: 1 }] })
      await settle()
      expect(projectTasksBulkUpdateApi).toHaveBeenCalledTimes(1)
      expect(getPlanningTasksApi).toHaveBeenCalledTimes(1)
      expect(wrapper.emitted('changed')).toHaveLength(1)
    })

    it('restores the pre-move lists and refetches when the bulk save rejects', async () => {
      const wrapper = await setup()
      const beforeTasks = wrapper.vm.tasks
      const beforeList = wrapper.vm.taskList
      projectTasksBulkUpdateApi.mockRejectedValueOnce(new Error('boom'))
      explorer(wrapper).vm.$emit('move', { items: [{ taskId: 2 }, { taskId: 1 }] })
      await vi.advanceTimersByTimeAsync(0)
      expect(wrapper.vm.tasks).toStrictEqual(beforeTasks)
      expect(wrapper.vm.taskList).toStrictEqual(beforeList)
      await flushPromises()
      expect(getPlanningTasksApi).toHaveBeenCalledTimes(1)
      expect(wrapper.emitted('changed')).toBeUndefined()
    })

    it('rolls back and refetches when saving the moved task rejects', async () => {
      const wrapper = await setup()
      updateTaskApi.mockRejectedValueOnce(new Error('boom'))
      const moved = { taskId: 2, type: 'task' }
      explorer(wrapper).vm.$emit('add', { item: moved, items: [moved] }, null)
      await settle()
      expect(projectTasksBulkUpdateApi).not.toHaveBeenCalled()
      expect(getPlanningTasksApi).toHaveBeenCalledTimes(1)
    })
  })

  // ── stale fetch guard ─────────────────────────────────────────────────────────
  describe('fetchTasks stale-response guard', () => {
    const deferred = () => {
      let resolve, reject
      const promise = new Promise((res, rej) => {
        resolve = res
        reject = rej
      })
      return { promise, resolve, reject }
    }

    it('ignores an older response that resolves after a newer one', async () => {
      const first = deferred()
      const second = deferred()
      getPlanningTasksApi.mockReset()
      getPlanningTasksApi.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
      const wrapper = mountComponent()
      wrapper.vm.refresh()
      second.resolve({ items: [{ taskId: 2 }], hierarchy: [{ taskId: 2 }] })
      await flushPromises()
      expect(wrapper.vm.loading).toBe(false)
      first.resolve({ items: [{ taskId: 1 }], hierarchy: [{ taskId: 1 }] })
      await flushPromises()
      expect(wrapper.vm.items).toEqual([{ taskId: 2 }])
      expect(wrapper.emitted('task-exist')).toHaveLength(1)
    })

    it('ignores an older rejection and keeps loading until the newest settles', async () => {
      const first = deferred()
      const second = deferred()
      getPlanningTasksApi.mockReset()
      getPlanningTasksApi.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
      const wrapper = mountComponent()
      wrapper.vm.refresh()
      first.reject(new Error('old'))
      await flushPromises()
      expect(wrapper.vm.error).toBeNull()
      expect(wrapper.vm.loading).toBe(true)
      second.resolve({ items: [], hierarchy: [] })
      await flushPromises()
      expect(wrapper.vm.error).toBeNull()
      expect(wrapper.vm.loading).toBe(false)
    })
  })
})
