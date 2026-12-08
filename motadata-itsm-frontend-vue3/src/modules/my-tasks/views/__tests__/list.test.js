import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ─────────────────────────────────────────────────────────────────

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {} }),
}))

vi.mock('@composables/useModules', () => ({
  useModules: () => ({}),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockCanCreateTask = vi.fn(() => true)
const mockCanViewTask = vi.fn(() => true)
const mockCanUpdateTask = vi.fn(() => true)
const mockCanArchiveTask = vi.fn(() => true)
vi.mock('@composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canCreateTask: mockCanCreateTask,
    canViewTask: mockCanViewTask,
    canUpdateTask: mockCanUpdateTask,
    canArchiveTask: mockCanArchiveTask,
  }),
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense: ref(false) }),
  useLicenseMethods: () => ({ fetchLicense: vi.fn() }),
}))

const mockTaskSearches = vi.fn(() => [])
const mockTaskSelectedSearch = vi.fn(() => ({}))
const mockTaskSearchCriterias = vi.fn(() => [])
const mockSelectPageSearch = vi.fn()
vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => ({
    taskSearches: mockTaskSearches,
    taskSelectedSearch: mockTaskSelectedSearch,
    taskSearchCriterias: mockTaskSearchCriterias,
  }),
  usePageMethods: () => ({
    fetchPage: vi.fn().mockResolvedValue(undefined),
    selectPageSearch: mockSelectPageSearch,
  }),
}))

vi.mock('@state/task/helpers', () => ({
  useTaskComputed: () => ({
    taskTypeOptions: ref([{ id: 99, systemName: 'Milestone' }]),
  }),
  useTaskMethods: () => ({ fetchTaskTypes: vi.fn() }),
}))

vi.mock('@state/status/helpers', () => ({
  useStatusComputed: () => ({
    taskStatus: ref([
      { key: 1, id: 1, systemName: 'Open' },
      { key: 2, id: 2, systemName: 'In Progress' },
      { key: 3, id: 3, systemName: 'Closed' },
      { key: 4, id: 4, systemName: 'Not Started' },
    ]),
  }),
  useStatusMethods: () => ({
    fetchTaskStatus: vi.fn().mockResolvedValue(undefined),
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    allowUserToReopenClosedTasks: ref(true),
    allowUserToDeleteTasks: ref(true),
    defaultListingColumns: ref(() => ['subject', 'statusId']),
    userPreferences: ref({}),
    attachmentPassword: ref(''),
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: vi.fn().mockResolvedValue(undefined),
  }),
}))

const mockGetFormByModule = vi.fn(() => ({ fields: [] }))
vi.mock('@state/form/helpers', () => ({
  useFormComputed: () => ({ taskForm: ref({ fields: [] }) }),
  useFormMethods: () => ({
    fetchTaskForm: vi.fn().mockResolvedValue(undefined),
  }),
}))

vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    forms: {},
    getFormByModule: mockGetFormByModule,
  }),
}))

vi.mock('@state/user-group/helpers', () => ({
  useUserGroupComputed: () => ({ userGroupsOptions: ref([]) }),
  useUserGroupMethods: () => ({ fetchUserGroups: vi.fn() }),
}))

vi.mock('@state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions: ref([]) }),
  useTechnicianMethods: () => ({ fetchTechnicians: vi.fn() }),
}))

const { mockEmitterOn, mockEmitterOff } = vi.hoisted(() => ({
  mockEmitterOn: vi.fn(),
  mockEmitterOff: vi.fn(),
}))
vi.mock('@utils/emitter', () => ({
  default: { on: mockEmitterOn, off: mockEmitterOff },
}))

vi.mock('@data/task', () => ({
  defaultTask: { id: null, subject: '', statusId: null },
}))

vi.mock('@data/form', () => ({
  flattenFields: (arr) => arr,
  getOperatorMaps: () => ({ list: [], listWithEqual: [] }),
}))

vi.mock('@components/task/api', () => ({
  updateTaskApi: vi.fn().mockResolvedValue({}),
  createTaskApi: vi.fn().mockResolvedValue({}),
  deleteTaskApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@data/form-rules', () => ({
  executionTypeMap: { create_and_edit: 'create_and_edit', edit: 'edit' },
  userTypeMap: { all: 'all', technician: 'technician', logged_in_user: 'logged_in_user' },
  eventTypeMap: { load: 'load', change: 'change' },
}))

const mockIsArchivedQual = vi.fn(() => false)
const mockIsSpamQual = vi.fn(() => false)
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({})),
  isArchivedQualExist: (...args) => mockIsArchivedQual(...args),
  isSpamQualExist: (...args) => mockIsSpamQual(...args),
}))

const mockSearchMyTasks = vi.fn().mockResolvedValue({ items: [], total: 0 })
vi.mock('../../my-tasks-api', () => ({
  searchMyTasksApi: (...args) => mockSearchMyTasks(...args),
}))

vi.mock('../../components/my-task-kanban-view.vue', () => ({
  default: { name: 'MyTaskKanbanView', template: '<div class="kanban-stub" />' },
}))

vi.mock('@components/call-timer.vue', () => ({
  default: { name: 'CallTimer', template: '<div />' },
}))

vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: vi.fn(() => [
    { key: 'subject', name: 'Subject', sortable: true },
    { key: 'statusId', name: 'Status', sortable: false },
  ]),
}))

vi.mock('../../components/list-table.vue', () => ({
  default: { name: 'ListTable', template: '<div />' },
}))

vi.mock('@components/export/export-drawer.vue', () => ({
  default: { name: 'ExportDrawer', template: '<div />' },
}))

vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', template: '<div />' },
}))

vi.mock('@components/crud/column-selector.vue', () => ({
  default: { name: 'ColumnSelector', template: '<div />' },
}))

vi.mock('../../components/list-table-row.vue', () => ({
  default: { name: 'TableRow', template: '<div />' },
}))

vi.mock('@modules/ticket/ticket-api', () => ({
  exportDataApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => `enc:${p}`),
}))

vi.mock('@src/modules/reports/reports-api', () => ({
  downloadApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@components/providers/auto-refresh-provider.vue', () => ({
  default: { name: 'AutoRefreshProvider', template: '<div><slot /></div>' },
}))

vi.mock('@components/providers/active-technicians-provider.vue', () => ({
  default: { name: 'ActiveTechniciansProvider', template: '<div><slot /></div>' },
}))

vi.mock('../../components/list-page-actions-menu.vue', () => ({
  default: { name: 'ListPageActionMenu', template: '<div />' },
}))

let idCounter = 0
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => `gen-${++idCounter}`),
}))

vi.mock('@data/qualification', () => ({
  dropdownTypeMap: {
    assignee: () => ({ options: [] }),
  },
}))

vi.mock('@/constants', () => ({
  default: { TASK: 'task', PROJECT: 'project' },
}))

vi.mock('@modules/project/components/project-task/dependency-view-drawer.vue', () => ({
  default: { name: 'DependencyViewDrawer', template: '<div />' },
}))

vi.mock('../../components/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />', emits: ['bulk-update-error'] },
}))

vi.mock('../../components/bulk-update-error-drawer.vue', () => ({
  default: { name: 'BulkUpdateErrorDrawer', template: '<div />' },
}))

import MyTasksPage from '../list.vue'
import { getAvailableColumnsForTable } from '../../helpers/table-columns'

const mountComp = (props = {}) =>
  shallowMount(MyTasksPage, {
    props: { ...props },
    global: {
      provide: {
        formRulesContext: {
          isFormRuleQualified: vi.fn(() => false),
          formRules: {},
        },
      },
    },
  })

// Mount WITHOUT a formRulesContext provider, mirroring the dashboard KPI widget
// view where no FormRulesProvider ancestor exists (unprovided inject).
const mountWithoutFormRulesProvider = (props = {}) =>
  shallowMount(MyTasksPage, { props: { ...props } })

beforeEach(() => {
  mockCanCreateTask.mockReturnValue(true)
  mockCanViewTask.mockReturnValue(true)
  mockCanUpdateTask.mockReturnValue(true)
  mockCanArchiveTask.mockReturnValue(true)
  mockIsArchivedQual.mockReturnValue(false)
  mockSearchMyTasks.mockClear()
  mockSelectPageSearch.mockClear()
  mockEmitterOn.mockClear()
  mockEmitterOff.mockClear()
})

describe('MyTasksPage (list.vue)', () => {
  describe('rendering (S7 smoke)', () => {
    it('renders without errors', () => {
      const wrapper = mountComp()
      expect(wrapper.exists()).toBe(true)
    })

    it('has component name MyTasksPage', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$options.name).toBe('MyTasksPage')
    })

    it('registers refresh event listener on mount', () => {
      mountComp()
      expect(mockEmitterOn).toHaveBeenCalledWith('app:task:list:refresh', expect.any(Function))
    })
  })

  describe('default props', () => {
    it('searchTitle defaults to null', () => {
      const wrapper = mountComp()
      expect(wrapper.props('searchTitle')).toBeNull()
    })

    it('allowKanbanView defaults to true', () => {
      const wrapper = mountComp()
      expect(wrapper.props('allowKanbanView')).toBe(true)
    })

    it('isWidgetCall defaults to false', () => {
      const wrapper = mountComp()
      expect(wrapper.props('isWidgetCall')).toBe(false)
    })
  })

  describe('moduleName computed', () => {
    it('returns Constants.TASK', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.moduleName).toBe('task')
    })
  })

  describe('canShowCreateTaskLink computed (S7 + permission)', () => {
    it('is true when no dashboardModuleName and canCreateTask is true', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.canShowCreateTaskLink).toBe(true)
    })

    it('is false when dashboardModuleName is set', () => {
      const wrapper = mountComp({ dashboardModuleName: 'asset' })
      expect(wrapper.vm.$.setupState.canShowCreateTaskLink).toBe(false)
    })

    it('is false when canCreateTask returns false', () => {
      mockCanCreateTask.mockReturnValue(false)
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.canShowCreateTaskLink).toBe(false)
    })
  })

  describe('isAllowedActionColumn / isArchivedSelection (S6, archive view)', () => {
    it('isAllowedActionColumn is true when search is not archived', () => {
      mockIsArchivedQual.mockReturnValue(false)
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.isAllowedActionColumn).toBe(true)
    })

    it('isArchivedSelection mirrors isArchivedQualExist', () => {
      mockIsArchivedQual.mockReturnValue(true)
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.isArchivedSelection).toBe(true)
    })
  })

  describe('bulkActionMode (S12)', () => {
    it('returns archive when archived qualification active', () => {
      mockIsArchivedQual.mockReturnValue(true)
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.bulkActionMode).toBe('archive')
    })

    it('returns undefined when no archived qualification', () => {
      mockIsArchivedQual.mockReturnValue(false)
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.bulkActionMode).toBeUndefined()
    })
  })

  describe('helper: getItemStatus / isAutomationStatus / isTaskClosed', () => {
    it('getItemStatus resolves systemName from taskStatus', () => {
      const wrapper = mountComp()
      const fn = wrapper.vm.$.setupState.getItemStatus
      expect(fn({ statusId: 3 })).toBe('Closed')
    })

    it('getItemStatus returns undefined for unknown statusId', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.getItemStatus({ statusId: 999 })).toBeUndefined()
    })

    it('isAutomationStatus returns true for non-project Not Started', () => {
      const wrapper = mountComp()
      expect(
        wrapper.vm.$.setupState.isAutomationStatus({ statusId: 4, moduleName: 'request' })
      ).toBe(true)
    })

    it('isAutomationStatus returns false for project tasks', () => {
      const wrapper = mountComp()
      expect(
        wrapper.vm.$.setupState.isAutomationStatus({ statusId: 4, moduleName: 'project' })
      ).toBe(false)
    })

    it('isTaskClosed returns true for closed statusId', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.isTaskClosed({ statusId: 3 })).toBe(true)
    })

    it('isTaskClosed returns false for open statusId', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.isTaskClosed({ statusId: 1 })).toBe(false)
    })
  })

  describe('helper: getOverdueDiffFn', () => {
    it('returns 0 when closed before endTime', () => {
      const wrapper = mountComp()
      const item = {
        statusId: 3,
        closedAt: 1000,
        timeRange: { endTime: 2000 },
      }
      expect(wrapper.vm.$.setupState.getOverdueDiffFn(item)).toBe(0)
    })

    it('returns negative difference (endTime - closedAt) when closed late', () => {
      const wrapper = mountComp()
      const item = {
        statusId: 3,
        closedAt: 5000000,
        timeRange: { endTime: 2000000 },
      }
      const result = wrapper.vm.$.setupState.getOverdueDiffFn(item)
      expect(result).toBeLessThan(0)
    })

    it('returns undefined when not closed', () => {
      const wrapper = mountComp()
      expect(
        wrapper.vm.$.setupState.getOverdueDiffFn({ statusId: 1, timeRange: {} })
      ).toBeUndefined()
    })
  })

  describe('helper: isProjectMilestoneTask / getProjectTaskType (S2 task-type)', () => {
    it('isProjectMilestoneTask true for project task with Milestone taskTypeId', () => {
      const wrapper = mountComp()
      expect(
        wrapper.vm.$.setupState.isProjectMilestoneTask({
          moduleName: 'project',
          taskTypeId: 99,
        })
      ).toBe(true)
    })

    it('isProjectMilestoneTask false for non-project task', () => {
      const wrapper = mountComp()
      expect(
        wrapper.vm.$.setupState.isProjectMilestoneTask({
          moduleName: 'request',
          taskTypeId: 99,
        })
      ).toBe(false)
    })

    it('getProjectTaskType returns summary_task for type=summary_task', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.getProjectTaskType({ type: 'summary_task' })).toBe(
        'summary_task'
      )
    })

    it('getProjectTaskType returns milestone for project Milestone task', () => {
      const wrapper = mountComp()
      expect(
        wrapper.vm.$.setupState.getProjectTaskType({
          type: 'task',
          moduleName: 'project',
          taskTypeId: 99,
        })
      ).toBe('milestone')
    })

    it('getProjectTaskType returns task for regular task', () => {
      const wrapper = mountComp()
      expect(
        wrapper.vm.$.setupState.getProjectTaskType({
          type: 'task',
          moduleName: 'request',
        })
      ).toBe('task')
    })
  })

  describe('helper: isDisabledUserToReopenClosedTasks', () => {
    it('returns true for project milestone task', () => {
      const wrapper = mountComp()
      expect(
        wrapper.vm.$.setupState.isDisabledUserToReopenClosedTasks({
          moduleName: 'project',
          taskTypeId: 99,
          statusId: 1,
        })
      ).toBe(true)
    })

    it('returns false for regular open task with reopen allowed', () => {
      const wrapper = mountComp()
      expect(
        wrapper.vm.$.setupState.isDisabledUserToReopenClosedTasks({
          moduleName: 'request',
          statusId: 1,
        })
      ).toBe(false)
    })
  })

  describe('helper: isTaskCanView/Edit/Archive (S11, RB)', () => {
    it('isTaskCanView delegates to canViewTask', () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.isTaskCanView({ moduleName: 'request' })
      expect(mockCanViewTask).toHaveBeenCalledWith('request')
    })

    it('isTaskCanEdit delegates to canUpdateTask', () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.isTaskCanEdit({ moduleName: 'request' })
      expect(mockCanUpdateTask).toHaveBeenCalledWith('request')
    })

    it('isTaskCanArchive delegates to canArchiveTask', () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.isTaskCanArchive({ moduleName: 'request' })
      expect(mockCanArchiveTask).toHaveBeenCalledWith('request')
    })
  })

  describe('CRUD methods (S8 create, S11 update, S2 delete)', () => {
    it('createTask delegates to createTaskApi', async () => {
      const { createTaskApi } = await import('@components/task/api')
      const wrapper = mountComp()
      await wrapper.vm.$.setupState.createTask({ subject: 'New' })
      expect(createTaskApi).toHaveBeenCalledWith(undefined, undefined, { subject: 'New' })
    })

    it('updateTask delegates to updateTaskApi', async () => {
      const { updateTaskApi } = await import('@components/task/api')
      const wrapper = mountComp()
      await wrapper.vm.$.setupState.updateTask({ id: 1, subject: 'X' })
      expect(updateTaskApi).toHaveBeenCalledWith(undefined, undefined, { id: 1, subject: 'X' })
    })

    it('deleteTask delegates to deleteTaskApi', async () => {
      const { deleteTaskApi } = await import('@components/task/api')
      const wrapper = mountComp()
      await wrapper.vm.$.setupState.deleteTask({ id: 1 })
      expect(deleteTaskApi).toHaveBeenCalledWith(undefined, undefined, { id: 1 })
    })
  })

  describe('fetchTasks (S7 list load)', () => {
    it('calls searchMyTasksApi with limit/offset/sort', async () => {
      const wrapper = mountComp()
      await wrapper.vm.$.setupState.fetchTasks(50, 0, 'subject')
      expect(mockSearchMyTasks).toHaveBeenCalledWith(expect.anything(), 50, 0, 'subject', {
        isWidgetCall: false,
      })
    })

    it('uses defaultQualifications when provided as prop', async () => {
      const wrapper = mountComp({ defaultQualifications: { fixed: true } })
      await wrapper.vm.$.setupState.fetchTasks(10, 0)
      expect(mockSearchMyTasks).toHaveBeenCalledWith({ fixed: true }, 10, 0, undefined, {
        isWidgetCall: false,
      })
    })

    it('passes isWidgetCall flag through additionalUrlParams', async () => {
      const wrapper = mountComp({ isWidgetCall: true })
      await wrapper.vm.$.setupState.fetchTasks(10, 0)
      expect(mockSearchMyTasks).toHaveBeenCalledWith(expect.anything(), 10, 0, undefined, {
        isWidgetCall: true,
      })
    })
  })

  describe('handleSearchChange (S14 search switch)', () => {
    it('emits viewChange to list when search is archive', () => {
      const wrapper = mountComp()
      const refresh = vi.fn()
      wrapper.vm.$.setupState.handleSearchChange({ systemName: 'task_archive' }, refresh)
      expect(wrapper.emitted('viewChange')).toBeTruthy()
      expect(wrapper.emitted('viewChange')[0][0]).toBe('list')
    })

    it('does not emit viewChange for non-archive search', () => {
      const wrapper = mountComp()
      const refresh = vi.fn()
      wrapper.vm.$.setupState.handleSearchChange({ systemName: 'all_tasks' }, refresh)
      expect(wrapper.emitted('viewChange')).toBeFalsy()
    })

    it('does not re-select the search, which would wipe the chips on every remount', () => {
      const wrapper = mountComp()
      mockSelectPageSearch.mockClear()
      wrapper.vm.$.setupState.handleSearchChange({ systemName: 'all_tasks' }, vi.fn())
      expect(mockSelectPageSearch).not.toHaveBeenCalled()
    })

    it('always calls refresh callback', () => {
      const wrapper = mountComp()
      const refresh = vi.fn()
      wrapper.vm.$.setupState.handleSearchChange({ systemName: 'all' }, refresh)
      expect(refresh).toHaveBeenCalled()
    })
  })

  describe('handleBulkUpdateErrors (S12 bulk error drawer)', () => {
    it('stores failed list when present', () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.handleBulkUpdateErrors([{ id: 1, message: 'denied' }])
      expect(wrapper.vm.$.setupState.bulkUpdateErrors).toEqual([{ id: 1, message: 'denied' }])
    })

    it('does nothing when failed list is empty', () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.handleBulkUpdateErrors([])
      expect(wrapper.vm.$.setupState.bulkUpdateErrors).toBeNull()
    })

    it('does nothing when failed list is null', () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.handleBulkUpdateErrors(null)
      expect(wrapper.vm.$.setupState.bulkUpdateErrors).toBeNull()
    })
  })

  describe('refresh', () => {
    it('calls crudContainerRef.refresh when ref present', () => {
      const wrapper = mountComp()
      const refresh = vi.fn()
      wrapper.vm.$.setupState.crudContainerRef = { refresh }
      wrapper.vm.$.setupState.refresh()
      expect(refresh).toHaveBeenCalled()
    })

    it('tolerates missing crudContainerRef', () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.crudContainerRef = null
      expect(() => wrapper.vm.$.setupState.refresh()).not.toThrow()
    })
  })

  describe('view ref (kanban switch S9, 6.1)', () => {
    it('view defaults to list', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.view).toBe('list')
    })
  })

  describe('additionSearchParams (license-gated)', () => {
    it('returns empty array when no project requester license', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.additionSearchParams).toEqual([])
    })
  })

  describe('selectable prop + effectiveSelectable (TFS-42378 KPI widget selection)', () => {
    it('selectable prop defaults to false', () => {
      const wrapper = mountComp()
      expect(wrapper.props('selectable')).toBe(false)
    })

    it('effectiveSelectable is true for standalone list (no dashboardModuleName)', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.effectiveSelectable).toBe(true)
    })

    it('effectiveSelectable falls back to selectable (false) when dashboardModuleName is set', () => {
      const wrapper = mountComp({ dashboardModuleName: 'asset' })
      expect(wrapper.vm.$.setupState.effectiveSelectable).toBe(false)
    })

    it('effectiveSelectable honours selectable=true even when dashboardModuleName is set', () => {
      const wrapper = mountComp({ dashboardModuleName: 'asset', selectable: true })
      expect(wrapper.vm.$.setupState.effectiveSelectable).toBe(true)
    })

    it('effectiveSelectable stays true for standalone list even if selectable=false', () => {
      const wrapper = mountComp({ selectable: false })
      expect(wrapper.vm.$.setupState.effectiveSelectable).toBe(true)
    })
  })

  describe('formRulesContext guard on mount (TFS-42378 dashboard widget, no provider)', () => {
    it('mounts without throwing when formRulesContext is not provided', () => {
      expect(() => mountWithoutFormRulesProvider()).not.toThrow()
    })

    it('mounts for a dashboard widget (no provider) without throwing', () => {
      expect(() =>
        mountWithoutFormRulesProvider({ dashboardModuleName: 'asset', isWidgetCall: true })
      ).not.toThrow()
    })

    it('leaves isFormRuleQualifiedForEditOnLoad false when context is absent', () => {
      const wrapper = mountWithoutFormRulesProvider()
      expect(wrapper.vm.$.setupState.isFormRuleQualifiedForEditOnLoad).toBe(false)
    })

    it('still renders the page when context is absent', () => {
      const wrapper = mountWithoutFormRulesProvider()
      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('custom field columns', () => {
    // Both types are offered by this module's form, so both have to clear the field-type
    // filter or the column selector never lists them.
    it('offers url and currency custom fields as columns', () => {
      mockGetFormByModule.mockReturnValue({
        fields: [
          { type: 'url', key: 'runbook' },
          { type: 'currency', key: 'cost' },
          { type: 'richtextarea', key: 'notes' },
        ],
      })
      // The page only prepares columns after its form fetch resolves, so drive it directly.
      mountComp().vm.prepareAvailableColumns()
      expect(getAvailableColumnsForTable).toHaveBeenCalledWith([
        { type: 'url', key: 'runbook' },
        { type: 'currency', key: 'cost' },
      ])
    })
  })
})
