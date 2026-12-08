import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

const mockPush = vi.fn()
const mockReplace = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({
    params: { id: '5' },
    query: {},
    meta: {},
    name: 'purchase.list',
    fullPath: '/purchase',
  }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    PURCHASE: 'purchase',
    REQUEST: 'request',
    CHANGE: 'change',
    ASSET: 'asset',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...(opts || {}) })),
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...(opts || {}) })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))

vi.mock('@state/form/helpers', () => ({
  useFormComputed: () => ({ purchaseForm: {}, purchaseFields: vi.fn(() => []) }),
  useFormMethods: () => ({ fetchForm: vi.fn() }),
}))
const mockForms = vi.hoisted(() => ({ value: {} }))
const mockGetFormByModule = vi.hoisted(() => vi.fn(() => null))

vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    get forms() {
      return mockForms.value
    },
    getFormByModule: mockGetFormByModule,
    getFields: vi.fn(() => []),
  }),
}))
const mockPageComputed = vi.hoisted(() => ({ value: {} }))
const mockPageMethods = vi.hoisted(() => ({ value: { fetchPage: vi.fn() } }))

vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => mockPageComputed.value,
  usePageMethods: () => mockPageMethods.value,
}))
vi.mock('@state/page', () => ({
  usePageStore: () => ({ destroy: vi.fn() }),
  usePageComputed: () => ({}),
}))
const mockDefaultListingColumns = vi.hoisted(() => ({ value: [] }))
const mockAttachmentPassword = vi.hoisted(() => ({ value: '' }))
const mockFetchPreferences = vi.hoisted(() => vi.fn())
const mockUpdateModulePreference = vi.hoisted(() => vi.fn())

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    preferences: { value: {} },
    defaultListingColumns: { value: () => mockDefaultListingColumns.value },
    attachmentPassword: mockAttachmentPassword,
  }),
  usePreferenceMethods: () => ({
    fetchPreferences: mockFetchPreferences,
    initPreference: vi.fn(),
    updateModulePreference: mockUpdateModulePreference,
  }),
}))
vi.mock('@state/preference', () => ({
  usePreferenceComputed: () => ({
    preferences: { value: {} },
    defaultListingColumns: { value: vi.fn(() => []) },
    attachmentPassword: { value: '' },
    myAllowedModules: { value: [] },
  }),
  usePreferenceMethods: () => ({
    fetchPreferences: vi.fn(),
    initPreference: vi.fn(),
    updateModulePreference: vi.fn().mockResolvedValue({}),
  }),
}))
const mockCustomRuleFields = vi.hoisted(() => ({ value: [] }))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({ getFields: () => mockCustomRuleFields.value }),
  useCustomRulesMethods: () => ({
    fetchCustomRules: vi.fn(),
    fetchDialogRules: vi.fn(),
  }),
}))

vi.mock('../../purchase-api', () => ({
  searchPurchasesApi: vi.fn(() => Promise.resolve({ items: [{ id: 1, vendorId: 10 }] })),
  getApi: vi.fn(() => Promise.resolve({})),
  createApi: vi.fn(() => Promise.resolve({})),
  updateApi: vi.fn(() => Promise.resolve({})),
  deleteApi: vi.fn(() => Promise.resolve()),
  createOrderPOApi: vi.fn(),
  bulkUpdateApi: vi.fn(),
  bulkDeleteApi: vi.fn(),
  bulkUnarchiveApi: vi.fn(),
  updateReceivedItemApi: vi.fn(),
}))

const mockGetVendorCatalogsApi = vi.hoisted(() => vi.fn())

vi.mock('@/modules/asset-management/api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: (...args) => mockGetVendorCatalogsApi(...args),
}))

vi.mock('@/modules/ticket/ticket-api', () => ({
  exportDataApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => `encrypted_${p}`),
}))

vi.mock('@/components/crud/column-selector.vue', () => ({
  default: { name: 'ColumnSelector', template: '<div />' },
}))
vi.mock('@/components/export/export-drawer.vue', () => ({
  default: { name: 'ExportDrawer', template: '<div />' },
}))
vi.mock('@/components/providers/active-technicians-provider.vue', () => ({
  default: { name: 'ActiveTechniciansProvider', template: '<div><slot /></div>' },
}))
vi.mock('@/components/table/list-table.vue', () => ({
  default: { name: 'ListTable', template: '<div />' },
}))
vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: { name: 'NoteRules', template: '<div />' },
}))
vi.mock('@/components/dialog-rules/dialog-rules.vue', () => ({
  default: { name: 'DialogRulesConfirmModal', template: '<div />' },
}))

vi.mock('../../components/list-table-row.vue', () => ({
  default: { name: 'TableRow', template: '<div />' },
}))
vi.mock('../../components/list-table-row.vue', () => ({
  default: { name: 'TableRow', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: { PURCHASE: 'purchase' },
}))

vi.mock('@constants', () => ({
  default: { PURCHASE: 'purchase' },
}))

const mockFlattenFields = vi.hoisted(() => vi.fn(() => []))

vi.mock('@data/form', () => ({
  flattenFields: (...args) => mockFlattenFields(...args),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({})),
}))

const mockGetAvailableColumnsForTable = vi.hoisted(() => vi.fn(() => []))

vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: (...args) => mockGetAvailableColumnsForTable(...args),
}))

import { updateApi as mockUpdateApi } from '../../purchase-api'
import ListView from '../list.vue'

const resetListMocks = () => {
  mockForms.value = {}
  mockGetFormByModule.mockReturnValue(null)
  mockPageComputed.value = {}
  mockPageMethods.value = { fetchPage: vi.fn() }
  mockDefaultListingColumns.value = []
  mockAttachmentPassword.value = ''
  mockUpdateModulePreference.mockResolvedValue({})
  mockCustomRuleFields.value = []
  mockGetVendorCatalogsApi.mockResolvedValue({ items: [] })
  mockFlattenFields.mockReturnValue([])
  mockGetAvailableColumnsForTable.mockReturnValue([])
}

describe('Purchase List View', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
    resetListMocks()
  })

  const mountComponent = (props = {}, options = {}) => {
    return shallowMount(ListView, {
      props,
      ...options,
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('uses purchase as default moduleName', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.moduleName).toBe('purchase')
  })

  it('uses dashboardModuleName as moduleName when provided', () => {
    const wrapper = mountComponent({ dashboardModuleName: 'my-dashboard' })
    expect(wrapper.vm.moduleName).toBe('my-dashboard')
  })

  it('getPurchases calls searchPurchasesApi', async () => {
    const { searchPurchasesApi } = await import('../../purchase-api')
    const wrapper = mountComponent()
    wrapper.vm.getPurchases(10, 0)
    expect(searchPurchasesApi).toHaveBeenCalled()
  })

  it('getPurchases passes qualifications to searchPurchasesApi', async () => {
    const { searchPurchasesApi } = await import('../../purchase-api')
    const defaultQualifications = { status: 'open' }
    const wrapper = mountComponent({ defaultQualifications })
    wrapper.vm.getPurchases(10, 0)
    expect(searchPurchasesApi).toHaveBeenCalledWith(defaultQualifications, 10, 0)
  })

  it('createPurchase calls createApi', async () => {
    const { createApi } = await import('../../purchase-api')
    const wrapper = mountComponent()
    const data = { name: 'New PO' }
    wrapper.vm.createPurchase(data)
    expect(createApi).toHaveBeenCalledWith(data)
  })

  it('handleExportSubmit calls exportDataApi', async () => {
    const { exportDataApi } = await import('@/modules/ticket/ticket-api')
    const wrapper = mountComponent()
    const exportData = {
      exportFormat: 'csv',
      enabled: false,
      protectedPassword: '',
      columns: ['name', 'status'],
    }
    wrapper.vm.handleExportSubmit(exportData)
    expect(exportDataApi).toHaveBeenCalled()
  })

  it('accepts searchTitle prop', () => {
    const wrapper = mountComponent({ searchTitle: 'Test Search' })
    expect(wrapper.props('searchTitle')).toBe('Test Search')
  })

  it('accepts defaultQualifications prop', () => {
    const quals = { status: 'open' }
    const wrapper = mountComponent({ defaultQualifications: quals })
    expect(wrapper.props('defaultQualifications')).toEqual(quals)
  })

  it('initializes columns as empty array', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.columns).toEqual([])
  })

  it('currentPage starts at 1', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.currentPage).toBe(1)
  })

  it('updatePurchase calls updateApi when no note required and no dialog', async () => {
    const { updateApi } = await import('../../purchase-api')
    const wrapper = mountComponent()
    wrapper.vm.updatePurchase({ name: 'x' })
    expect(updateApi).toHaveBeenCalledWith({ name: 'x' })
  })

  it('deletePurchase is a no-op', () => {
    const wrapper = mountComponent()
    expect(() => wrapper.vm.deletePurchase({ id: 1 })).not.toThrow()
  })

  it('handleNewItemsReceived does not throw', () => {
    const wrapper = mountComponent()
    expect(() => wrapper.vm.handleNewItemsReceived([{ id: 1 }, { id: 2 }])).not.toThrow()
  })

  it('getAvailableAttachmentPassword returns empty string when not enabled', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.getAvailableAttachmentPassword({ enabled: false })).toBe('')
  })

  it('getAvailableAttachmentPassword encrypts protectedPassword when enabled', () => {
    const wrapper = mountComponent()
    expect(
      wrapper.vm.getAvailableAttachmentPassword({ enabled: true, protectedPassword: 'p' })
    ).toBe('encrypted_p')
  })

  it('defaultSelectedColumns returns array', () => {
    const wrapper = mountComponent()
    expect(Array.isArray(wrapper.vm.defaultSelectedColumns)).toBe(true)
  })

  it('currentSelectedSearch returns empty object', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.currentSelectedSearch).toEqual({})
  })

  it('purchasePageData returns empty object', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.purchasePageData).toEqual({})
  })

  it('handleNoteAdded synchronously invokes updatePurchase', () => {
    const wrapper = mountComponent()
    wrapper.vm.pendingChanges = { id: 1 }
    wrapper.vm.resolveFn = vi.fn()
    wrapper.vm.noteDrawer = { openForm: vi.fn(), closeForm: vi.fn() }
    // call but don't await the unresolving promise chain
    const p = wrapper.vm.handleNoteAdded({ note: 'n' })
    expect(p).toBeDefined()
  })

  it('handleNoteAdded shows the confirm dialog instead of saving when a dialog rule also matches', async () => {
    const wrapper = mountComponent()
    const closeForm = vi.fn()
    const handleShow = vi.fn()
    const checkIsDialogRulesQualifide = vi.fn(() => true)
    wrapper.vm.pendingChanges = { id: 1, statusId: 5 }
    wrapper.vm.resolveFn = vi.fn()
    wrapper.vm.noteDrawer = { openForm: vi.fn(), closeForm }
    wrapper.vm.dialogRulesConfirmModalRef = {
      handleHide: vi.fn(),
      handleShow,
      checkIsDialogRulesQualifide,
      showIfQualified(...args) {
        const qualified = this.checkIsDialogRulesQualifide(...args)
        if (qualified) this.handleShow?.()
        return qualified
      },
    }

    await wrapper.vm.handleNoteAdded({ note: 'n' })

    expect(checkIsDialogRulesQualifide).toHaveBeenCalledWith({ note: 'n', id: 1, statusId: 5 })
    expect(handleShow).toHaveBeenCalled()
    expect(closeForm).toHaveBeenCalled()
    expect(mockUpdateApi).not.toHaveBeenCalled()
    expect(wrapper.vm.resolveFn).not.toHaveBeenCalled()
    expect(wrapper.vm.pendingChanges).toEqual({ note: 'n', id: 1, statusId: 5 })
  })

  it('confirming the dialog after a note saves the note and the change together', async () => {
    const wrapper = mountComponent()
    const resolveFn = vi.fn()
    const handleHide = vi.fn()
    wrapper.vm.pendingChanges = { id: 1, statusId: 5 }
    wrapper.vm.resolveFn = resolveFn
    wrapper.vm.noteDrawer = { openForm: vi.fn(), closeForm: vi.fn() }
    wrapper.vm.dialogRulesConfirmModalRef = {
      handleHide,
      handleShow: vi.fn(),
      checkIsDialogRulesQualifide: vi.fn(() => true),
      showIfQualified(...args) {
        const qualified = this.checkIsDialogRulesQualifide(...args)
        if (qualified) this.handleShow?.()
        return qualified
      },
    }

    await wrapper.vm.handleNoteAdded({ note: 'n' })
    await wrapper.vm.handleConfirmDialogRule()

    expect(mockUpdateApi).toHaveBeenCalledTimes(1)
    expect(mockUpdateApi).toHaveBeenCalledWith({ note: 'n', id: 1, statusId: 5 })
    expect(handleHide).toHaveBeenCalled()
    expect(resolveFn).toHaveBeenCalled()
  })

  it('handleNoteAdded saves straight away when no dialog rule matches', async () => {
    const wrapper = mountComponent()
    const resolveFn = vi.fn()
    const handleShow = vi.fn()
    wrapper.vm.pendingChanges = { id: 1, statusId: 5 }
    wrapper.vm.resolveFn = resolveFn
    wrapper.vm.noteDrawer = { openForm: vi.fn(), closeForm: vi.fn() }
    wrapper.vm.dialogRulesConfirmModalRef = {
      handleHide: vi.fn(),
      handleShow,
      checkIsDialogRulesQualifide: vi.fn(() => false),
      showIfQualified(...args) {
        const qualified = this.checkIsDialogRulesQualifide(...args)
        if (qualified) this.handleShow?.()
        return qualified
      },
    }

    await wrapper.vm.handleNoteAdded({ note: 'n' })

    expect(handleShow).not.toHaveBeenCalled()
    expect(mockUpdateApi).toHaveBeenCalledWith({ note: 'n', id: 1, statusId: 5 })
    expect(resolveFn).toHaveBeenCalled()
  })

  it('handleConfirmDialogRule synchronously invokes updatePurchase', () => {
    const wrapper = mountComponent()
    wrapper.vm.pendingChanges = { id: 1 }
    wrapper.vm.resolveFn = vi.fn()
    wrapper.vm.dialogRulesConfirmModalRef = {
      handleHide: vi.fn(),
      handleShow: vi.fn(),
      checkIsDialogRulesQualifide: vi.fn(() => false),
      showIfQualified(...args) {
        const qualified = this.checkIsDialogRulesQualifide(...args)
        if (qualified) this.handleShow?.()
        return qualified
      },
    }
    const p = wrapper.vm.handleConfirmDialogRule({ name: 'x' })
    expect(p).toBeDefined()
  })

  it('updatePurchase opens dialog when checkIsDialogRulesQualifide returns true', () => {
    const wrapper = mountComponent()
    const showSpy = vi.fn()
    wrapper.vm.dialogRulesConfirmModalRef = {
      handleHide: vi.fn(),
      handleShow: showSpy,
      checkIsDialogRulesQualifide: vi.fn(() => true),
      showIfQualified(...args) {
        const qualified = this.checkIsDialogRulesQualifide(...args)
        if (qualified) this.handleShow?.()
        return qualified
      },
    }
    const p = wrapper.vm.updatePurchase({ name: 'x' })
    expect(showSpy).toHaveBeenCalled()
    expect(p).toBeInstanceOf(Promise)
  })

  it('getPurchases resolves and processes response', async () => {
    const wrapper = mountComponent()
    const result = await wrapper.vm.getPurchases(10, 0)
    expect(result).toBeDefined()
  })
})

// FlotoCrudContainer's global stub renders only the default slot, so the page header,
// export/refresh/column controls and the list-items table never render.
describe('Purchase List View — page chrome and list rendering', () => {
  const refreshList = vi.fn()
  const update = vi.fn()
  const activateItem = vi.fn()
  const openExport = vi.fn()

  const crudStub = (items = [], sortedColumn = 'createdTime', listItems = items || []) => ({
    name: 'FlotoCrudContainer',
    props: {
      asTable: { type: Boolean, default: false },
      columns: { type: Array, default: () => [] },
      fetchFn: { type: Function, default: undefined },
      createFn: { type: Function, default: undefined },
      updateFn: { type: Function, default: undefined },
      deleteFn: { type: Function, default: undefined },
      showNoData: { type: Boolean, default: true },
      immediate: { type: Boolean, default: true },
      formWidth: { type: String, default: undefined },
      defaultSort: { type: String, default: undefined },
      page: { type: Number, default: undefined },
      restoreThroughRefresh: { type: Boolean, default: false },
    },
    emits: ['items-received'],
    setup: () => ({
      refreshList,
      items,
      sortedColumn,
      listSlotData: { items: listItems, update, activateItem },
    }),
    template: `<div>
      <slot name="add-controls" :refreshList="refreshList" :items="items" :sortedColumn="sortedColumn" />
      <div class="form-slot"><slot name="form" /></div>
      <slot name="list-items" v-bind="listSlotData" />
      <slot />
    </div>`,
  })

  const chromeStubs = {
    FlotoPageHeader: {
      name: 'FlotoPageHeader',
      props: {
        usePadding: { type: Boolean, default: false },
        backLink: { type: Object, default: undefined },
      },
      template:
        '<div class="page-header"><slot name="title" /><slot name="title-append" /><slot name="after-title" /></div>',
    },
    FlotoSearchSelector: {
      name: 'FlotoSearchSelector',
      props: {
        moduleName: { type: String, default: undefined },
        allowPin: { type: Boolean, default: false },
        persistSearch: { type: Boolean, default: false },
      },
      emits: ['change'],
      template: '<div class="search-selector" />',
    },
    FlotoSearchBar: {
      name: 'FlotoSearchBar',
      props: {
        moduleName: { type: String, default: undefined },
        persistCriteria: { type: Boolean, default: false },
        defaultValue: { default: undefined },
      },
      emits: ['change'],
      template: '<div class="search-bar" />',
    },
    ExportDrawer: {
      name: 'ExportDrawer',
      props: {
        moduleName: { type: String, default: undefined },
        defaultSelectedColumns: { type: Array, default: () => [] },
        createFn: { type: Function, default: undefined },
      },
      setup: () => ({ open: openExport }),
      template: '<div class="export-drawer"><slot name="trigger" :open="open" /></div>',
    },
    ColumnSelector: {
      name: 'ColumnSelector',
      props: {
        modelValue: { type: Array, default: () => [] },
        columnOrder: { type: Array, default: () => [] },
        availableColumns: { type: Array, default: () => [] },
      },
      emits: ['update:modelValue', 'change'],
      template: '<div class="column-selector" />',
    },
    ListTable: {
      name: 'ListTable',
      props: {
        shrinkTable: { type: Boolean, default: true },
        selectable: { type: Boolean, default: true },
        resourceName: { type: String, default: undefined },
        columns: { type: Array, default: () => [] },
        view: { type: String, default: undefined },
        showNoData: { type: Boolean, default: false },
        items: { type: Array, default: () => [] },
      },
      emits: ['update', 'item-click'],
      template: '<div class="list-table"><slot name="row" :item="{ id: 1 }" /></div>',
    },
    TableRow: {
      name: 'TableRow',
      props: {
        vendorList: { type: Array, default: () => [] },
        moduleName: { type: String, default: undefined },
        item: { type: Object, default: undefined },
      },
      template: '<div class="table-row" />',
    },
    ActiveTechniciansProvider: {
      name: 'ActiveTechniciansProvider',
      template: '<div><slot /></div>',
    },
    FlotoFixedView: {
      name: 'FlotoFixedView',
      props: { noHeight: { type: Boolean, default: false } },
      template: '<div class="fixed-view"><slot /></div>',
    },
    FlotoScrollView: { name: 'FlotoScrollView', template: '<div><slot /></div>' },
    MTooltip: { name: 'MTooltip', template: '<span><slot name="trigger" /><slot /></span>' },
    MButton: {
      name: 'MButton',
      props: {
        ariaLabel: { type: String, default: undefined },
        variant: { type: String, default: undefined },
      },
      template: '<button :aria-label="ariaLabel"><slot /></button>',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-name="name" />' },
    MRow: { name: 'MRow', template: '<div><slot /></div>' },
    MCol: { name: 'MCol', template: '<div><slot /></div>' },
    NoteRules: { name: 'NoteRules', props: ['createFn'], template: '<div class="note-rules" />' },
    DialogRulesConfirmModal: {
      name: 'DialogRulesConfirmModal',
      props: ['moduleName'],
      emits: ['confirm'],
      setup: () => ({
        checkIsDialogRulesQualifide: () => false,
        showIfQualified(...args) {
          const qualified = this.checkIsDialogRulesQualifide(...args)
          if (qualified) this.handleShow?.()
          return qualified
        },
        handleShow: vi.fn(),
        handleHide: vi.fn(),
      }),
      template: '<div class="dialog-rules" />',
    },
  }

  const mountList = (props = {}, items = [], sortedColumn = 'createdTime') =>
    shallowMount(ListView, {
      props,
      global: { stubs: { FlotoCrudContainer: crudStub(items, sortedColumn), ...chromeStubs } },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
    resetListMocks()
    mockGetAvailableColumnsForTable.mockReturnValue([
      { key: 'name' },
      { key: 'vendorId' },
      { key: 'statusId' },
    ])
    mockDefaultListingColumns.value = ['name', 'vendorId']
  })

  it('configures the crud container for the purchase list', () => {
    const wrapper = mountList()
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('asTable')).toBe(true)
    expect(crud.props('showNoData')).toBe(false)
    expect(crud.props('formWidth')).toBe('50%')
    expect(crud.props('defaultSort')).toBe('createdTime')
    expect(crud.props('page')).toBe(1)
    expect(crud.props('immediate')).toBe(false)
    expect(crud.props('restoreThroughRefresh')).toBe(true)
  })

  it('fetches immediately on a dashboard and stops restoring through refresh with a search title', () => {
    const wrapper = mountList({ dashboardModuleName: 'purchase', searchTitle: 'Open POs' })
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('immediate')).toBe(true)
    expect(crud.props('restoreThroughRefresh')).toBe(false)
  })

  it('fetches preferences on mount', () => {
    mountList()
    expect(mockFetchPreferences).toHaveBeenCalledTimes(1)
  })

  describe('page header', () => {
    it('titles the page and passes the back link through', () => {
      const backLink = { name: 'somewhere' }
      const wrapper = mountList({ backLink })
      const header = wrapper.findComponent({ name: 'FlotoPageHeader' })
      expect(header.props('usePadding')).toBe(true)
      expect(header.props('backLink')).toEqual(backLink)
      expect(header.text()).toContain('purchase')
    })

    it('shows the saved-search selector when no search title is given', async () => {
      const wrapper = mountList()
      const selector = wrapper.findComponent({ name: 'FlotoSearchSelector' })
      expect(selector.exists()).toBe(true)
      expect(selector.props('moduleName')).toBe('purchase')
      expect(selector.props('allowPin')).toBe(true)
      expect(selector.props('persistSearch')).toBe(true)
      await selector.vm.$emit('change')
      expect(refreshList).toHaveBeenCalledTimes(1)
    })

    it('shows the search title text instead of the selector when one is given', () => {
      const wrapper = mountList({ searchTitle: 'Open POs' })
      expect(wrapper.findComponent({ name: 'FlotoSearchSelector' }).exists()).toBe(false)
      expect(wrapper.find('.page-header').text()).toContain('Open POs')
    })

    it('lets a caller replace the search selector through the slot', () => {
      const wrapper = shallowMount(ListView, {
        props: {},
        global: { stubs: { FlotoCrudContainer: crudStub(), ...chromeStubs } },
        slots: { 'search-selector': '<div class="custom-selector" />' },
      })
      expect(wrapper.find('.custom-selector').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoSearchSelector' }).exists()).toBe(false)
    })
  })

  describe('export control', () => {
    it('is hidden when the list has no items', () => {
      const wrapper = mountList({}, [])
      expect(wrapper.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
    })

    it('renders with the current columns once the list has items', () => {
      const wrapper = mountList({}, [{ id: 1 }])
      const drawer = wrapper.findComponent({ name: 'ExportDrawer' })
      expect(drawer.exists()).toBe(true)
      expect(drawer.props('moduleName')).toBe('purchase')
      expect(drawer.props('defaultSelectedColumns')).toEqual(['name', 'vendorId'])
    })

    it('renders an export trigger button that opens the drawer', async () => {
      const wrapper = mountList({}, [{ id: 1 }])
      const trigger = wrapper.find('button[aria-label="export"]')
      expect(trigger.find('[data-name="file-export"]').exists()).toBe(true)
      await trigger.trigger('click')
      expect(openExport).toHaveBeenCalledTimes(1)
    })

    it('exports using the container sorted column', async () => {
      const { exportDataApi } = await import('@/modules/ticket/ticket-api')
      const wrapper = mountList({}, [{ id: 1 }], 'name')
      const drawer = wrapper.findComponent({ name: 'ExportDrawer' })
      await drawer.props('createFn')({ exportFormat: 'csv', enabled: false, columns: ['name'] })
      expect(exportDataApi).toHaveBeenCalledWith(expect.any(Object), undefined, 'name')
      expect(exportDataApi.mock.calls[0][0]).toMatchObject({
        model: 'purchase',
        exportFormat: 'csv',
        enabled: false,
        columns: [{ propKey: 'name', orderNumber: 1 }],
      })
    })
  })

  describe('refresh and column controls', () => {
    it('refreshes the list from the refresh button', async () => {
      const wrapper = mountList()
      const btn = wrapper.find('button[aria-label="refresh"]')
      expect(btn.find('[data-name="sync"]').exists()).toBe(true)
      await btn.trigger('click')
      expect(refreshList).toHaveBeenCalledTimes(1)
    })

    it('feeds the column selector the current, ordered and available columns', () => {
      const wrapper = mountList()
      const selector = wrapper.findComponent({ name: 'ColumnSelector' })
      expect(selector.props('modelValue')).toEqual([{ key: 'name' }, { key: 'vendorId' }])
      expect(selector.props('columnOrder')).toEqual(['name', 'vendorId'])
      expect(selector.props('availableColumns')).toEqual([
        { key: 'name' },
        { key: 'vendorId' },
        { key: 'statusId' },
      ])
    })

    it('updates the columns model from the selector', async () => {
      const wrapper = mountList()
      await wrapper
        .findComponent({ name: 'ColumnSelector' })
        .vm.$emit('update:modelValue', [{ key: 'statusId' }])
      expect(wrapper.vm.columns).toEqual([{ key: 'statusId' }])
    })

    it('persists the column preference and refreshes on change', async () => {
      const wrapper = mountList()
      await wrapper
        .findComponent({ name: 'ColumnSelector' })
        .vm.$emit('change', [{ key: 'name' }, { key: 'statusId' }])
      expect(mockUpdateModulePreference).toHaveBeenCalledWith({
        moduleName: 'purchase',
        columns: ['name', 'statusId'],
      })
      await flushPromises()
      expect(refreshList).toHaveBeenCalledTimes(1)
    })
  })

  describe('search bar', () => {
    it('renders with the persisted criteria of the selected search', () => {
      mockPageComputed.value = {
        purchaseSelectedSearch: () => ({ qualifications: { name: 'PO' } }),
      }
      const wrapper = mountList()
      const bar = wrapper.findComponent({ name: 'FlotoSearchBar' })
      expect(bar.props('moduleName')).toBe('purchase')
      expect(bar.props('persistCriteria')).toBe(true)
      expect(bar.props('defaultValue')).toEqual({ name: 'PO' })
    })

    it('refreshes the list when the criteria change', async () => {
      const wrapper = mountList()
      await wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change')
      expect(refreshList).toHaveBeenCalledTimes(1)
    })

    it('is hidden on a dashboard', () => {
      const wrapper = mountList({ dashboardModuleName: 'purchase' })
      expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
    })

    it('lets a caller replace it through the slot', () => {
      const wrapper = shallowMount(ListView, {
        props: {},
        global: { stubs: { FlotoCrudContainer: crudStub(), ...chromeStubs } },
        slots: { search: '<div class="custom-search" />' },
      })
      expect(wrapper.find('.custom-search').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
    })
  })

  describe('list items', () => {
    it('renders the list table with the selected columns', () => {
      const wrapper = mountList({}, [{ id: 1 }])
      const table = wrapper.findComponent({ name: 'ListTable' })
      expect(table.exists()).toBe(true)
      expect(table.props('shrinkTable')).toBe(false)
      expect(table.props('selectable')).toBe(false)
      expect(table.props('view')).toBe('list')
      expect(table.props('showNoData')).toBe(true)
      expect(table.props('resourceName')).toBe('purchase')
      expect(table.props('columns')).toEqual([{ key: 'name' }, { key: 'vendorId' }])
    })

    it('lets the fixed view take full height only when the list is empty', () => {
      expect(mountList({}, []).findComponent({ name: 'FlotoFixedView' }).props('noHeight')).toBe(
        false
      )
      expect(
        mountList({}, [{ id: 1 }])
          .findComponent({ name: 'FlotoFixedView' })
          .props('noHeight')
      ).toBe(true)
    })

    it('renders each row with the vendor list and module name', async () => {
      mockGetVendorCatalogsApi.mockResolvedValue({ items: [{ id: 10, name: 'Acme' }] })
      const wrapper = mountList({}, [{ id: 1, vendorId: 10 }])
      await wrapper.vm.getVendors([10])
      await flushPromises()
      const row = wrapper.findComponent({ name: 'TableRow' })
      expect(row.exists()).toBe(true)
      expect(row.props('moduleName')).toBe('purchase')
      expect(row.props('vendorList')).toEqual([{ id: 10, name: 'Acme' }])
    })

    it('forwards table update and item-click to the container slot handlers', async () => {
      const wrapper = mountList({}, [{ id: 1 }])
      const table = wrapper.findComponent({ name: 'ListTable' })
      await table.vm.$emit('update', { id: 1 })
      expect(update).toHaveBeenCalledWith({ id: 1 })
      await table.vm.$emit('item-click', { id: 1 })
      expect(activateItem).toHaveBeenCalledWith({ id: 1 })
    })
  })

  describe('column preparation', () => {
    it('keeps only the supported field types as available columns', () => {
      const fields = [
        { type: 'text', key: 'a' },
        { type: 'richtextarea', key: 'b' },
        { type: 'number', key: 'c' },
      ]
      mockGetFormByModule.mockReturnValue({ fields })
      mockFlattenFields.mockReturnValue(fields)
      mountList()
      expect(mockFlattenFields).toHaveBeenCalledWith(fields)
      expect(mockGetAvailableColumnsForTable).toHaveBeenCalledWith([
        { type: 'text', key: 'a' },
        { type: 'number', key: 'c' },
      ])
    })

    // The purchase custom-field form offers both types, so both have to survive the
    // filter or the column selector never lists them.
    it('offers url and currency custom fields as columns', () => {
      const fields = [
        { type: 'url', key: 'website' },
        { type: 'currency', key: 'budget' },
        { type: 'richtextarea', key: 'notes' },
      ]
      mockGetFormByModule.mockReturnValue({ fields })
      mockFlattenFields.mockReturnValue(fields)
      mountList()
      expect(mockGetAvailableColumnsForTable).toHaveBeenCalledWith([
        { type: 'url', key: 'website' },
        { type: 'currency', key: 'budget' },
      ])
    })

    it('tolerates a form without fields', () => {
      mockGetFormByModule.mockReturnValue(undefined)
      mountList()
      expect(mockFlattenFields).toHaveBeenCalledWith([])
    })

    it('drops preferred columns that are not available', () => {
      mockDefaultListingColumns.value = ['name', 'not-a-column']
      const wrapper = mountList()
      expect(wrapper.vm.columns).toEqual([{ key: 'name' }])
    })

    it('reports no selected columns when the column list is empty', () => {
      mockDefaultListingColumns.value = []
      const wrapper = mountList()
      expect(wrapper.vm.defaultSelectedColumns).toEqual([])
    })
  })

  describe('fetching', () => {
    it('records the current page from the offset and limit', async () => {
      const setPageData = vi.fn()
      mockPageMethods.value = { fetchPage: vi.fn(), purchaseSetPageData: setPageData }
      const wrapper = mountList()
      await wrapper.vm.getPurchases(10, 20)
      expect(setPageData).toHaveBeenCalledWith({ current: 3 })
    })

    it('skips page bookkeeping when the module has no page setter', async () => {
      mockPageMethods.value = { fetchPage: vi.fn() }
      const wrapper = mountList()
      await expect(wrapper.vm.getPurchases(10, 0)).resolves.toBeDefined()
    })

    it('loads vendors when the vendor column is shown', async () => {
      const wrapper = mountList()
      await wrapper.vm.getPurchases(10, 0)
      await flushPromises()
      expect(mockGetVendorCatalogsApi).toHaveBeenCalledWith({ ids: [10] })
    })

    it('skips vendor loading when the vendor column is hidden', async () => {
      mockGetAvailableColumnsForTable.mockReturnValue([{ key: 'name' }])
      mockDefaultListingColumns.value = ['name']
      const wrapper = mountList()
      await wrapper.vm.getPurchases(10, 0)
      await flushPromises()
      expect(mockGetVendorCatalogsApi).not.toHaveBeenCalled()
    })

    it('stores the fetched vendors', async () => {
      mockGetVendorCatalogsApi.mockResolvedValue({ items: [{ id: 10 }] })
      const wrapper = mountList()
      wrapper.vm.getVendors([10])
      await flushPromises()
      expect(wrapper.vm.vendorList).toEqual([{ id: 10 }])
    })
  })

  describe('item id bookkeeping', () => {
    it('records the received item ids on the page store', async () => {
      const setListIds = vi.fn()
      mockPageMethods.value = { fetchPage: vi.fn(), purchaseSetListIds: setListIds }
      const wrapper = mountList()
      await wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .vm.$emit('items-received', [{ id: 3 }, { id: 4 }])
      expect(setListIds).toHaveBeenCalledWith([3, 4])
    })

    it('does nothing when the module has no list-id setter', () => {
      mockPageMethods.value = { fetchPage: vi.fn() }
      const wrapper = mountList()
      expect(() => wrapper.vm.handleNewItemsReceived([{ id: 3 }])).not.toThrow()
    })
  })

  describe('note-gated updates', () => {
    it('opens the note drawer and defers the update when a changed field needs a note', async () => {
      mockCustomRuleFields.value = ['statusId']
      const openForm = vi.fn()
      const wrapper = mountList()
      wrapper.vm.noteDrawer = { openForm, closeForm: vi.fn() }
      const pending = wrapper.vm.updatePurchase({ statusId: 3 })
      expect(openForm).toHaveBeenCalledTimes(1)
      expect(pending).toBeInstanceOf(Promise)
      expect(wrapper.vm.pendingChanges).toEqual({ statusId: 3 })
    })

    it('resolves the deferred update once the note is added', async () => {
      const { updateApi } = await import('../../purchase-api')
      mockCustomRuleFields.value = ['statusId']
      const closeForm = vi.fn()
      const wrapper = mountList()
      wrapper.vm.noteDrawer = { openForm: vi.fn(), closeForm }
      const pending = wrapper.vm.updatePurchase({ statusId: 3 })
      mockCustomRuleFields.value = []
      await wrapper.vm.handleNoteAdded({ note: 'because' })
      await expect(pending).resolves.toBeDefined()
      expect(updateApi).toHaveBeenCalledWith({ note: 'because', statusId: 3 })
      expect(closeForm).toHaveBeenCalledTimes(1)
      expect(wrapper.vm.pendingChanges).toBeNull()
    })

    it('wires the note drawer create function', () => {
      const wrapper = mountList()
      expect(typeof wrapper.findComponent({ name: 'NoteRules' }).props('createFn')).toBe('function')
    })
  })

  describe('dialog-gated updates', () => {
    it('resolves the deferred update once the dialog is confirmed', async () => {
      const { updateApi } = await import('../../purchase-api')
      const handleHide = vi.fn()
      const wrapper = mountList()
      wrapper.vm.dialogRulesConfirmModalRef = {
        handleHide,
        handleShow: vi.fn(),
        checkIsDialogRulesQualifide: vi.fn(() => true),
        showIfQualified(...args) {
          const qualified = this.checkIsDialogRulesQualifide(...args)
          if (qualified) this.handleShow?.()
          return qualified
        },
      }
      const pending = wrapper.vm.updatePurchase({ statusId: 8 })
      await wrapper.vm.handleConfirmDialogRule()
      await expect(pending).resolves.toBeDefined()
      expect(updateApi).toHaveBeenCalledWith({ statusId: 8 })
      expect(handleHide).toHaveBeenCalled()
      expect(wrapper.vm.pendingChanges).toBeNull()
    })

    it('confirms through the dialog rules modal event', async () => {
      const { updateApi } = await import('../../purchase-api')
      const wrapper = mountList()
      wrapper.vm.dialogRulesConfirmModalRef = {
        handleHide: vi.fn(),
        handleShow: vi.fn(),
        checkIsDialogRulesQualifide: vi.fn(() => true),
        showIfQualified(...args) {
          const qualified = this.checkIsDialogRulesQualifide(...args)
          if (qualified) this.handleShow?.()
          return qualified
        },
      }
      wrapper.vm.updatePurchase({ statusId: 8 })
      await wrapper.findComponent({ name: 'DialogRulesConfirmModal' }).vm.$emit('confirm')
      await flushPromises()
      expect(updateApi).toHaveBeenCalledWith({ statusId: 8 })
    })

    it('passes the module name to the dialog rules modal', () => {
      const wrapper = mountList()
      expect(wrapper.findComponent({ name: 'DialogRulesConfirmModal' }).props('moduleName')).toBe(
        'purchase'
      )
    })

    it('updates directly when the dialog modal ref is absent', async () => {
      const { updateApi } = await import('../../purchase-api')
      const wrapper = mountList()
      wrapper.vm.dialogRulesConfirmModalRef = null
      await wrapper.vm.updatePurchase({ statusId: 8 })
      expect(updateApi).toHaveBeenCalledWith({ statusId: 8 })
    })
  })

  describe('defensive fallbacks', () => {
    it('renders an empty form slot', () => {
      const wrapper = mountList()
      expect(wrapper.find('.form-slot').exists()).toBe(true)
      expect(wrapper.find('.form-slot').text()).toBe('')
    })

    it('treats a missing item list as empty when deciding to show export', () => {
      const wrapper = mountList({}, null)
      expect(wrapper.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
    })

    it('exposes the purchase form from the form store', () => {
      const wrapper = mountList()
      expect(wrapper.vm.purchaseForm).toEqual({})
    })

    it('updates directly when the module has no note-required fields configured', async () => {
      const { updateApi } = await import('../../purchase-api')
      mockCustomRuleFields.value = undefined
      const wrapper = mountList()
      await wrapper.vm.updatePurchase({ statusId: 3 })
      expect(updateApi).toHaveBeenCalledWith({ statusId: 3 })
    })
  })

  describe('attachment password', () => {
    it('falls back to the preference password when the export has none of its own', () => {
      mockAttachmentPassword.value = 'pref-pass'
      const wrapper = mountList()
      expect(wrapper.vm.getAvailableAttachmentPassword({ enabled: true })).toBe(
        'encrypted_pref-pass'
      )
    })
  })
})
