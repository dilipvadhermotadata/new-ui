import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref, computed, defineComponent, h, nextTick } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'
import { getEncryptedPassword } from '@utils/password'

const ctl = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    license: { hasProjectRequesterLicense: false, mspEnabled: false },
    selectedSearch: { value: null },
    spam: false,
    archived: false,
    noteFields: [],
    columnsPref: ref(['name', 'projectStatus']),
    forms: ref({}),
    push: null,
    openForm: null,
    closeForm: null,
    qualified: null,
    handleShow: null,
    handleHide: null,
  }
})

const mockPush = vi.fn()
const mockOpenForm = vi.fn()
const mockCloseForm = vi.fn()
const mockQualified = vi.fn(() => false)
const mockHandleShow = vi.fn()
const mockHandleHide = vi.fn()
const mockSetPageData = vi.fn()
const mockSetPageListIds = vi.fn()
const mockUpdateModulePreference = vi.fn()
const mockFetchProjectForm = vi.fn()
const mockSearchProjectsApi = vi.fn()
const mockUpdateApi = vi.fn()
const mockDeleteApi = vi.fn()
const mockExportDataApi = vi.fn()
const mockDownloadApi = vi.fn()

vi.mock('vue-router', () => ({ useRouter: () => ({ push: (...a) => mockPush(...a) }) }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({
    projectSearchCriterias: () => [],
    projectPageData: () => ({}),
    projectSelectedSearch: () => ctl.selectedSearch.value,
  }),
  usePageMethods: () => ({
    setPageData: (...a) => mockSetPageData(...a),
    setPageListIds: (...a) => mockSetPageListIds(...a),
  }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ projectForm: ref({}) }),
  useFormMethods: () => ({ fetchProjectForm: (...a) => mockFetchProjectForm(...a) }),
}))
vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    get forms() {
      return ctl.forms.value
    },
    getFormByModule: () => ({ fields: [] }),
  }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ctl.license,
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    defaultListingColumns: computed(() => () => ctl.columnsPref.value),
    pageSize: computed(() => () => 10),
    preferences: computed(() => ({ columns: ctl.columnsPref.value })),
    attachmentPassword: ref('pref-secret'),
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: (...a) => mockUpdateModulePreference(...a),
  }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({ getFields: () => ctl.noteFields }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (m, r) => ({ name: `${m}-${r}` }) }),
}))
vi.mock('@data/search', async (importOriginal) => ({
  ...(await importOriginal()),
  isSpamQualExist: () => ctl.spam,
  isArchivedQualExist: () => ctl.archived,
}))
const mockAvailableColumns = vi.fn()
vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: (...a) => mockAvailableColumns(...a),
}))
vi.mock('../../project-api', () => ({
  searchProjectsApi: (...a) => mockSearchProjectsApi(...a),
  createApi: vi.fn(),
  updateApi: (...a) => mockUpdateApi(...a),
  deleteApi: (...a) => mockDeleteApi(...a),
  exportDataApi: (...a) => mockExportDataApi(...a),
}))
vi.mock('@modules/reports/reports-api', () => ({
  downloadApi: (...a) => mockDownloadApi(...a),
}))

const { Slotted, ColumnSelectorStub, NoteRulesStub, DialogRulesStub, ListTableStub } =
  await vi.hoisted(async () => {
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
      ColumnSelectorStub: make('ColumnSelector', ['value', 'columnOrder', 'availableColumns']),
      ListTableStub: make('ListTable', ['columns', 'selectable']),
      NoteRulesStub: defineComponent({
        name: 'NoteRules',
        props: ['createFn'],
        setup: (_, { expose }) => {
          expose({ openForm: () => ctl.openForm(), closeForm: () => ctl.closeForm() })
          return () => h('div')
        },
      }),
      DialogRulesStub: defineComponent({
        name: 'DialogRulesConfirmModal',
        props: ['moduleName'],
        emits: ['confirm'],
        setup: (_, { expose }) => {
          expose({
            checkIsDialogRulesQualifide: (d) => ctl.qualified(d),
            showIfQualified(...args) {
              const qualified = this.checkIsDialogRulesQualifide(...args)
              if (qualified) this.handleShow?.()
              return qualified
            },
            handleShow: () => ctl.handleShow(),
            handleHide: () => ctl.handleHide(),
          })
          return () => h('div')
        },
      }),
    }
  })

vi.mock('@components/crud/column-selector.vue', () => ({
  __esModule: true,
  default: ColumnSelectorStub,
}))
vi.mock('@components/table/list-table.vue', () => ({ __esModule: true, default: ListTableStub }))
vi.mock('@components/note-rules/note-rules.vue', () => ({
  __esModule: true,
  default: NoteRulesStub,
}))
vi.mock('@components/dialog-rules/dialog-rules.vue', () => ({
  __esModule: true,
  default: DialogRulesStub,
}))
vi.mock('@components/export/export-drawer.vue', () => ({
  __esModule: true,
  default: Slotted('ExportDrawer', ['moduleName', 'defaultSelectedColumns', 'createFn']),
}))
vi.mock('@modules/reports/components/export-button.vue', () => ({
  __esModule: true,
  default: Slotted('ExportButton', ['downloadFn', 'fileName']),
}))
vi.mock('../../components/bulk-actions.vue', () => ({
  __esModule: true,
  default: Slotted('BulkActions', ['mode', 'moduleName']),
}))
vi.mock('../../components/bulk-update-error-drawer.vue', () => ({
  __esModule: true,
  default: Slotted('BulkUpdateErrorDrawer', ['errors']),
}))
vi.mock('../../components/list-page-actions-menu.vue', () => ({
  __esModule: true,
  default: Slotted('ListPageActionMenu', ['items']),
}))
vi.mock('../../components/list-table-row.vue', () => ({
  __esModule: true,
  default: Slotted('TableRow', ['moduleName']),
}))

import ListView from '../list.vue'

const SearchBarStub = defineComponent({
  name: 'FlotoSearchBar',
  props: ['additionSearchParams', 'excludeSearchParams', 'defaultValue'],
  setup: () => () => h('div', { class: 'search-bar' }),
})

const EMPTY_QUAL = { quals: [], type: 'FlatQualificationRest' }
const wrappers = []
const errors = []
let crud

function mountList(props = {}, items = [{ id: 1 }, { id: 2 }]) {
  crud = crudContainerStub({ items })
  const wrapper = mount(ListView, {
    props,
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        FlotoCrudContainer: crud.stub,
        FlotoPageHeader: slotStub('FlotoPageHeader'),
        MTooltip: slotStub('MTooltip'),
        MAlert: slotStub('MAlert'),
        FlotoSearchBar: SearchBarStub,
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}

const crudAttr = (wrapper, name) => {
  const attrs = wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm.$attrs
  return attrs[name] ?? attrs[name.replace(/-(\w)/g, (_, c) => c.toUpperCase())]
}

describe('ProjectList behaviour', () => {
  beforeEach(() => {
    errors.length = 0
    vi.clearAllMocks()
    Object.assign(ctl, {
      license: { hasProjectRequesterLicense: false, mspEnabled: false },
      spam: false,
      archived: false,
      noteFields: [],
      openForm: mockOpenForm,
      closeForm: mockCloseForm,
      qualified: mockQualified,
      handleShow: mockHandleShow,
      handleHide: mockHandleHide,
    })
    ctl.selectedSearch.value = null
    ctl.columnsPref.value = ['name', 'projectStatus']
    ctl.forms.value = {}
    mockQualified.mockReturnValue(false)
    mockAvailableColumns.mockReturnValue([
      { key: 'name' },
      { key: 'projectStatus' },
      { key: 'companyId' },
    ])
    mockFetchProjectForm.mockResolvedValue(undefined)
    mockSearchProjectsApi.mockResolvedValue({ items: [] })
    mockUpdateApi.mockResolvedValue({ id: 9 })
    mockDeleteApi.mockResolvedValue({})
    mockExportDataApi.mockResolvedValue({})
    mockDownloadApi.mockResolvedValue({})
    mockUpdateModulePreference.mockResolvedValue({})
  })

  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    expect(errors).toEqual([])
  })

  describe('header', () => {
    it('shows export controls only when there are items', async () => {
      const full = mountList()
      await flushPromises()
      expect(full.find('.s-ExportDrawer').exists()).toBe(true)
      expect(full.find('.s-ExportButton').exists()).toBe(true)

      const empty = mountList({}, [])
      await flushPromises()
      expect(empty.find('.s-ExportDrawer').exists()).toBe(false)
      expect(empty.find('.s-ExportButton').exists()).toBe(false)
    })

    it('shows the search selector, or the fixed title when searchTitle is given', async () => {
      const plain = mountList()
      await flushPromises()
      expect(plain.find('.stub-FlotoSearchSelector').exists()).toBe(true)

      const titled = mountList({ searchTitle: 'Overdue projects' })
      await flushPromises()
      expect(titled.find('.stub-FlotoSearchSelector').exists()).toBe(false)
      expect(titled.text()).toContain('Overdue projects')
    })

    it('refresh button reloads the list', async () => {
      const wrapper = mountList()
      await flushPromises()
      await wrapper.find('[aria-label="refresh"]').trigger('click')
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })

    it('hides the search bar on a dashboard widget and uses its module name', async () => {
      const wrapper = mountList({ dashboardModuleName: 'dash-project' })
      await flushPromises()
      expect(wrapper.find('.search-bar').exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'TableRow' }).props('moduleName')).toBe('dash-project')
    })

    it('persists the new column selection then refreshes', async () => {
      const wrapper = mountList()
      await flushPromises()
      wrapper
        .findComponent({ name: 'ColumnSelector' })
        .vm.$emit('change', [{ key: 'name' }, { key: 'owner' }])
      await flushPromises()
      expect(mockUpdateModulePreference).toHaveBeenCalledWith({
        moduleName: 'project',
        columns: ['name', 'owner'],
      })
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })
  })

  describe('requester filters', () => {
    it.each([
      [true, ['technicianId', 'createdById'], ['technicianId', 'createdById']],
      [false, [], []],
    ])(
      'with project requester licence=%s the search bar gets %j params',
      async (flag, expectedNames, expectedExcluded) => {
        ctl.license = { hasProjectRequesterLicense: flag, mspEnabled: false }
        const wrapper = mountList()
        await flushPromises()
        const bar = wrapper.findComponent({ name: 'FlotoSearchBar' })
        expect(bar.props('additionSearchParams').map((p) => p.paramName)).toEqual(expectedNames)
        expect(bar.props('excludeSearchParams')).toEqual(expectedExcluded)
        if (flag) {
          const [owner, createdBy] = bar.props('additionSearchParams')
          expect(owner.showOnSupportPortal).toBe(true)
          expect(createdBy.showOnSupportPortal).toBeUndefined()
        }
      }
    )
  })

  describe('columns', () => {
    it('drops the company column unless MSP is enabled', async () => {
      const plain = mountList()
      await flushPromises()
      expect(
        plain
          .findComponent({ name: 'ColumnSelector' })
          .props('availableColumns')
          .map((c) => c.key)
      ).toEqual(['name', 'projectStatus'])

      ctl.license = { hasProjectRequesterLicense: false, mspEnabled: true }
      const msp = mountList()
      await flushPromises()
      expect(
        msp
          .findComponent({ name: 'ColumnSelector' })
          .props('availableColumns')
          .map((c) => c.key)
      ).toContain('companyId')
    })

    it('rebuilds columns when the saved preference changes and skips unknown keys', async () => {
      const wrapper = mountList()
      await flushPromises()
      ctl.columnsPref.value = ['projectStatus', 'ghost']
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ListTable' }).props('columns')).toEqual([
        { key: 'projectStatus' },
      ])
    })

    it('recomputes available columns when the project form changes', async () => {
      const wrapper = mountList()
      await flushPromises()
      mockAvailableColumns.mockClear()
      mockAvailableColumns.mockReturnValue([{ key: 'name' }, { key: 'extra' }])
      ctl.forms.value = { project: { fields: [] } }
      await flushPromises()
      expect(mockAvailableColumns).toHaveBeenCalledTimes(1)
      expect(
        wrapper
          .findComponent({ name: 'ColumnSelector' })
          .props('availableColumns')
          .map((c) => c.key)
      ).toEqual(['name', 'extra'])
    })
  })

  describe('bulk actions and errors', () => {
    it.each([
      [true, false, 'spam'],
      [false, true, 'archive'],
      [false, false, undefined],
    ])('spam=%s archived=%s gives bulk mode %s', async (spam, archived, mode) => {
      ctl.spam = spam
      ctl.archived = archived
      ctl.selectedSearch.value = { qualifications: [] }
      const wrapper = mountList()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'BulkActions' }).props('mode')).toBe(mode)
    })

    it('shows the bulk error banner and clears it from the close icon and on page change', async () => {
      const wrapper = mountList()
      await flushPromises()
      expect(wrapper.find('.s-BulkUpdateErrorDrawer').exists()).toBe(false)

      wrapper.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', [{ id: 1 }])
      await nextTick()
      expect(wrapper.findComponent({ name: 'BulkUpdateErrorDrawer' }).props('errors')).toEqual([
        { id: 1 },
      ])
      expect(wrapper.text()).toContain('bulk_update_error')

      await wrapper.find('.stub-MIcon[name="times"]').trigger('click')
      expect(wrapper.find('.s-BulkUpdateErrorDrawer').exists()).toBe(false)

      wrapper.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', [{ id: 2 }])
      await nextTick()
      wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('pageChange')
      await nextTick()
      expect(wrapper.find('.s-BulkUpdateErrorDrawer').exists()).toBe(false)
    })
  })

  describe('crud wiring', () => {
    it('fetchFn sends the criteria and records the current page', async () => {
      const wrapper = mountList()
      await flushPromises()
      await crudAttr(wrapper, 'fetch-fn')(25, 50)
      expect(mockSearchProjectsApi).toHaveBeenCalledWith(EMPTY_QUAL, 25, 50)
      expect(mockSetPageData).toHaveBeenCalledWith('project', { current: 3 })
    })

    it('fetchFn prefers defaultQualifications over the stored criteria', async () => {
      const quals = { operator: 'and' }
      const wrapper = mountList({ defaultQualifications: quals })
      await flushPromises()
      await crudAttr(wrapper, 'fetch-fn')(10, 0)
      expect(mockSearchProjectsApi).toHaveBeenCalledWith(quals, 10, 0)
    })

    it('createFn routes to the project create page', async () => {
      const wrapper = mountList()
      await flushPromises()
      crudAttr(wrapper, 'create-fn')()
      expect(mockPush).toHaveBeenCalledWith({ name: 'project-create' })
    })

    it('deleteFn deletes by id', async () => {
      const wrapper = mountList()
      await flushPromises()
      await crudAttr(wrapper, 'delete-fn')({ id: 7, name: 'x' })
      expect(mockDeleteApi).toHaveBeenCalledWith(7)
    })

    it('stores the received item ids', async () => {
      const wrapper = mountList()
      await flushPromises()
      wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .vm.$emit('items-received', [{ id: 4 }, { id: 5 }])
      expect(mockSetPageListIds).toHaveBeenCalledWith('project', [4, 5])
    })
  })

  describe('updateFn', () => {
    it('updates directly when no note or dialog rule applies', async () => {
      const wrapper = mountList()
      await flushPromises()
      const result = await crudAttr(wrapper, 'update-fn')({ id: 1, name: 'n' })
      expect(mockUpdateApi).toHaveBeenCalledWith({ id: 1, name: 'n' })
      expect(result).toEqual({ id: 9 })
      expect(mockOpenForm).not.toHaveBeenCalled()
    })

    it('holds the update behind the note drawer when a note-required field changes', async () => {
      ctl.noteFields = ['projectStatus']
      const wrapper = mountList()
      await flushPromises()
      const pending = crudAttr(wrapper, 'update-fn')({ id: 1, projectStatus: 3 })
      expect(mockOpenForm).toHaveBeenCalled()
      expect(mockUpdateApi).not.toHaveBeenCalled()

      await wrapper.findComponent({ name: 'NoteRules' }).props('createFn')({ note: 'because' })
      await expect(pending).resolves.toEqual({ id: 9 })
      expect(mockUpdateApi).toHaveBeenCalledWith({ note: 'because', id: 1, projectStatus: 3 })
      expect(mockCloseForm).toHaveBeenCalled()
    })

    it('forceUpdate skips the note drawer', async () => {
      ctl.noteFields = ['projectStatus']
      const wrapper = mountList()
      await flushPromises()
      await crudAttr(wrapper, 'update-fn')({ projectStatus: 3 }, true)
      expect(mockOpenForm).not.toHaveBeenCalled()
      expect(mockUpdateApi).toHaveBeenCalledWith({ projectStatus: 3 })
    })

    it('holds the update behind the dialog-rule modal until confirmed', async () => {
      mockQualified.mockReturnValue(true)
      const wrapper = mountList()
      await flushPromises()
      const pending = crudAttr(wrapper, 'update-fn')({ id: 1, projectStatus: 4 })
      expect(mockHandleShow).toHaveBeenCalled()
      expect(mockUpdateApi).not.toHaveBeenCalled()

      wrapper.findComponent({ name: 'DialogRulesConfirmModal' }).vm.$emit('confirm')
      await expect(pending).resolves.toEqual({ id: 9 })
      expect(mockUpdateApi).toHaveBeenCalledWith({ id: 1, projectStatus: 4 })
      expect(mockHandleHide).toHaveBeenCalled()
    })
  })

  describe('export', () => {
    const columnsArg = [
      { propKey: 'name', orderNumber: 1 },
      { propKey: 'owner', orderNumber: 2 },
    ]

    it.each([
      [{ enabled: true, protectedPassword: 'own' }, getEncryptedPassword('own')],
      [{ enabled: true }, getEncryptedPassword('pref-secret')],
      [{ enabled: false, protectedPassword: 'own' }, ''],
    ])('export drawer submit with %j builds the password %#', async (extra, password) => {
      const wrapper = mountList()
      await flushPromises()
      await wrapper.findComponent({ name: 'ExportDrawer' }).props('createFn')(
        { exportFormat: 'csv', columns: ['name', 'owner'], ...extra },
        undefined
      )
      const [payload, , sorted] = mockExportDataApi.mock.calls[0]
      expect(payload).toEqual({
        model: 'project',
        exportFormat: 'csv',
        enabled: extra.enabled,
        attachmentPassword: password,
        columns: columnsArg,
        qualification: EMPTY_QUAL,
      })
      expect(sorted).toBeNull()
    })

    it('download exports the visible columns in the chosen format', async () => {
      const wrapper = mountList()
      await flushPromises()
      await wrapper.findComponent({ name: 'ExportButton' }).props('downloadFn')({
        exportFormat: 'excel',
        enabled: false,
      })
      expect(mockDownloadApi).toHaveBeenCalledWith(
        'project',
        {
          model: 'project',
          exportFormat: 'excel',
          enabled: false,
          attachmentPassword: '',
          columns: [
            { propKey: 'name', orderNumber: 1 },
            { propKey: 'projectStatus', orderNumber: 2 },
          ],
          qualification: EMPTY_QUAL,
        },
        null
      )
    })

    it('export and download use defaultQualifications when given', async () => {
      const quals = { operator: 'or' }
      const wrapper = mountList({ defaultQualifications: quals })
      await flushPromises()
      await wrapper.findComponent({ name: 'ExportDrawer' }).props('createFn')({
        exportFormat: 'csv',
        enabled: false,
        columns: [],
      })
      await wrapper.findComponent({ name: 'ExportButton' }).props('downloadFn')({
        exportFormat: 'csv',
        enabled: false,
      })
      expect(mockExportDataApi.mock.calls[0][0].qualification).toEqual(quals)
      expect(mockDownloadApi.mock.calls[0][1].qualification).toEqual(quals)
    })
  })
})
