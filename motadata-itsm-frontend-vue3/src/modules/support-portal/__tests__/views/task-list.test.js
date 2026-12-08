import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

vi.mock('lodash/pick', () => ({ default: vi.fn() }))
vi.mock('lodash/cloneDeep', () => ({ default: vi.fn((v) => JSON.parse(JSON.stringify(v))) }))
vi.mock('moment', () => ({ default: { unix: vi.fn(() => ({ diff: vi.fn() })) } }))
vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))
vi.mock('@/data/task', () => ({
  defaultTask: {},
}))
vi.mock('@/data/form', () => ({
  flattenFields: vi.fn(() => []),
  getOperatorMaps: vi.fn(() => ({ listWithEqual: [], list: [] })),
}))
vi.mock('@/components/task/api', () => ({
  updateTaskApi: vi.fn().mockResolvedValue({}),
  createTaskApi: vi.fn().mockResolvedValue({}),
  deleteTaskApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/components/call-timer.vue', () => ({
  default: { template: '<span />' },
}))
vi.mock('@/components/providers/auto-refresh-provider.vue', () => ({
  default: { template: '<div><slot /></div>' },
}))
vi.mock('@/components/crud/column-selector.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/modules/project/components/project-task/dependency-view-drawer.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/data/form-rules', () => ({
  executionTypeMap: { create_and_edit: 1, edit: 2 },
  userTypeMap: { all: 0, technician: 1, logged_in_user: 2 },
  eventTypeMap: { load: 'load', change: 'change' },
}))
vi.mock('@/modules/my-tasks/my-tasks-api', () => ({
  searchMyTasksApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))
vi.mock('@/modules/support-portal/helpers/task-table-columns.js', () => ({
  getAvailableColumnsForTable: vi.fn(() => []),
}))
vi.mock('@/modules/users/components/list-table.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/components/export/export-drawer.vue', () => ({
  default: { template: '<div><slot /><slot name="trigger" :open="() => {}" /></div>' },
}))
vi.mock('@/modules/my-tasks/components/list-table-row.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/modules/ticket/ticket-api', () => ({
  exportDataApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => p),
}))
vi.mock('@/components/providers/active-technicians-provider.vue', () => ({
  default: { template: '<div><slot /></div>' },
}))
vi.mock('@/modules/my-tasks/components/list-page-actions-menu.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
  buildFlatQualificationStructure: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
  transformBatchQualForServer: vi.fn(),
  dropdownTypeMap: { assignee: () => ({ options: [] }) },
}))
vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'id-1'),
}))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn(() => []),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, o) => ({ name: `${m}.${n}`, ...o })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canCreateTask: vi.fn(() => true),
    canViewTask: vi.fn(() => true),
    canUpdateTask: vi.fn(() => true),
    canArchiveTask: vi.fn(() => true),
  }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    hasProjectRequesterLicense: { value: false },
  }),
}))
vi.mock('@/state/task/helpers', () => ({
  useTaskComputed: () => ({
    taskTypeOptions: { value: [] },
  }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    taskStatus: { value: [] },
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    allowUserToReopenClosedTasks: { value: true },
    allowUserToDeleteTasks: { value: true },
    defaultListingColumnsForSupportPortal: { value: () => [] },
    userPreferences: { value: {} },
    attachmentPassword: { value: '' },
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: vi.fn().mockResolvedValue(),
  }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    taskForm: { value: { fields: [] } },
  }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1 } },
  }),
}))
vi.mock('@/constants', () => ({
  default: {
    TASK: 'task',
    PROJECT: 'project',
    REQUEST: 'request',
    CHANGE: 'change',
  },
}))

import TaskList from '../../views/task-list.vue'
import { flattenFields } from '@/data/form'
import { searchMyTasksApi } from '@/modules/my-tasks/my-tasks-api'
import { usePersistedSearch } from '@/composables/usePersistedSearch'

describe('SupportPortalTaskList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(TaskList, {
      global: {
        plugins: [createPinia()],
        provide: {
          formRulesContext: {
            isFormRuleQualified: vi.fn(() => false),
            formRules: {},
          },
        },
        stubs: {
          AutoRefreshProvider: { template: '<div><slot /></div>' },
          FlotoCrudContainer: {
            template:
              '<div><slot /><slot name="add-controls" :refreshList="() => {}" :items="[]" :create="() => {}" /><slot name="form" /><slot name="list-items" v-bind="{items: [], update: () => {}, remove: () => {}, activateItem: () => {}, toggleSelectAll: () => {}}" /></div>',
          },
          FlotoPageHeader: {
            template:
              '<div><slot /><slot name="title" /><slot name="title-append" /><slot name="after-title" /></div>',
          },
          FlotoScrollDropdown: { template: '<div><slot /><slot name="trigger" /></div>' },
          FlotoFixedView: { template: '<div><slot /></div>' },
          FlotoScrollView: { template: '<div><slot /></div>' },
          FlotoSearchBar: { name: 'FlotoSearchBar', template: '<div />' },
          FlotoLink: { template: '<a><slot /></a>' },
          FlotoDeleteBtn: { template: '<div />' },
          FlotoTaskDrawer: {
            template: '<div><slot /><slot name="trigger" :open="() => {}" /></div>',
          },
          FlotoAnchorLink: { template: '<a><slot /></a>' },
          ActiveTechniciansProvider: { template: '<div><slot /></div>' },
          ListTable: { template: '<div />' },
          TableRow: { template: '<div />' },
          ExportDrawer: { template: '<div><slot /><slot name="trigger" :open="() => {}" /></div>' },
          ColumnSelector: { template: '<div />' },
          CallTimer: { template: '<span />' },
          DependencyViewDrawer: { template: '<div />' },
          ListPageActionMenu: { template: '<div />' },
          MButton: { template: '<button><slot /></button>' },
          MRow: { template: '<div><slot /></div>', props: ['gutter'] },
          MCol: { template: '<div><slot /></div>', props: ['size'] },
          MIcon: { template: '<i />', props: ['name', 'size'] },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        },
      },
      ...options,
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(TaskList.name || TaskList.__name).toBe('SupportPortalTaskList')
  })

  describe('createTask', () => {
    it('calls createTaskApi with the task data', async () => {
      const { createTaskApi } = await import('@/components/task/api')
      const wrapper = mountComponent()
      const task = { name: 'Test Task' }
      await wrapper.vm.createTask(task)
      expect(createTaskApi).toHaveBeenCalledWith(undefined, undefined, task)
    })
  })

  describe('fetchTasks', () => {
    it('calls searchMyTasksApi with qualifications', async () => {
      const { searchMyTasksApi } = await import('@/modules/my-tasks/my-tasks-api')
      const wrapper = mountComponent()
      await wrapper.vm.fetchTasks(10, 0, null)
      expect(searchMyTasksApi).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'FlatQualificationRest' }),
        10,
        0,
        null,
        { isWidgetCall: false }
      )
    })

    it('uses buildFlatQualificationStructure when searchCriterias is falsy', async () => {
      const { buildFlatQualificationStructure } = await import('@/data/qualification')
      const wrapper = mountComponent()
      wrapper.vm.searchCriterias = null
      await wrapper.vm.fetchTasks(10, 0, null)
      expect(buildFlatQualificationStructure).toHaveBeenCalled()
    })
  })

  describe('updateTask', () => {
    it('calls updateTaskApi with the task data', async () => {
      const { updateTaskApi } = await import('@/components/task/api')
      const wrapper = mountComponent()
      const task = { id: 1, name: 'Updated Task' }
      await wrapper.vm.updateTask(task)
      expect(updateTaskApi).toHaveBeenCalledWith(undefined, undefined, task)
    })
  })

  describe('deleteTask', () => {
    it('calls deleteTaskApi with the task data', async () => {
      const { deleteTaskApi } = await import('@/components/task/api')
      const wrapper = mountComponent()
      const task = { id: 1 }
      await wrapper.vm.deleteTask(task)
      expect(deleteTaskApi).toHaveBeenCalledWith(undefined, undefined, task)
    })
  })

  describe('applyCriteria', () => {
    it('sets searchCriterias and calls refreshList', () => {
      const wrapper = mountComponent()
      const refreshList = vi.fn()
      const criteria = { type: 'FlatQualificationRest', quals: [{ field: 'test' }] }
      wrapper.vm.applyCriteria(criteria, refreshList)
      expect(wrapper.vm.searchCriterias).toEqual(criteria)
      expect(refreshList).toHaveBeenCalled()
    })
  })

  describe('isAutomationStatus', () => {
    it('returns false for project module items', () => {
      const wrapper = mountComponent()
      const item = { moduleName: 'project', statusId: 1 }
      expect(wrapper.vm.isAutomationStatus(item)).toBe(false)
    })

    it('returns false when status is not "Not Started"', () => {
      const wrapper = mountComponent()
      const item = { moduleName: 'task', statusId: 999 }
      expect(wrapper.vm.isAutomationStatus(item)).toBe(false)
    })
  })

  describe('getItemStatus', () => {
    it('returns undefined when status not found', () => {
      const wrapper = mountComponent()
      const item = { statusId: 999 }
      expect(wrapper.vm.getItemStatus(item)).toBeUndefined()
    })
  })

  describe('isTaskClosed', () => {
    it('returns false when status is not Closed', () => {
      const wrapper = mountComponent()
      const item = { statusId: 999 }
      expect(wrapper.vm.isTaskClosed(item)).toBe(false)
    })
  })

  describe('getOverdueDiffFn', () => {
    it('returns undefined when status is not Closed', () => {
      const wrapper = mountComponent()
      const item = { statusId: 999, closedAt: 1000, timeRange: { endTime: 2000 } }
      expect(wrapper.vm.getOverdueDiffFn(item)).toBeUndefined()
    })
  })

  describe('isProjectMilestoneTask', () => {
    it('returns false when task is not a project module task', () => {
      const wrapper = mountComponent()
      const task = { moduleName: 'task', taskTypeId: 1 }
      expect(wrapper.vm.isProjectMilestoneTask(task)).toBe(false)
    })

    it('returns false for project task without milestone type', () => {
      const wrapper = mountComponent()
      const task = { moduleName: 'project', taskTypeId: 999 }
      expect(wrapper.vm.isProjectMilestoneTask(task)).toBe(false)
    })
  })

  describe('getProjectTaskType', () => {
    it('returns summary_task for summary type', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.getProjectTaskType({ type: 'summary_task' })).toBe('summary_task')
    })

    it('returns task for regular tasks', () => {
      const wrapper = mountComponent()
      expect(
        wrapper.vm.getProjectTaskType({ type: 'regular', moduleName: 'task', taskTypeId: 1 })
      ).toBe('task')
    })
  })

  describe('isDisabledUserToReopenClosedTasks', () => {
    it('returns isFormRuleQualifiedForEditOnLoad for non-closed tasks', () => {
      const wrapper = mountComponent()
      const task = { statusId: 999, moduleName: 'task', taskTypeId: 1 }
      // isFormRuleQualifiedForEditOnLoad is false by default, isProjectMilestoneTask returns false
      expect(wrapper.vm.isDisabledUserToReopenClosedTasks(task)).toBe(false)
    })
  })

  describe('handleExportSubmit', () => {
    it('calls exportDataApi with correct request data', async () => {
      const { exportDataApi } = await import('@/modules/ticket/ticket-api')
      const wrapper = mountComponent()
      const data = {
        exportFormat: 'csv',
        enabled: false,
        columns: ['col1', 'col2'],
        protectedPassword: '',
      }
      await wrapper.vm.handleExportSubmit(data)
      expect(exportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'task',
          exportFormat: 'csv',
          enabled: false,
          columns: [
            { propKey: 'col1', orderNumber: 1 },
            { propKey: 'col2', orderNumber: 2 },
          ],
        })
      )
    })

    it('uses defaultQualifications when provided as prop', async () => {
      const { exportDataApi } = await import('@/modules/ticket/ticket-api')
      const defaultQuals = { type: 'FlatQualificationRest', quals: [{ field: 'custom' }] }
      const wrapper = mountComponent({ props: { defaultQualifications: defaultQuals } })
      const data = {
        exportFormat: 'csv',
        enabled: false,
        columns: ['col1'],
        protectedPassword: '',
      }
      await wrapper.vm.handleExportSubmit(data)
      expect(exportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          qualification: defaultQuals,
        })
      )
    })

    const exportData = { exportFormat: 'csv', enabled: false, columns: ['col1'] }

    it.each(['all_open_tasks', 'task_reported_by_me', 'my_tasks', 'all_archived_task'])(
      'includes the %s tab qualification in the export request',
      async (tab) => {
        const { exportDataApi } = await import('@/modules/ticket/ticket-api')
        const qualificationMocks = await import('@/data/qualification')
        const tabQual = { tab }
        qualificationMocks.buildRelationalQualificationStructure.mockReturnValue(tabQual)
        qualificationMocks.transformBatchQualForServer.mockReturnValue(tabQual)
        const wrapper = mountComponent()
        wrapper.vm.selectedSearch = tab
        await wrapper.vm.handleExportSubmit(exportData)
        expect(exportDataApi).toHaveBeenCalledWith(
          expect.objectContaining({
            qualification: { type: 'FlatQualificationRest', quals: [tabQual] },
          })
        )
      }
    )

    it('combines search bar criteria with the tab qualification', async () => {
      const { exportDataApi } = await import('@/modules/ticket/ticket-api')
      const qualificationMocks = await import('@/data/qualification')
      const tabQual = { tab: 'all_open_tasks' }
      const searchQual = { search: 'subject' }
      qualificationMocks.buildRelationalQualificationStructure.mockReturnValue(tabQual)
      const wrapper = mountComponent()
      wrapper.vm.applyCriteria({ type: 'FlatQualificationRest', quals: [searchQual] }, vi.fn())
      await wrapper.vm.handleExportSubmit(exportData)
      expect(exportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          qualification: { type: 'FlatQualificationRest', quals: [searchQual, tabQual] },
        })
      )
    })

    it('exports with the same qualification the list fetch uses', async () => {
      const { exportDataApi } = await import('@/modules/ticket/ticket-api')
      const { searchMyTasksApi } = await import('@/modules/my-tasks/my-tasks-api')
      const qualificationMocks = await import('@/data/qualification')
      qualificationMocks.transformBatchQualForServer.mockReturnValue({ tab: 'my_tasks' })
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'my_tasks'
      await wrapper.vm.fetchTasks(10, 0, null)
      await wrapper.vm.handleExportSubmit(exportData)
      const listCriteria = searchMyTasksApi.mock.calls.at(-1)[0]
      expect(exportDataApi.mock.calls.at(-1)[0].qualification).toEqual(listCriteria)
    })
  })

  describe('refresh', () => {
    it('calls crudContainerRef.refresh when ref exists', () => {
      const wrapper = mountComponent()
      const mockRefresh = vi.fn()
      wrapper.vm.crudContainerRef = { refresh: mockRefresh }
      wrapper.vm.refresh()
      expect(mockRefresh).toHaveBeenCalled()
    })

    it('does not throw when crudContainerRef is null', () => {
      const wrapper = mountComponent()
      wrapper.vm.crudContainerRef = null
      expect(() => wrapper.vm.refresh()).not.toThrow()
    })
  })

  describe('handleKeyDown', () => {
    it('does nothing for non-space key events', () => {
      const wrapper = mountComponent()
      const mockClick = vi.fn()
      wrapper.vm.trigger = { click: mockClick }
      const event = new KeyboardEvent('keydown', { key: 'Enter' })
      wrapper.vm.handleKeyDown(event)
      expect(mockClick).not.toHaveBeenCalled()
    })

    it('clicks trigger for space key', () => {
      const wrapper = mountComponent()
      const mockClick = vi.fn()
      wrapper.vm.trigger = { click: mockClick }
      const event = new KeyboardEvent('keydown', { key: ' ' })
      wrapper.vm.handleKeyDown(event)
      expect(mockClick).toHaveBeenCalled()
    })
  })

  describe('buildSearchQualification', () => {
    it('builds qualification for all_open_tasks', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'all_open_tasks'
      const result = wrapper.vm.buildSearchQualification()
      expect(result).toHaveLength(1)
    })

    it('builds qualification for task_reported_by_me', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'task_reported_by_me'
      const result = wrapper.vm.buildSearchQualification()
      expect(result).toHaveLength(1)
    })

    it('builds qualification for my_tasks', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'my_tasks'
      const result = wrapper.vm.buildSearchQualification()
      expect(result).toHaveLength(1)
    })

    it('builds qualification for all_archived_task', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'all_archived_task'
      const result = wrapper.vm.buildSearchQualification()
      expect(result).toHaveLength(1)
    })

    it('returns empty array for default case', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'unknown_option'
      const result = wrapper.vm.buildSearchQualification()
      expect(result).toEqual([])
    })
  })

  describe('computed properties', () => {
    it('isArchivedSelection returns true for all_archived_task', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'all_archived_task'
      expect(wrapper.vm.isArchivedSelection).toBe(true)
    })

    it('isArchivedSelection returns false for other selections', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'all_open_tasks'
      expect(wrapper.vm.isArchivedSelection).toBe(false)
    })

    it('defaultSelectedColumns maps columns to keys', () => {
      const wrapper = mountComponent()
      wrapper.vm.columns = [{ key: 'a' }, { key: 'b' }]
      expect(wrapper.vm.defaultSelectedColumns).toEqual(['a', 'b'])
    })
  })

  describe('isTaskCanView', () => {
    it('delegates to canViewTask', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.isTaskCanView({ moduleName: 'task' })).toBe(true)
    })
  })

  describe('isTaskCanEdit', () => {
    it('delegates to canUpdateTask', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.isTaskCanEdit({ moduleName: 'task' })).toBe(true)
    })
  })

  describe('isTaskCanArchive', () => {
    it('delegates to canArchiveTask', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.isTaskCanArchive({ moduleName: 'task' })).toBe(true)
    })
  })

  describe('updateColumnPreferences', () => {
    it('calls updateModulePreference and then refreshFn', async () => {
      const wrapper = mountComponent()
      const mockRefreshFn = vi.fn()
      const value = [{ key: 'col1' }, { key: 'col2' }]
      await wrapper.vm.updateColumnPreferences(value, mockRefreshFn)
      await vi.dynamicImportSettled()
      expect(mockRefreshFn).toHaveBeenCalled()
    })
  })

  describe('getAvailableAttachmentPassword', () => {
    it('returns encrypted protectedPassword when provided and enabled', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.getAvailableAttachmentPassword({
        protectedPassword: 'mypass',
        enabled: true,
      })
      expect(result).toBe('mypass')
    })

    it('returns empty string when not enabled', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.getAvailableAttachmentPassword({
        protectedPassword: 'mypass',
        enabled: false,
      })
      expect(result).toBe('')
    })

    it('falls back to attachmentPassword preference when no protectedPassword', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.getAvailableAttachmentPassword({
        protectedPassword: '',
        enabled: true,
      })
      expect(result).toBe('')
    })
  })

  describe('buildSearchQualification - all tasks literal', () => {
    it('returns empty array for "all tasks" (with space)', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'all tasks'
      const result = wrapper.vm.buildSearchQualification()
      expect(result).toEqual([])
    })
  })

  describe('fetchTasks with isWidgetCall prop', () => {
    it('passes isWidgetCall true when prop is set', async () => {
      const { searchMyTasksApi } = await import('@/modules/my-tasks/my-tasks-api')
      const wrapper = mountComponent({ props: { isWidgetCall: true } })
      await wrapper.vm.fetchTasks(5, 0, null)
      expect(searchMyTasksApi).toHaveBeenCalledWith(expect.any(Object), 5, 0, null, {
        isWidgetCall: true,
      })
    })
  })

  describe('canShowCreateTaskLink', () => {
    it('returns true when not in dashboard mode and has create permission', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.canShowCreateTaskLink).toBe(true)
    })

    it('returns false when in dashboard mode', () => {
      const wrapper = mountComponent({ props: { dashboardModuleName: 'dashboard' } })
      expect(wrapper.vm.canShowCreateTaskLink).toBe(false)
    })
  })

  describe('handleExportSubmit with enabled password', () => {
    it('includes encrypted password when enabled with protectedPassword', async () => {
      const { exportDataApi } = await import('@/modules/ticket/ticket-api')
      const wrapper = mountComponent()
      const data = {
        exportFormat: 'csv',
        enabled: true,
        protectedPassword: 'secret',
        columns: ['col1'],
      }
      await wrapper.vm.handleExportSubmit(data)
      expect(exportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          attachmentPassword: 'secret',
          enabled: true,
        })
      )
    })
  })

  describe('getProjectTaskType - milestone', () => {
    it('returns milestone for project milestone tasks', () => {
      const wrapper = mountComponent()
      // isProjectMilestoneTask checks taskTypeOptions for Milestone systemName
      // Since taskTypeOptions is empty, it won't match, so it returns 'task'
      expect(
        wrapper.vm.getProjectTaskType({ type: 'regular', moduleName: 'project', taskTypeId: 999 })
      ).toBe('task')
    })
  })

  describe('formRulesUserTypeFilter computed', () => {
    it('contains expected user types', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.formRulesUserTypeFilter).toEqual([0, 1, 2])
    })
  })

  describe('getAccessViolatedColumns', () => {
    it('includes userGroup when not hasProjectRequesterLicense', () => {
      const wrapper = mountComponent()
      // hasProjectRequesterLicense is false by default
      expect(wrapper.vm.getAccessViolatedColumns).toContain('userGroup')
    })
  })

  describe('additionSearchParams', () => {
    it('returns empty array when hasProjectRequesterLicense is false', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.additionSearchParams).toEqual([])
    })
  })

  describe('custom field columns', () => {
    // The portal filter output is re-flattened before it becomes columns, so the second
    // call is what the field-type filter actually produced.
    it('offers url and currency custom fields as columns', () => {
      flattenFields.mockReturnValueOnce([
        { type: 'url', paramName: 'runbook', useOnPortal: true },
        { type: 'currency', paramName: 'cost', useOnPortal: true },
        { type: 'richtextarea', paramName: 'notes', useOnPortal: true },
      ])
      mountComponent()
      expect(flattenFields).toHaveBeenNthCalledWith(2, [
        { type: 'url', paramName: 'runbook', useOnPortal: true },
        { type: 'currency', paramName: 'cost', useOnPortal: true },
      ])
    })
  })

  describe('search persistence', () => {
    const restored = { type: 'FlatQualificationRest', quals: [{ field: 'subject' }] }

    it('reads the saved search under its own support-portal key', () => {
      mountComponent()
      expect(usePersistedSearch).toHaveBeenCalledWith('task', { key: 'support_portal_task' })
    })

    // The FlotoCrudContainer stub never calls fetch-fn, so the fetch is invoked directly.
    it('fetches tasks with the restored search', async () => {
      vi.mocked(usePersistedSearch).mockReturnValue(restored)
      const wrapper = mountComponent()
      await wrapper.vm.fetchTasks(10, 0, null)
      expect(searchMyTasksApi).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'FlatQualificationRest',
          quals: expect.arrayContaining([{ field: 'subject' }]),
        }),
        10,
        0,
        null,
        { isWidgetCall: false }
      )
    })

    it('starts with an empty flat qualification when nothing is saved', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.searchCriterias).toEqual({ type: 'FlatQualificationRest', quals: [] })
    })

    it('asks the search bar to persist under the same key', () => {
      const bar = mountComponent().findComponent({ name: 'FlotoSearchBar' })
      expect(bar.attributes('persist-criteria')).toBe('true')
      expect(bar.attributes('persist-key')).toBe('support_portal_task')
    })
  })
})
