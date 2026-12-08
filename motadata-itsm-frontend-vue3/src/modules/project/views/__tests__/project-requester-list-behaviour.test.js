import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { computed, defineComponent, h, nextTick, ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'
import { getEncryptedPassword } from '@utils/password'

const ctl = vi.hoisted(() => ({
  license: null,
  msp: null,
  prefs: null,
  columnKeys: null,
  forms: null,
  user: null,
  fns: {},
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'project.list', path: '/project', meta: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), afterEach: vi.fn() }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => `~${k}` }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ projectForm: ref({}) }),
  useFormMethods: () => ({}),
}))
vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    get forms() {
      return ctl.forms.value
    },
    getFormByModule: () => ({ fields: ctl.fns.formFields() }),
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    defaultListingColumnsForSupportPortal: computed(() => () => ctl.columnKeys.value),
    defaultLayout: ref('list'),
    userPreferences: ctl.prefs,
    attachmentPassword: ref('pref-secret'),
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: (...a) => ctl.fns.updatePref(...a),
  }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense: ctl.license }),
}))
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: ctl.msp }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({ useCustomRulesComputed: () => ({}) }))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: ctl.user, isPortalLogin: ref(true) }),
}))
vi.mock('@modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: (...a) => ctl.fns.access(...a),
}))
vi.mock('../../helpers/support-portal-project-table-column', () => ({
  getAvailableColumnsForTable: (...a) => ctl.fns.available(...a),
}))
vi.mock('../../project-api', () => ({
  searchProjectsApi: (...a) => ctl.fns.search(...a),
  createApi: (...a) => ctl.fns.create(...a),
  updateApi: (...a) => ctl.fns.update(...a),
  exportDataApi: (...a) => ctl.fns.export(...a),
}))

const { Slotted, NoteStub, DialogStub, ColumnSelectorStub, ListTableStub } = await vi.hoisted(
  async () => {
    const { defineComponent, h } = await import('vue')
    const make = (name, props) =>
      defineComponent({
        name,
        props,
        setup:
          (p, { slots }) =>
          () =>
            h('div', { class: `s-${name}` }, [
              slots.default?.(),
              slots.trigger?.({ open: () => {} }),
              slots.row?.({ item: { id: 1 } }),
            ]),
      })
    return {
      Slotted: make,
      ColumnSelectorStub: make('ColumnSelector', ['value', 'availableColumns']),
      ListTableStub: make('ListTable', ['columns']),
      NoteStub: defineComponent({
        name: 'NoteRules',
        props: ['createFn'],
        setup: (_, { expose }) => {
          expose({ openForm: () => ctl.fns.openForm(), closeForm: () => ctl.fns.closeForm() })
          return () => h('div')
        },
      }),
      DialogStub: defineComponent({
        name: 'DialogRulesConfirmModal',
        emits: ['confirm'],
        setup: (_, { expose }) => {
          expose({
            checkIsDialogRulesQualifide: (d) => ctl.fns.qualified(d),
            showIfQualified(...args) {
              const qualified = this.checkIsDialogRulesQualifide(...args)
              if (qualified) this.handleShow?.()
              return qualified
            },
            handleShow: () => ctl.fns.show(),
            handleHide: () => ctl.fns.hide(),
          })
          return () => h('div')
        },
      }),
    }
  }
)
vi.mock('@components/crud/column-selector.vue', () => ({
  __esModule: true,
  default: ColumnSelectorStub,
}))
vi.mock('@components/table/list-table.vue', () => ({ __esModule: true, default: ListTableStub }))
vi.mock('@components/note-rules/note-rules.vue', () => ({ __esModule: true, default: NoteStub }))
vi.mock('@components/dialog-rules/dialog-rules.vue', () => ({
  __esModule: true,
  default: DialogStub,
}))
vi.mock('@components/export/export-drawer.vue', () => ({
  __esModule: true,
  default: Slotted('ExportDrawer', ['createFn']),
}))
vi.mock('../../components/bulk-actions.vue', () => ({
  __esModule: true,
  default: Slotted('BulkActions', ['mode']),
}))
vi.mock('../../components/bulk-update-error-drawer.vue', () => ({
  __esModule: true,
  default: Slotted('BulkUpdateErrorDrawer', ['errors']),
}))
vi.mock('../../components/list-table-row.vue', () => ({
  __esModule: true,
  default: Slotted('TableRow', ['moduleName']),
}))

import RequesterList from '../project-requester-list.vue'

const SearchBarStub = defineComponent({
  name: 'FlotoSearchBar',
  props: ['additionSearchParams', 'excludeSearchParams'],
  emits: ['change'],
  setup: () => () => h('div', { class: 'search-bar' }),
})
const wrappers = []
const errors = []
let crud
const fn = (name) => (ctl.fns[name] = vi.fn())

function mountList(props = {}, items = [{ id: 1 }]) {
  crud = crudContainerStub({ items })
  const wrapper = mount(RequesterList, {
    props,
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        FlotoCrudContainer: crud.stub,
        FlotoPageHeader: slotStub('FlotoPageHeader'),
        MTooltip: slotStub('MTooltip'),
        MAlert: slotStub('MAlert'),
        FlotoScrollDropdown: slotStub('FlotoScrollDropdown', {
          slotProps: { 'menu-item': { item: { text: 'my_open_project' }, selectItem: vi.fn() } },
        }),
        FlotoSearchBar: SearchBarStub,
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}
const attr = (w, name) => {
  const a = w.findComponent({ name: 'FlotoCrudContainer' }).vm.$attrs
  return a[name] ?? a[name.replace(/-(\w)/g, (_, c) => c.toUpperCase())]
}
const lastCriteria = () => ctl.fns.search.mock.calls.at(-1)[0]

describe('ProjectRequesterList behaviour', () => {
  beforeEach(() => {
    errors.length = 0
    ctl.license = ref(false)
    ctl.msp = ref(false)
    ctl.prefs = ref({})
    ctl.columnKeys = ref(['name', 'status'])
    ctl.forms = ref({})
    ctl.user = ref({ id: 5 })
    ;[
      'updatePref',
      'update',
      'create',
      'export',
      'search',
      'openForm',
      'closeForm',
      'show',
      'hide',
      'qualified',
    ].forEach(fn)
    ctl.fns.formFields = () => []
    ctl.fns.access = vi.fn((f) => f)
    ctl.fns.available = vi.fn(() => [
      { key: 'name', sortable: true, name: 'Name' },
      { key: 'status', name: 'Status' },
      { key: 'companyId', sortable: true, name: 'Company' },
    ])
    ctl.fns.updatePref.mockResolvedValue({})
    ctl.fns.update.mockResolvedValue({ id: 9 })
    ctl.fns.search.mockResolvedValue({ items: [] })
    ctl.fns.export.mockResolvedValue({})
    ctl.fns.create.mockResolvedValue({ id: 3 })
    ctl.fns.qualified.mockReturnValue(false)
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    expect(errors).toEqual([])
  })

  describe('search selector', () => {
    it('labels the trigger with the selected search and switches on selection', async () => {
      const wrapper = mountList()
      expect(wrapper.find('.search-selector-trigger').text()).toContain('~all_open_project')
      wrapper
        .findComponent({ name: 'FlotoScrollDropdown' })
        .vm.$emit('update:modelValue', 'all_project')
      await nextTick()
      expect(wrapper.find('.search-selector-trigger').text()).toContain('~all_project')
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })

    it('renders each menu item as a labelled link', () => {
      const link = mountList().find('a.item-link')
      expect(link.attributes('aria-label')).toBe('~my_open_project')
      expect(link.text()).toBe('~my_open_project')
    })

    it.each([
      ['Enter', false],
      [' ', true],
    ])('keydown %j opens the trigger=%s', async (key, opens) => {
      const wrapper = mountList()
      const trigger = wrapper.find('.search-selector-trigger')
      const onClick = vi.fn()
      trigger.element.addEventListener('click', onClick)
      await trigger.trigger('keydown', { key })
      expect(onClick).toHaveBeenCalledTimes(opens ? 1 : 0)
    })
  })

  describe('getProjects', () => {
    const get = (w, ...a) => attr(w, 'fetch-fn')(...a)

    it.each([
      ['all_open_project', 1],
      ['all_completed_project', 1],
      ['all_archived_project', 1],
      ['project_due_in_month', 1],
      ['my_open_project', 1],
      ['all_project', 0],
    ])('%s builds %i extra qualification(s) and passes paging through', async (key, count) => {
      const wrapper = mountList()
      wrapper.findComponent({ name: 'FlotoScrollDropdown' }).vm.$emit('update:modelValue', key)
      await nextTick()
      await get(wrapper, 25, 50)
      expect(lastCriteria()).toMatchObject({ type: 'FlatQualificationRest' })
      expect(lastCriteria().quals).toHaveLength(count)
      expect(ctl.fns.search.mock.calls.at(-1).slice(1)).toEqual([25, 50])
    })

    it('adds the user criteria in front of the preset qualification', async () => {
      const wrapper = mountList()
      const mine = { paramName: 'name', operator: 'contains', value: 'x' }
      wrapper
        .findComponent({ name: 'FlotoSearchBar' })
        .vm.$emit('change', { type: 'FlatQualificationRest', quals: [mine] })
      await nextTick()
      expect(crud.spies.refreshList).toHaveBeenCalled()
      await get(wrapper, 10, 0)
      expect(lastCriteria().quals[0]).toEqual(mine)
      expect(lastCriteria().quals).toHaveLength(2)
    })

    it('my open projects nests status and owner under one AND', async () => {
      const wrapper = mountList()
      wrapper
        .findComponent({ name: 'FlotoScrollDropdown' })
        .vm.$emit('update:modelValue', 'my_open_project')
      await nextTick()
      await get(wrapper, 10, 0)
      expect(JSON.stringify(lastCriteria().quals[0])).toContain('current_user')
    })
  })

  describe('crud wiring', () => {
    it('createFn posts the new project', async () => {
      const wrapper = mountList()
      expect(await attr(wrapper, 'create-fn')({ name: 'n' })).toEqual({ id: 3 })
      expect(ctl.fns.create).toHaveBeenCalledWith({ name: 'n' })
    })

    it('updateFn saves directly with no dialog rule', async () => {
      const wrapper = mountList()
      expect(await attr(wrapper, 'update-fn')({ id: 1 })).toEqual({ id: 9 })
      expect(ctl.fns.update).toHaveBeenCalledWith({ id: 1 })
    })

    it('deleteFn is a no-op that issues no request', () => {
      const wrapper = mountList()
      expect(attr(wrapper, 'delete-fn')({ id: 1 })).toBeUndefined()
    })

    it('sets the document title on mount', () => {
      mountList()
      expect(document.title).toBe('project')
    })
  })

  describe('dialog rules and notes', () => {
    it('holds an update until the dialog is confirmed', async () => {
      ctl.fns.qualified.mockReturnValue(true)
      const wrapper = mountList()
      const pending = attr(wrapper, 'update-fn')({ id: 1, priorityId: 2 })
      expect(ctl.fns.show).toHaveBeenCalled()
      expect(ctl.fns.update).not.toHaveBeenCalled()
      wrapper.findComponent({ name: 'DialogRulesConfirmModal' }).vm.$emit('confirm')
      await expect(pending).resolves.toEqual({ id: 9 })
      expect(ctl.fns.update).toHaveBeenCalledWith({ id: 1, priorityId: 2 })
      expect(ctl.fns.hide).toHaveBeenCalled()
    })

    it('forceUpdate skips the dialog check', async () => {
      ctl.fns.qualified.mockReturnValue(true)
      const wrapper = mountList()
      await attr(wrapper, 'update-fn')({ id: 1 }, true)
      expect(ctl.fns.show).not.toHaveBeenCalled()
    })

    it('a note added for a held update is saved with it and closes the drawer', async () => {
      ctl.fns.qualified.mockReturnValueOnce(true)
      const wrapper = mountList()
      const pending = attr(wrapper, 'update-fn')({ id: 1, priorityId: 2 })
      await wrapper.findComponent({ name: 'NoteRules' }).props('createFn')({ note: 'why' })
      await expect(pending).resolves.toEqual({ id: 9 })
      expect(ctl.fns.update).toHaveBeenCalledWith({ note: 'why', id: 1, priorityId: 2 })
      expect(ctl.fns.closeForm).toHaveBeenCalled()
    })
  })

  describe('columns', () => {
    it('shows the configured columns once available and rebuilds on preference change', async () => {
      const wrapper = mountList()
      expect(wrapper.findComponent({ name: 'ListTable' }).props('columns')).toEqual([
        { key: 'name', sortable: true, name: 'Name' },
        { key: 'status', name: 'Status' },
      ])
      ctl.columnKeys.value = ['status', 'ghost']
      ctl.prefs.value = { changed: true }
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ListTable' }).props('columns')).toEqual([
        { key: 'status', name: 'Status' },
      ])
    })

    it.each([
      [false, false],
      [true, true],
    ])('msp=%s keeps the company column=%s', (msp, kept) => {
      ctl.msp.value = msp
      const keys = mountList()
        .findComponent({ name: 'ColumnSelector' })
        .props('availableColumns')
        .map((c) => c.key)
      expect(keys.includes('companyId')).toBe(kept)
    })

    it('offers the portal-visible, supported fields only, minus vendors', () => {
      const f = (paramName, type, over = {}) => ({ paramName, type, useOnPortal: true, ...over })
      ctl.fns.formFields = () => [
        f('a', 'text'),
        f('b', 'file'),
        f('description', 'text'),
        f('c', 'dropdown', { useOnPortal: false }),
        f('d', 'dropdown', { inputType: 'vendor' }),
        f('e', 'SystemFieldRest'),
      ]
      mountList()
      expect(ctl.fns.access).toHaveBeenCalledWith(
        [
          expect.objectContaining({ paramName: 'a' }),
          expect.objectContaining({ paramName: 'd' }),
          expect.objectContaining({ paramName: 'e' }),
        ],
        { id: 5 }
      )
      expect(ctl.fns.available.mock.calls[0][0].map((x) => x.paramName)).toEqual(['a', 'e'])
    })

    it('re-runs column preparation when the project form changes', async () => {
      mountList()
      ctl.fns.available.mockClear()
      ctl.forms.value = { project: {} }
      await flushPromises()
      expect(ctl.fns.available).toHaveBeenCalledTimes(1)
    })

    it('persists the support-portal column selection then refreshes', async () => {
      const wrapper = mountList()
      wrapper.findComponent({ name: 'ColumnSelector' }).vm.$emit('change', [{ key: 'status' }])
      await flushPromises()
      expect(ctl.fns.updatePref).toHaveBeenCalledWith({
        moduleName: 'project',
        columnsForSupportPortal: ['status'],
      })
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })
  })

  describe('header, bulk actions and errors', () => {
    it('shows export only with items, and refresh reloads', async () => {
      expect(mountList().find('.s-ExportDrawer').exists()).toBe(true)
      const empty = mountList({}, [])
      expect(empty.find('.s-ExportDrawer').exists()).toBe(false)
      await empty.find('[aria-label="refresh"]').trigger('click')
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })

    it.each([
      [true, ['technicianId', 'createdById']],
      [false, []],
    ])('requester licence=%s sets the filters %j', (flag, names) => {
      ctl.license.value = flag
      const bar = mountList().findComponent({ name: 'FlotoSearchBar' })
      expect(bar.props('additionSearchParams').map((p) => p.paramName)).toEqual(names)
      expect(bar.props('excludeSearchParams')).toEqual(names)
    })

    it.each([
      ['all_open_project', [{ paramName: 'spam' }], 'spam'],
      ['all_open_project', [{ paramName: 'removed' }], 'archive'],
      ['all_archived_project', [], 'archive'],
      ['all_open_project', [], undefined],
    ])('search %s with quals %j gives bulk mode %s', async (search, quals, mode) => {
      const wrapper = mountList()
      wrapper.findComponent({ name: 'FlotoScrollDropdown' }).vm.$emit('update:modelValue', search)
      wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { type: 'x', quals })
      await nextTick()
      expect(wrapper.findComponent({ name: 'BulkActions' }).props('mode')).toBe(mode)
    })

    it('shows and clears the bulk error banner', async () => {
      const wrapper = mountList()
      wrapper.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', [{ id: 1 }])
      await nextTick()
      expect(wrapper.findComponent({ name: 'BulkUpdateErrorDrawer' }).props('errors')).toEqual([
        { id: 1 },
      ])
      await wrapper.find('.stub-MIcon[name="times"]').trigger('click')
      expect(wrapper.find('.s-BulkUpdateErrorDrawer').exists()).toBe(false)

      wrapper.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', [{ id: 2 }])
      await nextTick()
      wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('pageChange')
      await nextTick()
      expect(wrapper.find('.s-BulkUpdateErrorDrawer').exists()).toBe(false)
    })
  })

  describe('export', () => {
    it.each([
      [{ enabled: true, protectedPassword: 'own' }, getEncryptedPassword('own')],
      [{ enabled: true }, getEncryptedPassword('pref-secret')],
      [{ enabled: false }, ''],
    ])('export with %j', async (extra, password) => {
      const wrapper = mountList()
      await wrapper.findComponent({ name: 'ExportDrawer' }).props('createFn')({
        exportFormat: 'csv',
        columns: ['name', 'status'],
        ...extra,
      })
      expect(ctl.fns.export).toHaveBeenCalledWith({
        model: 'project',
        exportFormat: 'csv',
        enabled: extra.enabled,
        attachmentPassword: password,
        columns: [
          { propKey: 'name', orderNumber: 1 },
          { propKey: 'status', orderNumber: 2 },
        ],
        qualification: { type: 'FlatQualificationRest', quals: [] },
      })
    })

    it('defaultQualifications win over the search criteria', async () => {
      const quals = { type: 'FlatQualificationRest', quals: [{ a: 1 }] }
      const wrapper = mountList({ defaultQualifications: quals, dashboardModuleName: 'dash' })
      await wrapper.findComponent({ name: 'ExportDrawer' }).props('createFn')({
        exportFormat: 'csv',
        enabled: false,
        columns: [],
      })
      const payload = ctl.fns.export.mock.calls[0][0]
      expect(payload.qualification).toEqual(quals)
      expect(payload.model).toBe('dash')
    })
  })
})
