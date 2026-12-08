import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'
import emitter from '@/utils/emitter'

const ctl = vi.hoisted(() => ({}))
const mocks = vi.hoisted(() => ({
  searchMyTasksApi: vi.fn(),
  exportDataApi: vi.fn(),
  createTaskApi: vi.fn(),
  updateTaskApi: vi.fn(),
  deleteTaskApi: vi.fn(),
  updateModulePreference: vi.fn(),
  getAvailableColumnsForTable: vi.fn(),
  perms: { view: vi.fn(), update: vi.fn(), archive: vi.fn(), create: vi.fn() },
}))

vi.mock('@/components/task/api', () => ({
  createTaskApi: mocks.createTaskApi,
  updateTaskApi: mocks.updateTaskApi,
  deleteTaskApi: mocks.deleteTaskApi,
}))
vi.mock('@/modules/my-tasks/my-tasks-api', () => ({ searchMyTasksApi: mocks.searchMyTasksApi }))
vi.mock('@/modules/ticket/ticket-api', () => ({ exportDataApi: mocks.exportDataApi }))
vi.mock('@/utils/password', () => ({ getEncryptedPassword: (p) => `enc(${p})` }))
vi.mock('@/modules/support-portal/helpers/task-table-columns.js', () => ({
  getAvailableColumnsForTable: mocks.getAvailableColumnsForTable,
}))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: (fields) => fields,
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (m, n, o) => ({ name: `${m}.${n}`, ...o }) }),
}))
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canCreateTask: mocks.perms.create,
    canViewTask: mocks.perms.view,
    canUpdateTask: mocks.perms.update,
    canArchiveTask: mocks.perms.archive,
  }),
}))
vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  ctl.licence = ref(false)
  return { useLicenseComputed: () => ({ hasProjectRequesterLicense: ctl.licence }) }
})
vi.mock('@/state/task/helpers', async () => {
  const { ref } = await import('vue')
  ctl.taskTypes = ref([])
  return { useTaskComputed: () => ({ taskTypeOptions: ctl.taskTypes }) }
})
vi.mock('@/state/status/helpers', async () => {
  const { ref } = await import('vue')
  ctl.statuses = ref([])
  return { useStatusComputed: () => ({ taskStatus: ctl.statuses }) }
})
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  ctl.reopen = ref(true)
  ctl.canDelete = ref(true)
  ctl.listingColumns = ref(() => [])
  ctl.userPrefs = ref({})
  ctl.attachmentPassword = ref('pref-pw')
  return {
    usePreferenceComputed: () => ({
      allowUserToReopenClosedTasks: ctl.reopen,
      allowUserToDeleteTasks: ctl.canDelete,
      defaultListingColumnsForSupportPortal: ctl.listingColumns,
      userPreferences: ctl.userPrefs,
      attachmentPassword: ctl.attachmentPassword,
    }),
    usePreferenceMethods: () => ({ updateModulePreference: mocks.updateModulePreference }),
  }
})
vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'support-portal.tasks', path: '/cportal/mytasks', meta: {}, query: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), afterEach: vi.fn() }),
}))
vi.mock('@/state/form/helpers', async () => {
  const { ref } = await import('vue')
  ctl.taskForm = ref({ fields: [] })
  return { useFormComputed: () => ({ taskForm: ctl.taskForm }) }
})
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: { id: 1 } } }),
}))

const comp =
  (name, extra = {}) =>
  async () => {
    const { defineComponent, h } = await import('vue')
    return {
      __esModule: true,
      default: defineComponent({
        name,
        inheritAttrs: false,
        ...extra,
        setup:
          extra.setup ||
          ((_, { slots }) =>
            () =>
              h('div', { class: `stub-${name}` }, slots.default?.())),
      }),
    }
  }

vi.mock('@/components/providers/auto-refresh-provider.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'AutoRefreshProvider',
      emits: ['timer-count-change'],
      setup:
        (_, { slots }) =>
        () =>
          h('div', slots.default?.()),
    }),
  }
})
vi.mock('@/components/call-timer.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'CallTimer',
      props: ['startTime'],
      setup: (p) => () => h('span', { class: 'timer' }, String(p.startTime)),
    }),
  }
})
vi.mock('@/components/crud/column-selector.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'ColumnSelector',
      props: ['value', 'columnOrder', 'availableColumns'],
      emits: ['change'],
      setup: () => () => h('div'),
    }),
  }
})
vi.mock('@/components/export/export-drawer.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'ExportDrawer',
      props: ['moduleName', 'defaultSelectedColumns', 'createFn'],
      setup:
        (_, { slots }) =>
        () =>
          h('div', slots.trigger?.({ open: () => {} })),
    }),
  }
})
vi.mock('@/components/providers/active-technicians-provider.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'ActiveTechniciansProvider',
      setup:
        (_, { slots }) =>
        () =>
          h('div', slots.default?.()),
    }),
  }
})
vi.mock('@/modules/my-tasks/components/list-page-actions-menu.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'ListPageActionMenu',
      props: ['moduleName', 'items'],
      emits: ['refresh'],
      setup: () => () => h('div'),
    }),
  }
})
vi.mock('@/modules/project/components/project-task/dependency-view-drawer.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'DependencyViewDrawer',
      props: ['resourceId', 'task', 'disabled'],
      setup: () => () => h('div', { class: 'dependency' }),
    }),
  }
})
vi.mock('@/modules/users/components/list-table.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'ListTable',
      props: ['items', 'hasActions', 'columns'],
      emits: ['update', 'remove', 'item-click'],
      setup:
        (p, { slots }) =>
        () =>
          h(
            'div',
            { class: 'list-table' },
            (p.items || []).map((item, index) => slots.row?.({ item, index }))
          ),
    }),
  }
})
vi.mock('@/modules/my-tasks/components/list-table-row.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'TableRow',
      props: [
        'item',
        'disabled',
        'canTaskView',
        'isFormRuleQualifiedForEditOnLoad',
        'isProjectMilestoneTask',
        'isDisabledUserToReopenClosedTasks',
        'getOverdueDiffFn',
        'getItemStatus',
        'moduleName',
      ],
      setup:
        (p, { slots }) =>
        () =>
          h(
            'div',
            { class: 'row', 'data-id': p.item.id },
            slots.actions?.({ item: p.item, disabled: p.disabled })
          ),
    }),
  }
})

import TaskList from '../../views/task-list.vue'

const STATUSES = [
  { key: 1, systemName: 'Not Started' },
  { key: 2, systemName: 'In Progress' },
  { key: 3, systemName: 'Closed' },
]
const task = (over = {}) => ({
  id: 10,
  statusId: 2,
  moduleName: 'task',
  archived: false,
  reference: 'REF',
  timeRange: {},
  ...over,
})

describe('SupportPortalTaskList behaviour', () => {
  const wrappers = []
  let formRules

  const mountList = ({ items = [task()], props = {} } = {}) => {
    const crud = crudContainerStub({ items })
    const w = mount(TaskList, {
      props,
      global: {
        provide: { formRulesContext: formRules },
        stubs: {
          FlotoCrudContainer: crud.stub,
          FlotoPageHeader: slotStub('FlotoPageHeader'),
          FlotoScrollDropdown: slotStub('FlotoScrollDropdown', {
            slotProps: { 'menu-item': { item: { text: 'x' }, selectItem: () => {} } },
          }),
          FlotoTaskDrawer: slotStub('FlotoTaskDrawer'),
          FlotoLink: slotStub('FlotoLink'),
          MTooltip: slotStub('MTooltip'),
          FlotoSearchBar: {
            name: 'FlotoSearchBar',
            props: ['additionSearchParams', 'excludeSearchParams', 'moduleName'],
            emits: ['change'],
            template: '<div />',
          },
        },
      },
    })
    wrappers.push(w)
    return { w, crud }
  }

  beforeEach(() => {
    Object.values(mocks).forEach((f) => f.mockReset?.())
    Object.values(mocks.perms).forEach((f) => f.mockReset().mockReturnValue(true))
    mocks.searchMyTasksApi.mockResolvedValue({ items: [] })
    mocks.exportDataApi.mockResolvedValue({ ok: 1 })
    mocks.updateModulePreference.mockResolvedValue({})
    mocks.getAvailableColumnsForTable.mockReturnValue([{ key: 'name' }, { key: 'status' }])
    ctl.licence.value = false
    ctl.taskTypes.value = []
    ctl.statuses.value = STATUSES
    ctl.reopen.value = true
    ctl.canDelete.value = true
    ctl.listingColumns.value = () => ['name', 'status', 'gone']
    ctl.userPrefs.value = {}
    ctl.attachmentPassword.value = 'pref-pw'
    ctl.taskForm.value = { fields: [] }
    formRules = { isFormRuleQualified: vi.fn(() => false), formRules: {} }
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  describe('requester licence', () => {
    it('adds assignee, group and created-by filters and hides them from default exclusions', () => {
      ctl.licence.value = true
      const { w } = mountList()
      const bar = w.findComponent({ name: 'FlotoSearchBar' })
      expect(bar.props('additionSearchParams').map((p) => p.paramName)).toEqual([
        'technicianId',
        'groupId',
        'createdById',
      ])
      expect(bar.props('additionSearchParams').every((p) => p.allowedModules[0] === 'task')).toBe(
        true
      )
      expect(bar.props('excludeSearchParams')).toEqual(['technicianId', 'groupId', 'createdById'])
    })

    it('adds nothing and excludes nothing without the licence', () => {
      const { w } = mountList()
      const bar = w.findComponent({ name: 'FlotoSearchBar' })
      expect(bar.props('additionSearchParams')).toEqual([])
      expect(bar.props('excludeSearchParams')).toEqual([])
    })

    it.each([
      [true, 'technicianGroup'],
      [false, 'userGroup'],
    ])('licence=%s hides the %s column', (licence, hidden) => {
      ctl.licence.value = licence
      mountList()
      expect(mocks.getAvailableColumnsForTable).toHaveBeenLastCalledWith(expect.anything(), [
        hidden,
      ])
    })
  })

  describe('available columns', () => {
    it('keeps only portal-visible fields of supported types, minus reference/subject/duration', () => {
      ctl.taskForm.value = {
        fields: [
          { type: 'text', paramName: 'a', useOnPortal: true },
          { type: 'text', paramName: 'b', useOnPortal: false },
          { type: 'textarea', paramName: 'c', useOnPortal: true },
          { type: 'dropdown', paramName: 'subject', useOnPortal: true },
          { type: 'number', paramName: 'duration', useOnPortal: true },
          { type: 'currency', paramName: 'd', useOnPortal: true },
        ],
      }
      mountList()
      const fields = mocks.getAvailableColumnsForTable.mock.calls.at(-1)[0]
      expect(fields.map((f) => f.paramName)).toEqual(['a', 'd'])
    })

    it('tolerates a form without fields', () => {
      ctl.taskForm.value = {}
      mountList()
      expect(mocks.getAvailableColumnsForTable.mock.calls.at(-1)[0]).toEqual([])
    })

    it('rebuilds when the form changes and orders columns from preferences', async () => {
      const { w } = mountList()
      const selector = w.findComponent({ name: 'ColumnSelector' })
      expect(selector.props('value').map((c) => c.key)).toEqual(['name', 'status'])
      ctl.listingColumns.value = () => ['status']
      ctl.userPrefs.value = { changed: 1 }
      await flushPromises()
      expect(w.findComponent({ name: 'ColumnSelector' }).props('value')).toEqual([
        { key: 'status' },
      ])
      ctl.taskForm.value = { fields: [] }
      await flushPromises()
      expect(mocks.getAvailableColumnsForTable.mock.calls.length).toBeGreaterThan(1)
    })

    it('saving columns stores them for the support portal then refreshes', async () => {
      const { w, crud } = mountList()
      await w
        .findComponent({ name: 'ColumnSelector' })
        .vm.$emit('change', [{ key: 'status' }, { key: 'name' }])
      await flushPromises()
      expect(mocks.updateModulePreference).toHaveBeenCalledWith({
        moduleName: 'task',
        columnsForSupportPortal: ['status', 'name'],
      })
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })
  })

  describe('saved searches and fetching', () => {
    const lastCriteria = () => mocks.searchMyTasksApi.mock.calls.at(-1)[0]

    it.each([
      ['all_open_tasks', 1, ['task.statusId']],
      ['task_reported_by_me', 1, ['task.createdById', 'current_user', 'task.statusId']],
      ['my_tasks', 1, ['task.technicianId', 'current_user', 'task.statusId']],
      ['all_archived_task', 1, ['removed']],
      ['all_tasks', 0, []],
    ])('%s builds %i qualification(s)', async (search, count, fragments) => {
      const { w } = mountList()
      await w.findComponent({ name: 'FlotoScrollDropdown' }).vm.$emit('update:modelValue', search)
      await w.vm.fetchTasks(25, 50, { key: 'name' })
      expect(mocks.searchMyTasksApi.mock.calls.at(-1).slice(1)).toEqual([
        25,
        50,
        { key: 'name' },
        { isWidgetCall: false },
      ])
      expect(lastCriteria().quals).toHaveLength(count)
      fragments.forEach((f) => expect(JSON.stringify(lastCriteria())).toContain(f))
    })

    it('excludes "Not Started" and "Closed" status ids from open-task searches', async () => {
      const { w } = mountList()
      await w.vm.fetchTasks(10, 0)
      expect(lastCriteria().quals[0]).toMatchObject({
        leftOperand: { key: 'task.statusId' },
        operator: 'not_in',
        rightOperand: { value: { value: [1, 3] } },
      })
    })

    it('appends the saved search to the search-bar criteria and passes widget calls through', async () => {
      const { w } = mountList({ props: { isWidgetCall: true } })
      w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', {
        type: 'FlatQualificationRest',
        quals: [{ marker: 'bar' }],
      })
      await flushPromises()
      await w.vm.fetchTasks(10, 0)
      expect(lastCriteria().quals[0]).toEqual({ marker: 'bar' })
      expect(lastCriteria().quals).toHaveLength(2)
      expect(mocks.searchMyTasksApi.mock.calls.at(-1)[4]).toEqual({ isWidgetCall: true })
    })

    it('search-bar change refreshes the list', async () => {
      const { w, crud } = mountList()
      await w
        .findComponent({ name: 'FlotoSearchBar' })
        .vm.$emit('change', { type: 'FlatQualificationRest', quals: [] })
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })

    it('hides the search bar on dashboards', () => {
      const { w } = mountList({ props: { dashboardModuleName: 'dash' } })
      expect(w.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
    })

    it('picking a saved search refreshes the list', async () => {
      const { w, crud } = mountList()
      await w
        .findComponent({ name: 'FlotoScrollDropdown' })
        .vm.$emit('update:modelValue', 'my_tasks')
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })

    it('SPACE on the selector trigger opens it, other keys do not', () => {
      const { w } = mountList()
      const trigger = w.find('.search-selector-trigger')
      const click = vi.spyOn(trigger.element, 'click')
      trigger.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      expect(click).not.toHaveBeenCalled()
      trigger.element.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))
      expect(click).toHaveBeenCalledTimes(1)
    })
  })

  describe('export', () => {
    // The default "all open tasks" search is appended to the exported criteria.
    const openTasksQual = {
      type: 'RelationalQualificationRest',
      leftOperand: { type: 'PropertyOperandRest', key: 'task.statusId' },
      operator: 'not_in',
      rightOperand: {
        type: 'ValueOperandRest',
        value: { type: 'ListLongValueRest', value: [1, 3] },
      },
    }

    const submit = (w, data) => w.findComponent({ name: 'ExportDrawer' }).props('createFn')(data)
    const data = { exportFormat: 'csv', enabled: false, columns: ['name', 'status'] }

    it('offers export only when the list has rows', () => {
      expect(mountList({ items: [] }).w.findComponent({ name: 'ExportDrawer' }).exists()).toBe(
        false
      )
      const { w } = mountList()
      expect(w.findComponent({ name: 'ExportDrawer' }).props()).toMatchObject({
        moduleName: 'task',
        defaultSelectedColumns: ['name', 'status'],
      })
    })

    it('posts the format, ordered columns and current search criteria', async () => {
      const { w } = mountList()
      const result = await submit(w, data)
      expect(result).toEqual({ ok: 1 })
      expect(mocks.exportDataApi).toHaveBeenCalledWith({
        model: 'task',
        exportFormat: 'csv',
        enabled: false,
        attachmentPassword: '',
        columns: [
          { propKey: 'name', orderNumber: 1 },
          { propKey: 'status', orderNumber: 2 },
        ],
        qualification: { type: 'FlatQualificationRest', quals: [openTasksQual] },
      })
    })

    it.each([
      [
        'uses the custom password when protected',
        { enabled: true, protectedPassword: 'own' },
        'enc(own)',
      ],
      ['falls back to the stored password', { enabled: true }, 'enc(pref-pw)'],
      ['sends none when protection is off', { enabled: false, protectedPassword: 'own' }, ''],
    ])('%s', async (_, extra, expected) => {
      const { w } = mountList()
      await submit(w, { ...data, ...extra })
      expect(mocks.exportDataApi.mock.calls[0][0].attachmentPassword).toBe(expected)
    })

    it('prefers the dashboard default qualification over the live search', async () => {
      const defaultQualifications = { type: 'FlatQualificationRest', quals: [{ d: 1 }] }
      const { w } = mountList({ props: { defaultQualifications } })
      await submit(w, data)
      expect(mocks.exportDataApi.mock.calls[0][0].qualification).toEqual(defaultQualifications)
    })

    it('exports the criteria chosen in the search bar', async () => {
      const { w } = mountList()
      const criteria = { type: 'FlatQualificationRest', quals: [{ m: 1 }] }
      w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', criteria)
      await flushPromises()
      await submit(w, data)
      expect(mocks.exportDataApi.mock.calls[0][0].qualification).toEqual({
        ...criteria,
        quals: [...criteria.quals, openTasksQual],
      })
    })
  })

  describe('row actions', () => {
    const rowOf = (w) => w.findComponent({ name: 'TableRow' })

    it('shows edit, view and delete for an editable open task', () => {
      const { w } = mountList()
      expect(w.findComponent({ name: 'FlotoLink' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'FlotoTaskDrawer' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'DependencyViewDrawer' }).exists()).toBe(false)
      expect(rowOf(w).props('disabled')).toBe(false)
      expect(rowOf(w).props('canTaskView')).toBe(true)
    })

    it('shows a dash when disabled, not closed and the user cannot view', () => {
      mocks.perms.view.mockReturnValue(false)
      mocks.perms.update.mockReturnValue(false)
      const { w } = mountList()
      expect(w.find('td').text()).toBe('---')
      expect(w.findComponent({ name: 'FlotoTaskDrawer' }).exists()).toBe(false)
    })

    it('closed task: row disabled, no edit link, view still offered', () => {
      const { w } = mountList({ items: [task({ statusId: 3 })] })
      expect(rowOf(w).props('disabled')).toBe(true)
      expect(rowOf(w).props('canTaskView')).toBe(false)
      expect(w.findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
      expect(w.findComponent({ name: 'FlotoTaskDrawer' }).exists()).toBe(true)
    })

    it('automation ("Not Started") task is disabled unless it belongs to a project', () => {
      expect(rowOf(mountList({ items: [task({ statusId: 1 })] }).w).props('disabled')).toBe(true)
      expect(
        rowOf(mountList({ items: [task({ statusId: 1, moduleName: 'project' })] }).w).props(
          'disabled'
        )
      ).toBe(false)
    })

    it('archived list disables rows, hides edit/delete and the actions column', () => {
      const { w } = mountList({ items: [task({ archived: true })] })
      expect(w.findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
      expect(w.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
      expect(rowOf(w).props('canTaskView')).toBe(false)
    })

    it('selecting the archived search flags the table and disables rows', async () => {
      const { w } = mountList()
      await w
        .findComponent({ name: 'FlotoScrollDropdown' })
        .vm.$emit('update:modelValue', 'all_archived_task')
      expect(w.findComponent({ name: 'ListTable' }).props('hasActions')).toBe(false)
      expect(rowOf(w).props('disabled')).toBe(true)
    })

    it('users without update rights get a disabled row and no edit link', () => {
      mocks.perms.update.mockReturnValue(false)
      const { w } = mountList()
      expect(rowOf(w).props('disabled')).toBe(true)
      expect(w.findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
    })

    it.each([
      ['deletion not allowed', () => (ctl.canDelete.value = false)],
      ['no archive permission', () => mocks.perms.archive.mockReturnValue(false)],
    ])('hides delete: %s', (_, setup) => {
      setup()
      expect(mountList().w.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
    })

    it('delete is disabled for project tasks; confirm removes the task', async () => {
      const item = task({ moduleName: 'project' })
      const { w, crud } = mountList({ items: [item] })
      expect(w.findComponent({ name: 'FlotoDeleteBtn' }).attributes('disabled')).toBeDefined()
      await w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      expect(crud.spies.remove).toHaveBeenCalledWith(item)
    })

    it('the task drawer removes and updates through the list', async () => {
      const item = task()
      const { w, crud } = mountList({ items: [item] })
      const drawer = w.findComponent({ name: 'FlotoTaskDrawer' })
      await drawer.vm.$emit('remove')
      await drawer.vm.$emit('update', { id: 10, name: 'x' })
      expect(crud.spies.remove).toHaveBeenCalledWith(item)
      expect(crud.spies.update).toHaveBeenCalledWith({ id: 10, name: 'x' })
    })

    it('clicking the actions cell toggles the selection', async () => {
      const { w, crud } = mountList()
      await w.find('td').trigger('click')
      expect(crud.spies.toggleSelectAll).toHaveBeenCalled()
    })

    it.each([
      ['predecessors', { predecessors: [1] }, true],
      ['successors', { successors: [2] }, true],
      ['none', {}, false],
    ])('project task with %s shows the dependency drawer: %s', (_, deps, shown) => {
      const { w } = mountList({ items: [task({ moduleName: 'project', parentId: 5, ...deps })] })
      const drawer = w.findComponent({ name: 'DependencyViewDrawer' })
      expect(drawer.exists()).toBe(shown)
      if (shown) expect(drawer.props('resourceId')).toBe(5)
    })

    it('hides the dependency drawer when the user cannot view the task', () => {
      mocks.perms.view.mockReturnValue(false)
      const { w } = mountList({ items: [task({ moduleName: 'project', predecessors: [1] })] })
      expect(w.findComponent({ name: 'DependencyViewDrawer' }).exists()).toBe(false)
    })
  })

  describe('form rules on load', () => {
    it('qualified on-load rule flags every row as read-only', async () => {
      formRules.isFormRuleQualified.mockReturnValue(true)
      const { w } = mountList()
      await flushPromises()
      expect(formRules.isFormRuleQualified).toHaveBeenCalledWith({
        executionTypes: ['on_create_and_update', 'on_update'],
        userTypes: ['all_users', 'all_technicians', 'all_logged_in_users'],
        eventType: 'on_form_load',
      })
      expect(w.findComponent({ name: 'TableRow' }).props('isFormRuleQualifiedForEditOnLoad')).toBe(
        true
      )
      expect(w.findComponent({ name: 'FlotoDeleteBtn' }).attributes('disabled')).toBeDefined()
    })

    it.each([
      ['on_update', true],
      ['on_create_and_update', true],
      ['on_create', false],
    ])('field-change rule executing %s -> %s', async (execution, flagged) => {
      formRules.formRules = { on_field_change: [{ formRuleExecutionOn: execution }] }
      const { w } = mountList()
      await flushPromises()
      expect(w.findComponent({ name: 'TableRow' }).props('isFormRuleQualifiedForEditOnLoad')).toBe(
        flagged
      )
    })

    it('no rules leaves editing enabled', () => {
      const { w } = mountList()
      expect(w.findComponent({ name: 'TableRow' }).props('isFormRuleQualifiedForEditOnLoad')).toBe(
        false
      )
    })

    it('reopen guard is passed to the row', async () => {
      formRules.isFormRuleQualified.mockReturnValue(true)
      const { w } = mountList()
      await flushPromises()
      expect(
        w.findComponent({ name: 'TableRow' }).props('isDisabledUserToReopenClosedTasks')({
          statusId: 2,
        })
      ).toBe(true)
    })
  })

  describe('row helpers passed to TableRow', () => {
    const props = (w) => w.findComponent({ name: 'TableRow' }).props()

    it('getItemStatus resolves the system name', () => {
      const p = props(mountList().w)
      expect(p.getItemStatus({ statusId: 3 })).toBe('Closed')
      expect(p.getItemStatus({ statusId: 99 })).toBeUndefined()
    })

    it('overdue diff: 0 when closed before the end, negative ms when closed late', () => {
      const fn = props(mountList().w).getOverdueDiffFn
      const end = 1_700_000_000_000
      expect(fn({ statusId: 3, closedAt: end - 5000, timeRange: { endTime: end } })).toBe(0)
      expect(fn({ statusId: 3, closedAt: end + 60000, timeRange: { endTime: end } })).toBe(-60000)
    })

    it.each([
      ['not closed', { statusId: 2, closedAt: 5, timeRange: { endTime: 9 } }],
      ['no closedAt', { statusId: 3, timeRange: { endTime: 9 } }],
      ['no end time', { statusId: 3, closedAt: 5, timeRange: {} }],
    ])('overdue diff is undefined: %s', (_, item) => {
      expect(props(mountList().w).getOverdueDiffFn(item)).toBeUndefined()
    })

    it('milestone detection needs a project task of the Milestone type', () => {
      ctl.taskTypes.value = [{ id: 8, systemName: 'Milestone' }]
      const fn = props(mountList().w).isProjectMilestoneTask
      expect(fn({ moduleName: 'project', taskTypeId: 8 })).toBe(true)
      expect(fn({ moduleName: 'project', taskTypeId: 9 })).toBe(false)
      expect(fn({ moduleName: 'task', taskTypeId: 8 })).toBe(false)
    })

    it('without a Milestone type no project task counts as one', () => {
      const fn = props(mountList().w).isProjectMilestoneTask
      expect(fn({ moduleName: 'project', taskTypeId: 8 })).toBe(false)
    })

    it.each([
      ['closed and reopening not allowed', false, { statusId: 3 }, true],
      ['closed but reopening allowed', true, { statusId: 3 }, false],
      ['open task', false, { statusId: 2 }, false],
    ])('reopen guard: %s', (_, allow, item, expected) => {
      ctl.reopen.value = allow
      expect(props(mountList().w).isDisabledUserToReopenClosedTasks(item)).toBe(expected)
    })

    it('reopen guard also covers milestones', () => {
      ctl.taskTypes.value = [{ id: 8, systemName: 'Milestone' }]
      const fn = props(mountList().w).isDisabledUserToReopenClosedTasks
      expect(fn({ statusId: 2, moduleName: 'project', taskTypeId: 8 })).toBe(true)
    })

    it('getProjectTaskType classifies summary, milestone and plain tasks', () => {
      ctl.taskTypes.value = [{ id: 8, systemName: 'Milestone' }]
      const { w } = mountList()
      expect(w.vm.getProjectTaskType({ type: 'summary_task' })).toBe('summary_task')
      expect(w.vm.getProjectTaskType({ moduleName: 'project', taskTypeId: 8 })).toBe('milestone')
      expect(w.vm.getProjectTaskType({ moduleName: 'task' })).toBe('task')
    })
  })

  describe('refresh and header', () => {
    it('timer count from the auto-refresh provider shows a countdown', async () => {
      const { w } = mountList()
      expect(w.find('.timer').exists()).toBe(false)
      await w.findComponent({ name: 'AutoRefreshProvider' }).vm.$emit('timer-count-change', 30)
      expect(w.find('.timer').text()).toBe('30')
    })

    it('the auto-refresh event refreshes the list and restarts the timer; stops on unmount', async () => {
      const { w, crud } = mountList()
      await w.findComponent({ name: 'AutoRefreshProvider' }).vm.$emit('timer-count-change', 30)
      const before = w.vm.resetTimerCount
      emitter.emit('app:task:list:refresh')
      await flushPromises()
      expect(crud.exposed.refresh).toHaveBeenCalledTimes(1)
      expect(w.vm.resetTimerCount).toBe(before + 1)
      w.unmount()
      emitter.emit('app:task:list:refresh')
      expect(crud.exposed.refresh).toHaveBeenCalledTimes(1)
    })

    it('manual refresh button refreshes the list', async () => {
      const { w, crud } = mountList()
      await w.find('#refresh-btn').trigger('click')
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })

    it('the action menu refreshes the list', async () => {
      const { w, crud } = mountList()
      await w.findComponent({ name: 'ListPageActionMenu' }).vm.$emit('refresh')
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })

    it('create and update and delete go to the task API with no scope args', async () => {
      const { w } = mountList()
      await w.vm.createTask({ a: 1 })
      await w.vm.updateTask({ b: 2 })
      await w.vm.deleteTask({ c: 3 })
      expect(mocks.createTaskApi).toHaveBeenCalledWith(undefined, undefined, { a: 1 })
      expect(mocks.updateTaskApi).toHaveBeenCalledWith(undefined, undefined, { b: 2 })
      expect(mocks.deleteTaskApi).toHaveBeenCalledWith(undefined, undefined, { c: 3 })
    })

    it('canShowCreateTaskLink follows dashboard mode and permission', () => {
      expect(mountList().w.vm.canShowCreateTaskLink).toBe(true)
      mocks.perms.create.mockReturnValue(false)
      expect(mountList().w.vm.canShowCreateTaskLink).toBe(false)
      mocks.perms.create.mockReturnValue(true)
      expect(mountList({ props: { dashboardModuleName: 'd' } }).w.vm.canShowCreateTaskLink).toBe(
        false
      )
    })
  })
})
