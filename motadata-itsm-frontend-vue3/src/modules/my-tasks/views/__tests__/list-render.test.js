import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { crudContainerStub, slotStub } from '@tests/helpers/slot-stub'

const { ctl, spies } = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    ctl: {
      license: ref(false),
      searches: ref([]),
      selected: ref({}),
      criteria: ref([]),
      statuses: ref([]),
      allowDelete: ref(true),
      allowReopen: ref(true),
      prefColumns: ref(['name', 'statusId']),
      routeParams: {},
      perms: { create: true, view: true, update: true, archive: true },
    },
    spies: {
      selectPageSearch: vi.fn(),
      searchMyTasks: vi.fn(),
      exportData: vi.fn(),
      download: vi.fn(),
      updatePref: vi.fn(),
      getModuleRoute: vi.fn(),
      fetchTaskForm: vi.fn(),
      fetchTaskStatus: vi.fn(),
    },
  }
})

vi.mock('vue-router', () => ({ useRoute: () => ({ params: ctl.routeParams }) }))
vi.mock('@composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: spies.getModuleRoute }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canCreateTask: () => ctl.perms.create,
    canViewTask: () => ctl.perms.view,
    canUpdateTask: () => ctl.perms.update,
    canArchiveTask: () => ctl.perms.archive,
  }),
}))
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense: ctl.license }),
  useLicenseMethods: () => ({ fetchLicense: vi.fn() }),
}))
vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => ({
    taskSearches: () => ctl.searches.value,
    taskSelectedSearch: () => ctl.selected.value,
    taskSearchCriterias: () => ctl.criteria.value,
  }),
  usePageMethods: () => ({ selectPageSearch: spies.selectPageSearch }),
}))
vi.mock('@state/task/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useTaskComputed: () => ({ taskTypeOptions: ref([{ id: 99, systemName: 'Milestone' }]) }),
    useTaskMethods: () => ({ fetchTaskTypes: vi.fn() }),
  }
})
vi.mock('@state/status/helpers', () => ({
  useStatusComputed: () => ({ taskStatus: ctl.statuses }),
  useStatusMethods: () => ({ fetchTaskStatus: spies.fetchTaskStatus }),
}))
vi.mock('@state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: () => ({
      allowUserToReopenClosedTasks: ctl.allowReopen,
      allowUserToDeleteTasks: ctl.allowDelete,
      defaultListingColumns: ref(() => ctl.prefColumns.value),
      userPreferences: ref({}),
      attachmentPassword: ref('pw'),
    }),
    usePreferenceMethods: () => ({ updateModulePreference: spies.updatePref }),
  }
})
vi.mock('@state/form/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useFormComputed: () => ({ taskForm: ref({ fields: [] }) }),
    useFormMethods: () => ({ fetchTaskForm: spies.fetchTaskForm }),
  }
})
vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({ forms: {}, getFormByModule: () => ({ fields: [] }) }),
}))
vi.mock('@state/user-group/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useUserGroupComputed: () => ({ userGroupsOptions: ref([]) }),
    useUserGroupMethods: () => ({ fetchUserGroups: vi.fn() }),
  }
})
vi.mock('@state/technician/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useTechnicianComputed: () => ({ technicianOptions: ref([]) }),
    useTechnicianMethods: () => ({ fetchTechnicians: vi.fn() }),
  }
})
vi.mock('@components/task/api', () => ({
  updateTaskApi: vi.fn(),
  createTaskApi: vi.fn(),
  deleteTaskApi: vi.fn(),
}))
vi.mock('@data/qualification', async (importOriginal) => ({
  ...(await importOriginal()),
  dropdownTypeMap: { assignee: () => ({ options: [{ key: 'me' }] }) },
}))
vi.mock('../../my-tasks-api', () => ({ searchMyTasksApi: (...a) => spies.searchMyTasks(...a) }))
vi.mock('@modules/ticket/ticket-api', () => ({ exportDataApi: (...a) => spies.exportData(...a) }))
vi.mock('@src/modules/reports/reports-api', () => ({ downloadApi: (...a) => spies.download(...a) }))
vi.mock('@utils/password', () => ({ getEncryptedPassword: (p) => `enc:${p}` }))
vi.mock('@utils/id', () => ({ generateId: () => 'gid' }))
vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: () => [
    { key: 'name', name: 'Name', sortable: true },
    { key: 'statusId', name: 'Status', sortable: false },
  ],
}))

const { stubFactory } = vi.hoisted(() => ({
  stubFactory: async (name) => {
    const { slotStub: make } = await import('@tests/helpers/slot-stub')
    return { default: make(name) }
  },
}))
vi.mock('../../components/my-task-kanban-view.vue', () => stubFactory('MyTaskKanbanView'))
vi.mock('@components/call-timer.vue', () => stubFactory('CallTimer'))
vi.mock('@components/export/export-drawer.vue', () => stubFactory('ExportDrawer'))
vi.mock('@modules/reports/components/export-button.vue', () => stubFactory('ExportButton'))
vi.mock('@components/crud/column-selector.vue', () => stubFactory('ColumnSelector'))
vi.mock('../../components/list-page-actions-menu.vue', () => stubFactory('ListPageActionMenu'))
vi.mock('../../components/bulk-actions.vue', () => stubFactory('BulkActions'))
vi.mock('../../components/bulk-update-error-drawer.vue', () => stubFactory('BulkUpdateErrorDrawer'))
vi.mock('@modules/project/components/project-task/dependency-view-drawer.vue', () =>
  stubFactory('DependencyViewDrawer')
)
vi.mock('@components/providers/auto-refresh-provider.vue', () => stubFactory('AutoRefreshProvider'))
vi.mock('@components/providers/active-technicians-provider.vue', () =>
  stubFactory('ActiveTechniciansProvider')
)

// Renders one row per item through the page's #row slot, as the real table does.
vi.mock('../../components/list-table.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'ListTable',
      inheritAttrs: false,
      setup(_, { slots, attrs }) {
        return () =>
          h(
            'div',
            { class: 'list-table' },
            (attrs.items || []).map((item) => slots.row?.({ item, index: 0 }))
          )
      },
    }),
  }
})
vi.mock('../../components/list-table-row.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'TableRow',
      inheritAttrs: false,
      setup(_, { slots, attrs }) {
        return () =>
          h('div', { class: 'table-row', 'data-disabled': String(attrs.disabled) }, [
            h('span', { class: 'cell-name' }, attrs.item.name),
            h('span', { class: 'cell-status' }, attrs['get-item-status'](attrs.item) || ''),
            h('span', { class: 'cell-due' }, String(attrs.item.timeRange?.endTime ?? '')),
            h('span', { class: 'cell-assignee' }, attrs.item.technicianName || ''),
            h('span', { class: 'cell-overdue' }, String(attrs['get-overdue-diff-fn'](attrs.item))),
            h(
              'span',
              { class: 'cell-milestone' },
              String(attrs['is-project-milestone-task'](attrs.item))
            ),
            h(
              'span',
              { class: 'cell-noreopen' },
              String(attrs['is-disabled-user-to-reopen-closed-tasks'](attrs.item))
            ),
            h('table', [h('tr', slots.actions?.({ item: attrs.item, disabled: attrs.disabled }))]),
          ])
      },
    }),
  }
})

import MyTasksPage from '../list.vue'
import { transformSearchCriteriasForServer } from '@data/search'

const wrappers = []
let crud

const OPEN = { key: 1, id: 1, systemName: 'Open' }
const CLOSED = { key: 3, id: 3, systemName: 'Closed' }
const NOT_STARTED = { key: 4, id: 4, systemName: 'Not Started' }

const task = (over = {}) => ({
  id: 1,
  name: 'T-1',
  subject: 'Fix login',
  statusId: 1,
  moduleName: 'request',
  technicianName: 'Asha',
  timeRange: { endTime: 5000 },
  reference: 7,
  ...over,
})

const create = async (props = {}, items = [task()], options = {}) => {
  crud = crudContainerStub({ items })
  const wrapper = mount(MyTasksPage, {
    props,
    global: {
      provide: { formRulesContext: { isFormRuleQualified: () => false, formRules: {} } },
      stubs: {
        FlotoCrudContainer: crud.stub,
        FlotoPageHeader: slotStub('FlotoPageHeader'),
        MTooltip: slotStub('MTooltip'),
        MAlert: slotStub('MAlert'),
        FlotoTaskDrawer: slotStub('FlotoTaskDrawer', {
          slotProps: { trigger: { open: () => {} } },
        }),
        FlotoFixedView: slotStub('FlotoFixedView'),
        FlotoScrollView: slotStub('FlotoScrollView'),
      },
      ...options,
    },
  })
  wrappers.push(wrapper)
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  ctl.license.value = false
  ctl.searches.value = []
  ctl.selected.value = {}
  ctl.criteria.value = []
  ctl.statuses.value = [OPEN, CLOSED, NOT_STARTED]
  ctl.allowDelete.value = true
  ctl.allowReopen.value = true
  ctl.prefColumns.value = ['name', 'statusId']
  ctl.routeParams = {}
  Object.assign(ctl.perms, { create: true, view: true, update: true, archive: true })
  Object.values(spies).forEach((s) => s.mockReset())
  spies.fetchTaskForm.mockResolvedValue(undefined)
  spies.fetchTaskStatus.mockResolvedValue(undefined)
  spies.updatePref.mockResolvedValue(undefined)
  spies.getModuleRoute.mockImplementation((m, r, o) => ({ m, r, o }))
  window.history.replaceState(null, '')
})

afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

describe('MyTasksPage rendered rows', () => {
  it('shows each task name, status, due date and assignee in its row', async () => {
    const w = await create({}, [
      task({
        id: 1,
        name: 'T-1',
        statusId: 1,
        technicianName: 'Asha',
        timeRange: { endTime: 111 },
      }),
      task({
        id: 2,
        name: 'T-2',
        statusId: 3,
        technicianName: 'Ravi',
        timeRange: { endTime: 222 },
      }),
    ])
    const rows = w.findAll('.table-row')
    expect(rows).toHaveLength(2)
    expect(rows[0].find('.cell-name').text()).toBe('T-1')
    expect(rows[0].find('.cell-status').text()).toBe('Open')
    expect(rows[0].find('.cell-due').text()).toBe('111')
    expect(rows[0].find('.cell-assignee').text()).toBe('Asha')
    expect(rows[1].find('.cell-status').text()).toBe('Closed')
    expect(rows[1].find('.cell-assignee').text()).toBe('Ravi')
  })

  it.each([
    ['open task the user may edit', task(), false],
    ['closed task', task({ statusId: 3 }), true],
    ['automation "Not Started" non-project task', task({ statusId: 4 }), true],
    ['task referenced in a staged item', task({ referenceInStage: true }), true],
  ])('row disabled: %s -> %s', async (_n, item, disabled) => {
    const w = await create({}, [item])
    expect(w.find('.table-row').attributes('data-disabled')).toBe(String(disabled))
  })

  it('disables the row when the user cannot update the task', async () => {
    ctl.perms.update = false
    const w = await create()
    expect(w.find('.table-row').attributes('data-disabled')).toBe('true')
  })

  it('"Not Started" is not an automation lock for project tasks', async () => {
    const w = await create({}, [task({ statusId: 4, moduleName: 'project' })])
    expect(w.find('.table-row').attributes('data-disabled')).toBe('false')
  })

  it('disables every row when the selected search is the archive view', async () => {
    ctl.selected.value = { qualifications: [{ paramName: 'removed' }] }
    const w = await create()
    expect(w.find('.table-row').attributes('data-disabled')).toBe('true')
  })

  describe('row helpers handed to the table', () => {
    it('overdue diff is 0 when a closed task finished before its end time', async () => {
      const w = await create({}, [
        task({ statusId: 3, closedAt: 1000, timeRange: { endTime: 5000 } }),
      ])
      expect(w.find('.cell-overdue').text()).toBe('0')
    })

    it('overdue diff is the (negative) lateness when closed after the end time', async () => {
      const w = await create({}, [
        task({ statusId: 3, closedAt: 9_000_000, timeRange: { endTime: 5_000_000 } }),
      ])
      expect(Number(w.find('.cell-overdue').text())).toBe(-4_000_000)
    })

    it('overdue diff is undefined for open tasks', async () => {
      const w = await create()
      expect(w.find('.cell-overdue').text()).toBe('undefined')
    })

    it('flags a project milestone task', async () => {
      const w = await create({}, [task({ moduleName: 'project', taskTypeId: 99 })])
      expect(w.find('.cell-milestone').text()).toBe('true')
    })

    it.each([
      ['closed and reopen forbidden', task({ statusId: 3 }), false, true],
      ['closed and reopen allowed', task({ statusId: 3 }), true, false],
      ['milestone', task({ moduleName: 'project', taskTypeId: 99 }), true, true],
    ])('reopen lock: %s', async (_n, item, allowReopen, expected) => {
      ctl.allowReopen.value = allowReopen
      const w = await create({}, [item])
      expect(w.find('.cell-noreopen').text()).toBe(String(expected))
    })
  })
})

describe('MyTasksPage row actions', () => {
  const actionsCell = (w) => w.find('.table-row td')

  it('shows --- when the row is disabled, not closed, and the user cannot view', async () => {
    ctl.perms.view = false
    ctl.perms.update = false
    const w = await create()
    expect(actionsCell(w).text()).toBe('---')
  })

  it('offers edit (with the module query), view and delete for an editable task', async () => {
    const w = await create({}, [task({ id: 5, moduleName: 'request' })])
    expect(spies.getModuleRoute).toHaveBeenCalledWith('my-tasks', 'edit', {
      params: { id: 5 },
      query: { moduleName: 'request' },
    })
    expect(w.find('.stub-FlotoTaskDrawer').exists()).toBe(true)
    expect(w.find('.stub-FlotoDeleteBtn').exists()).toBe(true)
  })

  it('omits the module query when the task has no moduleName', async () => {
    await create({}, [task({ id: 5, moduleName: undefined })])
    expect(spies.getModuleRoute).toHaveBeenCalledWith('my-tasks', 'edit', { params: { id: 5 } })
  })

  it('hides edit for closed and archived tasks, and delete for archived ones', async () => {
    const closed = await create({}, [task({ statusId: 3 })])
    expect(closed.find('.table-row .stub-FlotoLink').exists()).toBe(false)
    const archived = await create({}, [task({ archived: true })])
    expect(archived.find('.table-row .stub-FlotoLink').exists()).toBe(false)
    expect(archived.find('.stub-FlotoDeleteBtn').exists()).toBe(false)
  })

  it.each([
    ['delete preference off', () => (ctl.allowDelete.value = false)],
    ['no archive permission', () => (ctl.perms.archive = false)],
  ])('hides the delete button: %s', async (_n, setup) => {
    setup()
    const w = await create()
    expect(w.find('.stub-FlotoDeleteBtn').exists()).toBe(false)
  })

  it('hides the view drawer without view permission', async () => {
    ctl.perms.view = false
    const w = await create()
    expect(w.find('.stub-FlotoTaskDrawer').exists()).toBe(false)
  })

  it('confirming delete and drawer events go through the crud container', async () => {
    const item = task()
    const w = await create({}, [item])
    w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(crud.spies.remove).toHaveBeenCalledWith(item)
    const drawer = w.findComponent({ name: 'FlotoTaskDrawer' })
    drawer.vm.$emit('remove')
    drawer.vm.$emit('update', { id: 1, statusId: 3 })
    expect(crud.spies.remove).toHaveBeenCalledTimes(2)
    expect(crud.spies.update).toHaveBeenCalledWith({ id: 1, statusId: 3 })
  })

  it('opens the drawer from the eye button', async () => {
    const w = await create()
    expect(w.find('[aria-label="view"]').exists()).toBe(true)
  })

  it('project tasks with dependencies show the dependency drawer and lock delete', async () => {
    const w = await create({}, [
      task({ moduleName: 'project', parentId: 4, predecessors: [1], successors: [] }),
    ])
    expect(w.find('.stub-DependencyViewDrawer').exists()).toBe(true)
    expect(w.findComponent({ name: 'FlotoDeleteBtn' }).attributes('disabled')).toBeDefined()
  })

  it('project tasks without dependencies hide the dependency drawer', async () => {
    const w = await create({}, [task({ moduleName: 'project' })])
    expect(w.find('.stub-DependencyViewDrawer').exists()).toBe(false)
  })

  it('clicking the actions cell toggles select-all on the list', async () => {
    const w = await create()
    await actionsCell(w).trigger('click')
    expect(crud.spies.toggleSelectAll).toHaveBeenCalled()
  })
})

describe('MyTasksPage header', () => {
  it('shows the create link only when allowed and not in a dashboard widget', async () => {
    expect((await create()).find('#create-task-btn').exists()).toBe(true)
    ctl.perms.create = false
    expect((await create()).find('#create-task-btn').exists()).toBe(false)
    ctl.perms.create = true
    expect((await create({ dashboardModuleName: 'asset' })).find('#create-task-btn').exists()).toBe(
      false
    )
  })

  it('shows the search selector, or the fixed title when searchTitle is given', async () => {
    const normal = await create()
    expect(normal.find('.stub-FlotoSearchSelector').exists()).toBe(true)
    const titled = await create({ searchTitle: 'Due today' })
    expect(titled.find('.stub-FlotoSearchSelector').exists()).toBe(false)
    expect(titled.text()).toContain('Due today')
  })

  it('refresh button refreshes the list', async () => {
    const w = await create()
    await w.find('#refresh-btn').trigger('click')
    expect(crud.spies.refreshList).toHaveBeenCalled()
  })

  it('hides the search bar for dashboard widgets and the kanban button when disallowed', async () => {
    const w = await create({ dashboardModuleName: 'asset', allowKanbanView: false })
    expect(w.find('.stub-FlotoSearchBar').exists()).toBe(false)
    expect(w.find('[name="columns"]').exists()).toBe(false)
  })

  it('switches to the kanban view and back through viewChange', async () => {
    const w = await create()
    await w.find('[name="columns"]').element.closest('button, .stub-MButton').click()
    expect(w.findComponent({ name: 'MyTaskKanbanView' }).exists()).toBe(true)
    expect(w.find('.stub-FlotoCrudContainer').exists()).toBe(false)
    w.findComponent({ name: 'MyTaskKanbanView' }).vm.$emit('viewChange', 'list')
    await nextTick()
    expect(w.find('.stub-FlotoCrudContainer').exists()).toBe(true)
  })

  it('an archive search emits viewChange list and refreshes without re-selecting the search', async () => {
    const w = await create()
    w.findComponent({ name: 'FlotoSearchSelector' }).vm.$emit('change', { systemName: 'archived' })
    expect(w.emitted('viewChange')[0]).toEqual(['list'])
    expect(spies.selectPageSearch).not.toHaveBeenCalled()
    expect(crud.spies.refreshList).toHaveBeenCalled()
  })

  it('export/download controls appear only when the list has items', async () => {
    expect((await create({}, [])).find('.stub-ExportDrawer').exists()).toBe(false)
    const w = await create()
    expect(w.find('.stub-ExportDrawer').exists()).toBe(true)
    expect(w.find('.stub-ExportButton').exists()).toBe(true)
  })

  it('hides the search bar contents for spam searches but keeps layout', async () => {
    ctl.selected.value = { systemName: 'spam_tasks' }
    const w = await create()
    expect(w.find('.invisible').exists()).toBe(true)
  })

  it('shows the auto refresh timer when the provider reports a count', async () => {
    const w = await create()
    expect(w.find('.stub-CallTimer').exists()).toBe(false)
    w.findComponent({ name: 'AutoRefreshProvider' }).vm.$emit('timer-count-change', 30)
    await nextTick()
    expect(w.find('.stub-CallTimer').exists()).toBe(true)
  })

  it('shows the bulk update error banner and clears it on page change', async () => {
    const w = await create()
    w.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', [{ id: 1 }])
    await nextTick()
    expect(w.find('.stub-MAlert').exists()).toBe(true)
    expect(w.text()).toContain('bulk_update_error')
    w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('pageChange')
    await nextTick()
    expect(w.find('.stub-MAlert').exists()).toBe(false)
  })

  it('the close icon of the error banner dismisses it', async () => {
    const w = await create()
    w.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', [{ id: 1 }])
    await nextTick()
    await w.find('[name="times"]').trigger('click')
    expect(w.find('.stub-MAlert').exists()).toBe(false)
  })

  it('column selector change saves preferences then refreshes', async () => {
    const w = await create()
    w.findComponent({ name: 'ColumnSelector' }).vm.$emit('change', [{ key: 'name' }, { key: 'x' }])
    await flushPromises()
    expect(spies.updatePref).toHaveBeenCalledWith({ moduleName: 'task', columns: ['name', 'x'] })
    expect(crud.spies.refreshList).toHaveBeenCalled()
  })

  it('archive selection switches bulk mode and hides the actions column', async () => {
    ctl.selected.value = { qualifications: [{ paramName: 'removed' }] }
    const w = await create()
    expect(w.findComponent({ name: 'BulkActions' }).vm.$attrs.mode).toBe('archive')
    expect(w.findComponent({ name: 'ListTable' }).vm.$attrs['has-actions']).toBe(false)
  })
})

describe('MyTasksPage requester-license search params', () => {
  it.each([
    [false, [], []],
    [true, ['technicianId', 'groupId', 'createdById'], ['technicianId', 'groupId', 'createdById']],
  ])('hasProjectRequesterLicense=%s', async (license, excluded, added) => {
    ctl.license.value = license
    const w = await create()
    const bar = w.findComponent({ name: 'FlotoSearchBar' })
    expect(bar.vm.$attrs['exclude-search-params']).toEqual(excluded)
    expect((bar.vm.$attrs['addition-search-params'] || []).map((p) => p.paramName)).toEqual(added)
  })

  it('adds assignee, user group and created-by fields restricted to the task module', async () => {
    ctl.license.value = true
    const w = await create()
    const params = w.findComponent({ name: 'FlotoSearchBar' }).vm.$attrs['addition-search-params']
    expect(params.map((p) => [p.paramName, p.inputType])).toEqual([
      ['technicianId', 'requester'],
      ['groupId', 'dropdown'],
      ['createdById', 'requester'],
    ])
    expect(params.every((p) => p.allowedModules.includes('task') && p.exclusive)).toBe(true)
    expect(params[0].options).toEqual([{ key: 'me' }])
  })
})

describe('MyTasksPage history-state qualification', () => {
  it('selects the matching saved search once it loads, then stops watching', async () => {
    window.history.replaceState({ qualification: 'MyOpen' }, '')
    await create()
    expect(spies.selectPageSearch).not.toHaveBeenCalled()
    ctl.searches.value = [{ systemName: 'other' }, { systemName: 'myopen' }]
    await flushPromises()
    expect(spies.selectPageSearch).toHaveBeenCalledTimes(1)
    expect(spies.selectPageSearch).toHaveBeenCalledWith('task', { systemName: 'myopen' })
    ctl.searches.value = [{ systemName: 'myopen' }, { systemName: 'again' }]
    await flushPromises()
    expect(spies.selectPageSearch).toHaveBeenCalledTimes(1)
  })

  it('ignores searches that do not match', async () => {
    window.history.replaceState({ qualification: 'nothing' }, '')
    await create()
    ctl.searches.value = [{ systemName: 'other' }]
    await flushPromises()
    expect(spies.selectPageSearch).not.toHaveBeenCalled()
  })

  it('selects the route-param qualification after the form and status load', async () => {
    ctl.searches.value = [{ systemName: 'Overdue' }]
    ctl.routeParams = { qualification: 'overdue' }
    await create()
    expect(spies.selectPageSearch).toHaveBeenCalledWith('task', { systemName: 'Overdue' })
  })

  it('does nothing for an unknown route-param qualification', async () => {
    ctl.searches.value = [{ systemName: 'Overdue' }]
    ctl.routeParams = { qualification: 'missing' }
    await create()
    expect(spies.selectPageSearch).not.toHaveBeenCalled()
  })
})

describe('MyTasksPage form rules on load', () => {
  const withRules = (ctx) => create({}, [task()], { provide: { formRulesContext: ctx } })

  it('locks edit-in-drawer when a load rule qualifies', async () => {
    const w = await withRules({ isFormRuleQualified: () => true, formRules: {} })
    expect(w.findComponent({ name: 'FlotoTaskDrawer' }).vm.$attrs['details-disabled']).toBe(true)
  })

  it('locks it too when a change rule applies to edit', async () => {
    const w = await withRules({
      isFormRuleQualified: () => false,
      formRules: { on_field_change: [{ formRuleExecutionOn: 'on_update' }] },
    })
    expect(w.findComponent({ name: 'FlotoTaskDrawer' }).vm.$attrs['details-disabled']).toBe(true)
  })

  it('ignores change rules that run on other executions', async () => {
    const w = await withRules({
      isFormRuleQualified: () => false,
      formRules: { on_field_change: [{ formRuleExecutionOn: 'on_create' }] },
    })
    expect(w.findComponent({ name: 'FlotoTaskDrawer' }).vm.$attrs['details-disabled']).toBe(false)
  })
})

describe('MyTasksPage export and download', () => {
  const data = {
    exportFormat: 'csv',
    enabled: true,
    columns: ['name', 'statusId'],
    protectedPassword: 'own',
  }

  it('export builds the request with ordered columns and an encrypted password', async () => {
    const w = await create()
    const createFn = w.findComponent({ name: 'ExportDrawer' }).vm.$attrs['create-fn']
    createFn(data)
    const [request, , sorted] = spies.exportData.mock.calls[0]
    expect(request).toMatchObject({
      model: 'task',
      exportFormat: 'csv',
      enabled: true,
      attachmentPassword: 'enc:own',
      columns: [
        { propKey: 'name', orderNumber: 1 },
        { propKey: 'statusId', orderNumber: 2 },
      ],
      qualification: transformSearchCriteriasForServer('task', []),
    })
    expect(sorted).toBeNull()
  })

  it.each([
    ['default password when none typed', { ...data, protectedPassword: '' }, 'enc:pw'],
    ['empty when protection is off', { ...data, enabled: false }, ''],
  ])('export password: %s', async (_n, payload, expected) => {
    const w = await create()
    w.findComponent({ name: 'ExportDrawer' }).vm.$attrs['create-fn'](payload)
    expect(spies.exportData.mock.calls[0][0].attachmentPassword).toBe(expected)
  })

  it('defaultQualifications override the computed qualification for export', async () => {
    const w = await create({ defaultQualifications: { fixed: 1 } })
    w.findComponent({ name: 'ExportDrawer' }).vm.$attrs['create-fn'](data)
    expect(spies.exportData.mock.calls[0][0].qualification).toEqual({ fixed: 1 })
  })

  it('download sends the visible columns and the list sort state', async () => {
    const w = await create()
    w.findComponent({ name: 'ExportButton' }).vm.$attrs['download-fn']({
      exportFormat: 'excel',
      enabled: false,
    })
    expect(spies.download).toHaveBeenCalledWith(
      'task',
      expect.objectContaining({
        model: 'task',
        exportFormat: 'excel',
        enabled: false,
        attachmentPassword: '',
        columns: [
          { propKey: 'name', orderNumber: 1 },
          { propKey: 'statusId', orderNumber: 2 },
        ],
        qualification: transformSearchCriteriasForServer('task', []),
      }),
      null
    )
  })

  it('defaultQualifications override the computed qualification for download', async () => {
    const w = await create({ defaultQualifications: { fixed: 2 } })
    w.findComponent({ name: 'ExportButton' }).vm.$attrs['download-fn']({ exportFormat: 'csv' })
    expect(spies.download.mock.calls[0][1].qualification).toEqual({ fixed: 2 })
  })
})

describe('MyTasksPage auto refresh', () => {
  it('refreshes the crud container and resets the timer on the bus event', async () => {
    const emitter = (await import('@utils/emitter')).default
    const w = await create()
    emitter.emit('app:task:list:refresh')
    await nextTick()
    expect(crud.exposed.refresh).toHaveBeenCalled()
    w.unmount()
    wrappers.pop()
    crud.exposed.refresh.mockClear()
    emitter.emit('app:task:list:refresh')
    expect(crud.exposed.refresh).not.toHaveBeenCalled()
  })
})
