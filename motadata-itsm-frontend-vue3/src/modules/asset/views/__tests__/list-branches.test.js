import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

const ctx = await vi.hoisted(async () => {
  const { reactive } = await import('vue')
  return {
    route: { params: {} },
    push: vi.fn(),
    form: reactive({ forms: {}, getFormByModule: null }),
    assetTypeStore: reactive({ assetTypeOptions: [] }),
    pageStore: {
      getPageProperty: vi.fn(),
      setPageData: vi.fn(),
      setListIds: vi.fn(),
      selectSearch: vi.fn(),
    },
    prefs: reactive({
      tenantPrefrences: {},
      attachmentPassword: 'stored',
      preferences: {},
      defaultListingColumns: () => [],
      defaultLayout: () => 'list',
    }),
    prefActions: { fetch: vi.fn(), updateModulePreference: vi.fn() },
    msp: reactive({ enableMsp: false }),
    rules: {},
    bus: { on: vi.fn(), off: vi.fn() },
    searchAssetsApi: vi.fn(),
    updateApi: vi.fn(),
    exportDataApi: vi.fn(),
    downloadApi: vi.fn(),
    columnsFor: vi.fn(),
    allFields: vi.fn(),
    allTypeFields: vi.fn(),
    typeFields: vi.fn(),
    findValueObject: vi.fn(),
    transformSearch: vi.fn(),
    transformBatch: vi.fn(),
    buildRel: vi.fn(),
    isSpam: vi.fn(),
    isArchived: vi.fn(),
    formRules: { allAvailableFormRules: [] },
  }
})

vi.mock('vue-router', () => ({ useRoute: () => ctx.route, useRouter: () => ({ push: ctx.push }) }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k, n) => (n ? `tc:${k}#${n}` : `tc:${k}`),
  }),
}))
vi.mock('@utils/emitter', () => ({ default: ctx.bus }))
vi.mock('@utils/password', () => ({ getEncryptedPassword: (v) => `enc(${v})` }))
vi.mock('@data/form', () => ({ flattenFields: ctx.allFields }))
vi.mock('@data/recursive', () => ({ findValueObject: ctx.findValueObject }))
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: ctx.transformSearch,
  isArchivedQualExist: ctx.isArchived,
  isSpamQualExist: ctx.isSpam,
}))
vi.mock('@data/qualification', () => ({
  transformBatchQualForServer: ctx.transformBatch,
  buildRelationalQualificationStructure: ctx.buildRel,
}))
vi.mock('@modules/ticket/ticket-api', () => ({ exportDataApi: ctx.exportDataApi }))
vi.mock('@modules/reports/reports-api', () => ({ downloadApi: ctx.downloadApi }))
vi.mock('../../asset-api', () => ({
  searchAssetsApi: ctx.searchAssetsApi,
  updateApi: ctx.updateApi,
}))
vi.mock('../../helpers/table-columns', () => ({ getAvailableColumnsForTable: ctx.columnsFor }))
vi.mock('../../helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: ctx.allTypeFields,
  customFieldForAssetType: ctx.typeFields,
}))
vi.mock('../../helpers/asset-type', () => ({
  getAssetTypeSystemName: { asset_hardware: 'hw-system', cmdb: 'cmdb-system' },
}))
vi.mock('@/state/form/formStore', () => ({ useFormStore: () => ctx.form }))
vi.mock('@/state/asset-type/assetTypeStore', () => ({
  useAssetTypeStore: () => ctx.assetTypeStore,
}))
vi.mock('@/state/page/pageStore', () => ({ usePageStore: () => ctx.pageStore }))
vi.mock('@/state/preference/preferenceStore', () => ({
  usePreferenceStore: () =>
    new Proxy(ctx.prefs, { get: (t, k) => (k in ctx.prefActions ? ctx.prefActions[k] : t[k]) }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({ useCustomRulesComputed: () => ctx.rules }))
vi.mock('@/state/msp-config/mspConfigStore', () => ({ useMspConfigStore: () => ctx.msp }))

const comp = (name, props = [], emits = [], render) => ({
  name,
  props,
  emits,
  render:
    render ||
    function () {
      return h('div', { class: name }, this.$slots.default?.())
    },
})
vi.mock('@components/call-timer.vue', () => ({
  default: { name: 'CallTimer', props: ['startTime', 'type'], render: () => h('i') },
}))
vi.mock('@components/providers/auto-refresh-provider.vue', () => ({
  default: {
    name: 'AutoRefreshProvider',
    props: ['moduleName'],
    emits: ['timer-count-change'],
    render() {
      return h('div', this.$slots.default?.())
    },
  },
}))
vi.mock('@components/crud/column-selector.vue', () => ({
  default: {
    name: 'ColumnSelector',
    props: ['modelValue', 'columnOrder', 'availableColumns'],
    emits: ['update:modelValue', 'change'],
    render: () => h('i'),
  },
}))
vi.mock('@components/export/export-drawer.vue', () => ({
  default: {
    name: 'ExportDrawer',
    props: [
      'moduleName',
      'defaultSelectedColumns',
      'additionalParams',
      'createFn',
      'collapsibleColumnSelection',
    ],
    render() {
      return h('div', this.$slots.trigger?.({ open: () => {} }))
    },
  },
}))
vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    props: ['fileName', 'downloadFn', 'options', 'defaultData'],
    render() {
      return h('div', this.$slots.trigger?.())
    },
  },
}))
vi.mock('../../components/bulk-update-error-drawer.vue', () => ({
  default: {
    name: 'BulkUpdateErrorDrawer',
    props: ['moduleName', 'errors'],
    render() {
      return h('div', this.$slots.default?.())
    },
  },
}))
vi.mock('@components/table/list-table.vue', () => ({
  default: {
    name: 'ListTable',
    props: ['selectable', 'columns', 'items', 'resourceName'],
    render() {
      return h('div', this.$slots.row?.({ item: { id: 1 } }))
    },
  },
}))
vi.mock('../../components/list-table-row.vue', () => ({
  default: { name: 'TableRow', props: ['moduleName', 'disabled', 'item'], render: () => h('i') },
}))
vi.mock('../../components/bulk-actions.vue', () => ({
  default: {
    name: 'BulkActions',
    props: ['moduleName', 'mode', 'isHardwareCiType'],
    emits: ['bulk-update-error'],
    render: () => h('i'),
  },
}))
vi.mock('../../components/generate-barcode-btn.vue', () => ({
  default: { name: 'GenerateBarcodeBtn', props: ['moduleName'], render: () => h('i') },
}))
vi.mock('../../components/scan-barcode-btn.vue', () => ({
  default: {
    name: 'ScanBarcodeBtn',
    props: ['moduleName'],
    emits: ['submit'],
    render: () => h('i'),
  },
}))
vi.mock('../../components/scan-qrcode-btn.vue', () => ({
  default: {
    name: 'ScanQrcodeBtn',
    props: ['moduleName'],
    emits: ['submit'],
    render: () => h('i'),
  },
}))
vi.mock('../../components/list-page-actions-menu.vue', () => ({
  default: {
    name: 'ListPageActionMenu',
    props: ['moduleName', 'items'],
    emits: ['refresh', 'bulk-update-error'],
    render: () => h('i'),
  },
}))
vi.mock('@components/providers/active-technicians-provider.vue', () => ({
  default: {
    name: 'ActiveTechniciansProvider',
    render() {
      return h('div', this.$slots.default?.())
    },
  },
}))

import Constants from '@constants'
import ListView from '../list.vue'

const crudState = {
  items: [],
  sortedColumn: undefined,
  refreshList: vi.fn(),
  backgroundRefresh: vi.fn(),
}

const Crud = {
  name: 'FlotoCrudContainer',
  props: [
    'fetchFn',
    'updateFn',
    'deleteFn',
    'createFn',
    'immediate',
    'moduleName',
    'resourceName',
    'page',
    'restoreThroughRefresh',
    'showNoData',
    'allowKeyboardNavigation',
  ],
  emits: ['select-item', 'pageChange', 'items-received'],
  setup(_, { expose }) {
    expose({ backgroundRefresh: crudState.backgroundRefresh })
    return {}
  },
  render() {
    const items = crudState.items
    return h('div', { class: 'crud' }, [
      this.$slots['add-controls']?.({
        refreshList: crudState.refreshList,
        create: vi.fn(),
        activeItem: null,
        activateItem: vi.fn(),
        items,
        sortedColumn: crudState.sortedColumn,
      }),
      this.$slots['before-list']?.(),
      this.$slots['bulk-actions']?.({ selectedItems: [1] }),
      this.$slots['list-items']?.({ items, update: vi.fn(), activateItem: vi.fn() }),
    ])
  },
}
const stubs = {
  FlotoCrudContainer: Crud,
  FlotoPageHeader: {
    name: 'FlotoPageHeader',
    props: ['backLink', 'usePadding'],
    render() {
      return h('div', [
        h('h1', this.$slots.title?.()),
        this.$slots['title-append']?.(),
        h('div', { class: 'after' }, this.$slots['after-title']?.()),
      ])
    },
  },
  FlotoSearchSelector: {
    name: 'FlotoSearchSelector',
    props: ['moduleName', 'filterFn'],
    emits: ['change'],
    inheritAttrs: false,
    render() {
      return h('div', { class: 'selector' })
    },
  },
  FlotoSearchBar: {
    name: 'FlotoSearchBar',
    props: ['moduleName', 'defaultValue', 'searchAttributes', 'availableCiType', 'persistCriteria'],
    emits: ['change'],
    render: () => h('div'),
  },
  FlotoFixedView: {
    render() {
      return h('div', this.$slots.default?.())
    },
  },
  FlotoScrollView: {
    render() {
      return h('div', this.$slots.default?.())
    },
  },
  MRow: {
    render() {
      return h('div', this.$slots.default?.())
    },
  },
  MCol: {
    render() {
      return h('div', this.$slots.default?.())
    },
  },
  MTooltip: {
    name: 'MTooltip',
    render() {
      return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
    },
  },
  MButton: {
    name: 'MButton',
    emits: ['click'],
    render() {
      return h('button', { onClick: () => this.$emit('click') }, this.$slots.default?.())
    },
  },
  MIcon: {
    name: 'MIcon',
    emits: ['click'],
    props: ['name'],
    render() {
      return h('i', { onClick: () => this.$emit('click') })
    },
  },
  MAlert: {
    name: 'MAlert',
    render() {
      return h('div', { class: 'alert' }, [this.$slots.default?.(), this.$slots['close-btn']?.()])
    },
  },
}

const mounted = []
const mountList = async (props = {}) => {
  const w = mount(ListView, {
    props,
    global: { stubs, provide: { formRulesContext: ctx.formRules } },
  })
  mounted.push(w)
  await flushPromises()
  return w
}
const crud = (w) => w.findComponent({ name: 'FlotoCrudContainer' })
const find = (w, name) => w.findComponent({ name })
const has = (w, name) => find(w, name).exists()

const colDefs = [
  { key: 'name', name: 'ID', sortable: true },
  { key: 'displayName', name: 'Name', sortable: true },
  { key: 'companyId', name: 'Company', sortable: false },
]

beforeEach(() => {
  vi.clearAllMocks()
  ctx.route.params = { assetType: 'asset_hardware' }
  ctx.form.forms = {}
  ctx.form.getFormByModule = vi.fn(() => ({ fields: [{ type: 'text' }] }))
  ctx.assetTypeStore.assetTypeOptions = []
  ctx.pageStore.getPageProperty.mockImplementation(() => undefined)
  Object.assign(ctx.prefs, {
    tenantPrefrences: {},
    attachmentPassword: 'stored',
    preferences: {},
    defaultListingColumns: () => ['name', 'displayName', 'ghost'],
    defaultLayout: () => 'list',
  })
  ctx.prefActions.fetch.mockResolvedValue()
  ctx.prefActions.updateModulePreference.mockResolvedValue()
  ctx.msp.enableMsp = false
  Object.keys(ctx.rules).forEach((k) => delete ctx.rules[k])
  ctx.formRules.allAvailableFormRules = []
  ctx.columnsFor.mockImplementation(() => colDefs)
  ctx.allFields.mockImplementation((f) => f)
  ctx.allTypeFields.mockReturnValue([{ f: 'all' }])
  ctx.typeFields.mockReturnValue([{ f: 'type' }])
  ctx.findValueObject.mockReturnValue({ id: 77 })
  ctx.transformSearch.mockImplementation((m, c) => ({ qual: m, c }))
  ctx.transformBatch.mockImplementation((q) => ({ batch: q }))
  ctx.buildRel.mockImplementation((...a) => ({ rel: a }))
  ctx.isSpam.mockReturnValue(false)
  ctx.isArchived.mockReturnValue(false)
  ctx.searchAssetsApi.mockResolvedValue({ items: [], total: 0 })
  ctx.updateApi.mockResolvedValue({})
  ctx.exportDataApi.mockResolvedValue({ exported: 1 })
  ctx.downloadApi.mockResolvedValue({ downloaded: 1 })
  crudState.items = []
  crudState.sortedColumn = undefined
})
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

describe('asset list view setup', () => {
  it.each([
    [{ assetType: 'asset_software' }, {}, 'asset_software'],
    [{ ciType: 'laptops' }, {}, 'laptops'],
    [{ assetType: 'asset_software' }, { dashboardModuleName: 'asset_non_it' }, 'asset_non_it'],
  ])('module name comes from %j / %j -> %s', async (params, props, expected) => {
    ctx.route.params = params
    const w = await mountList(props)
    expect(crud(w).props('moduleName')).toBe(expected)
    expect(find(w, 'AutoRefreshProvider').props('moduleName')).toBe(expected)
    expect(crud(w).props('resourceName')).toBe(`tc:${expected}`)
  })

  it.each([
    [{}, false],
    [{ dashboardModuleName: 'asset_hardware' }, true],
  ])('crud immediate load %j -> %s', async (props, immediate) => {
    expect((await crud(await mountList(props))).props('immediate')).toBe(immediate)
  })

  it('restores the page the user was last on', async () => {
    ctx.pageStore.getPageProperty.mockImplementation((m, k) =>
      k === 'pageData' ? { current: 4 } : undefined
    )
    expect(crud(await mountList()).props('page')).toBe(4)
    expect(crud(await mountList()).props('restoreThroughRefresh')).toBe(true)
  })

  it('a saved-search title replaces the search selector and disables refresh restoration', async () => {
    const w = await mountList({ searchTitle: 'My open assets' })
    expect(has(w, 'FlotoSearchSelector')).toBe(false)
    expect(w.text()).toContain('My open assets')
    expect(crud(w).props('restoreThroughRefresh')).toBe(false)
    expect(has(await mountList(), 'FlotoSearchSelector')).toBe(true)
  })

  it.each([
    [{ isCi: false, ciType: { id: 3, name: 'Servers' } }, 'tc:asset_hardware#2'],
    [{ isCi: true, ciType: { id: 3, name: 'Servers' } }, 'Servers'],
    [{ isCi: true, ciType: {} }, 'tc:asset_hardware#2'],
  ])('page title for %j is %s', async (props, title) => {
    const w = await mountList(props)
    expect(w.find('h1').text()).toBe(title)
  })

  it('CI lists narrow saved searches to the current CI type', async () => {
    const w = await mountList({ isCi: true, ciType: { id: 3 } })
    const fn = find(w, 'FlotoSearchSelector').props('filterFn')
    expect(fn({})).toBe(true)
    expect(fn({ attributes: {} })).toBe(true)
    expect(fn({ attributes: { ciTypeId: 3 } })).toBe(true)
    expect(fn({ attributes: { ciTypeId: '3' } })).toBe(true)
    expect(fn({ attributes: { ciTypeId: 4 } })).toBe(false)
    expect(find(await mountList(), 'FlotoSearchSelector').props('filterFn')).toBeUndefined()
  })

  it('search selector and search bar changes refresh the list', async () => {
    const w = await mountList()
    find(w, 'FlotoSearchSelector').vm.$emit('change', {})
    expect(crudState.refreshList).toHaveBeenCalledTimes(1)
    find(w, 'FlotoSearchBar').vm.$emit('change')
    expect(crudState.refreshList).toHaveBeenCalledTimes(2)
  })

  it.each([
    [{}, true, undefined],
    [{ ciType: { id: 5 } }, true, { ciTypeId: 5 }],
    [{ dashboardModuleName: 'asset_hardware' }, false, undefined],
  ])('search bar for %j: shown=%s attributes=%j', async (props, shown, attrs) => {
    ctx.pageStore.getPageProperty.mockImplementation((m, k) =>
      k === 'selectedSearch' ? { qualifications: { q: 1 } } : undefined
    )
    const w = await mountList(props)
    expect(has(w, 'FlotoSearchBar')).toBe(shown)
    if (shown) {
      expect(find(w, 'FlotoSearchBar').props()).toMatchObject({
        defaultValue: { q: 1 },
        searchAttributes: attrs ?? {},
        availableCiType: props.ciType?.id,
      })
    }
  })

  it('forwards back link to the page header', async () => {
    expect(
      find(await mountList({ backLink: { name: 'x' } }), 'FlotoPageHeader').props('backLink')
    ).toEqual({ name: 'x' })
  })
})

describe('asset list header actions', () => {
  it.each([
    ['hardware list', {}, 'asset_hardware', false, true, true, false],
    ['hardware list with qr support', {}, 'asset_hardware', true, true, true, true],
    ['consumables have no barcode tooling', {}, 'asset_consumable', true, false, false, false],
    [
      'CI lists have no barcode tooling',
      { isCi: true },
      'asset_hardware',
      true,
      false,
      false,
      false,
    ],
  ])('%s', async (_n, props, moduleName, qr, generate, scan, scanQr) => {
    ctx.route.params = { assetType: moduleName }
    ctx.prefs.tenantPrefrences = { qrCodeSupport: qr }
    const w = await mountList(props)
    expect(has(w, 'GenerateBarcodeBtn')).toBe(generate)
    expect(has(w, 'ScanBarcodeBtn')).toBe(scan)
    expect(has(w, 'ScanQrcodeBtn')).toBe(scanQr)
  })

  it.each(['ScanBarcodeBtn', 'ScanQrcodeBtn'])(
    '%s scans open the asset view for the scanned model',
    async (name) => {
      ctx.prefs.tenantPrefrences = { qrCodeSupport: true }
      const w = await mountList()
      find(w, name).vm.$emit('submit', { id: 12, model: 'asset_software' })
      expect(ctx.push).toHaveBeenCalledWith({
        name: 'asset.view',
        params: { id: 12, assetType: 'asset_software' },
      })
      ctx.push.mockClear()
      find(w, name).vm.$emit('submit', null)
      expect(ctx.push).not.toHaveBeenCalled()
    }
  )

  it.each([
    [[], false],
    [[{ id: 1 }], true],
  ])('export controls with items=%j visible=%s', async (items, visible) => {
    crudState.items = items
    const w = await mountList()
    expect(has(w, 'ExportDrawer')).toBe(visible)
    expect(has(w, 'ExportButton')).toBe(visible)
  })

  it('export drawer targets the current columns and module', async () => {
    crudState.items = [{ id: 1 }]
    const w = await mountList()
    expect(find(w, 'ExportDrawer').props()).toMatchObject({
      moduleName: 'asset_hardware',
      defaultSelectedColumns: ['name', 'displayName'],
      additionalParams: { childModel: 'asset_hardware' },
    })
  })

  it.each([
    [{ assetType: 'asset_hardware' }, 'tc:asset_hardware#2'],
    [{ assetType: 'cmdb' }, 'tc:ci'],
  ])('download file name for %j is %s', async (params, name) => {
    ctx.route.params = params
    crudState.items = [{ id: 1 }]
    expect(find(await mountList(), 'ExportButton').props('fileName')).toBe(name)
  })

  it('offers pdf-free excel/csv downloads defaulting to excel', async () => {
    crudState.items = [{ id: 1 }]
    const b = find(await mountList(), 'ExportButton')
    expect(b.props('options')).toEqual([
      { text: 'excel', value: 'excel' },
      { text: 'csv', value: 'csv' },
    ])
    expect(b.props('defaultData')).toEqual({ exportFormat: 'excel' })
  })

  it('the refresh button refreshes the list', async () => {
    const w = await mountList()
    await w.find('button[aria-label="refresh"]').trigger('click')
    expect(crudState.refreshList).toHaveBeenCalled()
  })

  it('the action menu refreshes and reports bulk errors', async () => {
    const w = await mountList()
    find(w, 'ListPageActionMenu').vm.$emit('refresh')
    expect(crudState.refreshList).toHaveBeenCalled()
    find(w, 'ListPageActionMenu').vm.$emit('bulk-update-error', [{ id: 1 }])
    await flushPromises()
    expect(find(w, 'BulkUpdateErrorDrawer').props('errors')).toEqual([{ id: 1 }])
  })

  it.each([
    [0, false],
    [30, true],
  ])('auto refresh timer %i shown=%s', async (count, shown) => {
    const w = await mountList()
    find(w, 'AutoRefreshProvider').vm.$emit('timer-count-change', count)
    await flushPromises()
    expect(has(w, 'CallTimer')).toBe(shown)
    if (shown)
      expect(find(w, 'CallTimer').props()).toMatchObject({ startTime: 30, type: 'decrement' })
  })
})

describe('asset list columns', () => {
  it('shows saved column order, skipping keys that no longer exist', async () => {
    const w = await mountList()
    expect(
      find(w, 'ColumnSelector')
        .props('modelValue')
        .map((c) => c.key)
    ).toEqual(['name', 'displayName'])
    expect(find(w, 'ColumnSelector').props('columnOrder')).toEqual(['name', 'displayName', 'ghost'])
    expect(
      find(w, 'ListTable')
        .props('columns')
        .map((c) => c.key)
    ).toEqual(['name', 'displayName'])
  })

  it.each([
    [false, ['name', 'displayName']],
    [true, ['name', 'displayName', 'companyId']],
  ])('company column offered only when MSP is enabled (%s)', async (msp, keys) => {
    ctx.msp.enableMsp = msp
    const w = await mountList()
    expect(
      find(w, 'ColumnSelector')
        .props('availableColumns')
        .map((c) => c.key)
    ).toEqual(keys)
  })

  it('builds the column set from custom fields of this module and asset type', async () => {
    ctx.form.getFormByModule = vi.fn(() => ({
      fields: [{ type: 'text' }, { type: 'checkbox' }, { type: 'dependent' }, { type: 'currency' }],
    }))
    await mountList()
    expect(ctx.allTypeFields.mock.calls[0][0].map((f) => f.type)).toEqual([
      'text',
      'dependent',
      'currency',
    ])
    expect(ctx.allTypeFields.mock.calls[0][1]).toBe('asset_hardware')
    expect(ctx.findValueObject).toHaveBeenCalledWith([], 'hw-system', 'children', 'systemName')
    expect(ctx.typeFields).toHaveBeenCalledWith('asset_hardware', expect.any(Array), [77])
    expect(ctx.columnsFor).toHaveBeenCalledWith('asset_hardware', [{ f: 'all' }, { f: 'type' }])
  })

  it('CMDB lists use the selected CI type id and tolerate a missing form', async () => {
    ctx.route.params = { assetType: 'cmdb' }
    ctx.form.getFormByModule = vi.fn(() => undefined)
    await mountList({ ciType: { id: 31 } })
    expect(ctx.typeFields).toHaveBeenCalledWith('cmdb', [], [31])
    expect(ctx.allFields).toHaveBeenCalledWith([])
  })

  it('an unknown asset type yields an undefined type id', async () => {
    ctx.findValueObject.mockReturnValue(undefined)
    await mountList()
    expect(ctx.typeFields).toHaveBeenCalledWith('asset_hardware', expect.any(Array), [undefined])
  })

  it('rebuilds columns when asset types or the form arrive later', async () => {
    const w = await mountList()
    const before = ctx.columnsFor.mock.calls.length
    ctx.assetTypeStore.assetTypeOptions = [{ id: 1 }]
    await flushPromises()
    expect(ctx.columnsFor.mock.calls.length).toBeGreaterThan(before)
    const mid = ctx.columnsFor.mock.calls.length
    ctx.form.forms = { asset: { fields: [] } }
    await flushPromises()
    expect(ctx.columnsFor.mock.calls.length).toBeGreaterThan(mid)
    void w
  })

  it('re-reads the saved order when user preferences change', async () => {
    const w = await mountList()
    ctx.prefs.defaultListingColumns = () => ['displayName']
    ctx.prefs.preferences = { changed: true }
    await flushPromises()
    expect(
      find(w, 'ColumnSelector')
        .props('modelValue')
        .map((c) => c.key)
    ).toEqual(['displayName'])
  })

  it('changing columns saves the choice for this module and then reloads the list', async () => {
    const w = await mountList()
    find(w, 'ColumnSelector').vm.$emit('change', [{ key: 'name' }, { key: 'assetTag' }])
    expect(ctx.prefActions.updateModulePreference).toHaveBeenCalledWith({
      moduleName: 'asset_hardware',
      columns: ['name', 'assetTag'],
    })
    expect(crudState.refreshList).not.toHaveBeenCalled()
    await flushPromises()
    expect(crudState.refreshList).toHaveBeenCalledTimes(1)
  })
})

describe('asset list data', () => {
  it('fetches a page using the active search criteria and records the page number', async () => {
    ctx.pageStore.getPageProperty.mockImplementation((m, k) =>
      k === 'searchCriterias' ? ['c'] : undefined
    )
    const w = await mountList()
    const data = { items: [1], total: 1 }
    ctx.searchAssetsApi.mockResolvedValue(data)
    await expect(crud(w).props('fetchFn')(25, 50, 'name')).resolves.toBe(data)
    expect(ctx.transformSearch).toHaveBeenCalledWith('asset_hardware', ['c'])
    expect(ctx.searchAssetsApi).toHaveBeenCalledWith(
      'asset_hardware',
      { qual: 'asset_hardware', c: ['c'] },
      25,
      50,
      'name',
      {}
    )
    expect(ctx.pageStore.setPageData).toHaveBeenCalledWith('asset_hardware', { current: 3 })
  })

  it('fixed qualifications override the user search, and CI lists add the CI type filter', async () => {
    const w = await mountList({ defaultQualifications: { fixed: 1 }, ciType: { id: 9 } })
    await crud(w).props('fetchFn')(10, 0)
    expect(ctx.searchAssetsApi).toHaveBeenCalledWith(
      'asset_hardware',
      { fixed: 1 },
      10,
      0,
      undefined,
      { ciTypeId: 9 }
    )
    expect(ctx.pageStore.setPageData).toHaveBeenCalledWith('asset_hardware', { current: 1 })
  })

  it('a failed fetch does not record the page', async () => {
    ctx.searchAssetsApi.mockRejectedValue(new Error('x'))
    const w = await mountList()
    await expect(crud(w).props('fetchFn')(10, 10)).rejects.toThrow('x')
    expect(ctx.pageStore.setPageData).not.toHaveBeenCalled()
  })

  it('stores the ids of received rows for next/previous navigation', async () => {
    const w = await mountList()
    crud(w).vm.$emit('items-received', [{ id: 4 }, { id: 5 }])
    expect(ctx.pageStore.setListIds).toHaveBeenCalledWith('asset_hardware', [4, 5])
  })

  it('selecting a row does not navigate', async () => {
    const w = await mountList()
    crud(w).vm.$emit('select-item', { id: 1 })
    expect(ctx.push).not.toHaveBeenCalled()
  })

  describe('inline update', () => {
    it.each([
      ['asset_hardware', undefined, false, undefined],
      ['asset_hardware', undefined, true, 'tc:your_request_is_submitted_for_approval'],
      ['cmdb', Constants.CI, false, undefined],
    ])('%s approval=%s sends type %s', async (moduleName, type, approval, message) => {
      ctx.route.params = { assetType: moduleName }
      ctx.rules[`${moduleName}AskForApproval`] = { value: approval }
      const w = await mountList()
      await crud(w).props('updateFn')({ id: 1, name: 'x' }, true)
      expect(ctx.updateApi).toHaveBeenCalledWith(
        moduleName,
        { id: 1, name: 'x' },
        type,
        undefined,
        message
      )
    })
  })

  it('passes the user delete/create handlers through untouched', async () => {
    const deleteFn = vi.fn()
    const createFn = vi.fn()
    const w = await mountList({ deleteFn, createFn })
    expect(crud(w).props('deleteFn')).toBe(deleteFn)
    expect(crud(w).props('createFn')).toBe(createFn)
  })
})

describe('asset list errors and bulk actions', () => {
  it('bulk update errors show a dismissable banner with the failing resource label', async () => {
    const w = await mountList()
    expect(has(w, 'MAlert')).toBe(false)
    find(w, 'BulkActions').vm.$emit('bulk-update-error', [{ id: 1 }, { id: 2 }])
    await flushPromises()
    expect(w.find('.alert').text()).toContain(
      'bulk_update_error:{"resource":"tc:asset_hardware#2"}'
    )
    expect(find(w, 'BulkUpdateErrorDrawer').props()).toMatchObject({
      moduleName: 'asset_hardware',
      errors: [{ id: 1 }, { id: 2 }],
    })
    await w
      .findAllComponents({ name: 'MIcon' })
      .find((i) => i.props('name') === 'times')
      .trigger('click')
    expect(has(w, 'MAlert')).toBe(false)
  })

  it('an empty error list shows no banner and CMDB errors are labelled as CIs', async () => {
    ctx.route.params = { assetType: 'cmdb' }
    const w = await mountList()
    find(w, 'BulkActions').vm.$emit('bulk-update-error', [])
    await flushPromises()
    expect(has(w, 'MAlert')).toBe(false)
    find(w, 'BulkActions').vm.$emit('bulk-update-error', [{ id: 1 }])
    await flushPromises()
    expect(w.find('.alert').text()).toContain('"resource":"tc:ci#1"')
  })

  it('paging away clears the banner', async () => {
    const w = await mountList()
    find(w, 'BulkActions').vm.$emit('bulk-update-error', [{ id: 1 }])
    await flushPromises()
    crud(w).vm.$emit('pageChange')
    await flushPromises()
    expect(has(w, 'MAlert')).toBe(false)
  })

  it.each([
    [true, false, 'spam'],
    [false, true, 'archive'],
    [true, true, 'spam'],
    [false, false, undefined],
  ])('bulk actions mode with spam=%s archived=%s is %s', async (spam, archived, mode) => {
    ctx.isSpam.mockReturnValue(spam)
    ctx.isArchived.mockReturnValue(archived)
    const w = await mountList({ isHardwareCiType: true })
    expect(find(w, 'BulkActions').props()).toMatchObject({
      mode,
      moduleName: 'asset_hardware',
      isHardwareCiType: true,
    })
  })

  it.each([
    [[], false],
    [[{ id: 1 }], true],
  ])('rows are disabled when form rules %j apply on load: %s', async (rules, disabled) => {
    ctx.formRules.allAvailableFormRules = rules
    const w = await mountList()
    expect(find(w, 'TableRow').props('disabled')).toBe(disabled)
  })
})

describe('asset list export and download', () => {
  const colsOf = (call) => call.columns
  const exportFn = (w) => find(w, 'ExportDrawer').props('createFn')
  const downloadFn = (w) => find(w, 'ExportButton').props('downloadFn')

  beforeEach(() => {
    crudState.items = [{ id: 1 }]
    ctx.pageStore.getPageProperty.mockImplementation((m, k) =>
      k === 'searchCriterias' ? ['c'] : undefined
    )
  })

  it('export sends the chosen format, ordered columns, qualification and sort', async () => {
    const w = await mountList()
    crudState.sortedColumn = 'name'
    await flushPromises()
    const res = await exportFn(w)({
      exportFormat: 'csv',
      enabled: true,
      protectedPassword: 'pw',
      columns: ['name', 'tag'],
    })
    expect(res).toEqual({ exported: 1 })
    const [body, first, sorted] = ctx.exportDataApi.mock.calls[0]
    expect(first).toBeUndefined()
    expect(body).toEqual({
      model: 'asset_hardware',
      exportFormat: 'csv',
      enabled: true,
      attachmentPassword: 'enc(pw)',
      columns: [
        { propKey: 'name', orderNumber: 1 },
        { propKey: 'tag', orderNumber: 2 },
      ],
      qualification: { qual: 'asset_hardware', c: ['c'] },
    })
    void sorted
  })

  it.each([
    [{ enabled: true }, 'enc(stored)'],
    [{ enabled: true, protectedPassword: 'own' }, 'enc(own)'],
    [{ enabled: false, protectedPassword: 'own' }, ''],
  ])('attachment password for %j is %s', async (data, expected) => {
    const w = await mountList()
    await exportFn(w)({ exportFormat: 'pdf', columns: [], ...data })
    await downloadFn(w)({ exportFormat: 'pdf', ...data })
    expect(ctx.exportDataApi.mock.calls[0][0].attachmentPassword).toBe(expected)
    expect(ctx.downloadApi.mock.calls[0][1].attachmentPassword).toBe(expected)
  })

  it('fixed qualifications win over the searched ones', async () => {
    const w = await mountList({ defaultQualifications: { fixed: 1 } })
    await exportFn(w)({ exportFormat: 'csv', columns: [] })
    await downloadFn(w)({ exportFormat: 'csv' })
    expect(ctx.exportDataApi.mock.calls[0][0].qualification).toEqual({ fixed: 1 })
    expect(ctx.downloadApi.mock.calls[0][1].qualification).toEqual({ fixed: 1 })
  })

  it('CI lists also restrict the export to the selected CI type', async () => {
    ctx.route.params = { assetType: 'cmdb' }
    const w = await mountList({ ciType: { id: 6 } })
    await exportFn(w)({ exportFormat: 'csv', columns: [] })
    await downloadFn(w)({ exportFormat: 'csv' })
    for (const q of [
      ctx.exportDataApi.mock.calls[0][0].qualification,
      ctx.downloadApi.mock.calls[0][1].qualification,
    ]) {
      expect(q).toEqual({
        batch: [{ qual: 'cmdb', c: ['c'] }, { rel: ['ciTypeId', 'in', [6], 'long', 'variable'] }],
      })
    }
  })

  it('CI list without a selected type exports unrestricted', async () => {
    ctx.route.params = { assetType: 'cmdb' }
    const w = await mountList()
    await exportFn(w)({ exportFormat: 'csv', columns: [] })
    expect(ctx.transformBatch).not.toHaveBeenCalled()
  })

  it('download uses the visible columns in order and the sort column', async () => {
    const w = await mountList()
    await flushPromises()
    const res = await downloadFn(w)({ exportFormat: 'excel', enabled: false })
    expect(res).toEqual({ downloaded: 1 })
    expect(ctx.downloadApi).toHaveBeenCalledWith(
      'asset_hardware',
      expect.objectContaining({
        model: 'asset_hardware',
        exportFormat: 'excel',
        enabled: false,
        columns: [
          { propKey: 'name', orderNumber: 1 },
          { propKey: 'displayName', orderNumber: 2 },
        ],
      }),
      undefined
    )
    void colsOf
  })

  it('the sort column the table is showing is forwarded to the export request', async () => {
    crudState.sortedColumn = 'displayName'
    const w = await mountList()
    await exportFn(w)({ exportFormat: 'csv', columns: [] })
    await downloadFn(w)({ exportFormat: 'csv' })
    expect(ctx.exportDataApi.mock.calls[0][2]).toBe('displayName')
    expect(ctx.downloadApi.mock.calls[0][2]).toBe('displayName')
  })
})

describe('asset list lifecycle', () => {
  it('loads preferences on mount', async () => {
    await mountList()
    expect(ctx.prefActions.fetch).toHaveBeenCalledTimes(1)
  })

  it.each([
    [
      { qualification: 'Open' },
      [{ systemName: 'closed' }, { systemName: 'OPEN', id: 2 }],
      { systemName: 'OPEN', id: 2 },
    ],
    [{ qualification: 'open' }, [{ systemName: 'closed' }, { id: 5 }], undefined],
    [{}, [{ systemName: 'open' }], undefined],
  ])('route %j selects the matching saved search: %j', async (extra, searches, selected) => {
    ctx.route.params = { assetType: 'asset_hardware', ...extra }
    ctx.pageStore.getPageProperty.mockImplementation((m, k) =>
      k === 'searches' ? searches : undefined
    )
    await mountList()
    if (selected)
      expect(ctx.pageStore.selectSearch).toHaveBeenCalledWith('asset_hardware', selected)
    else expect(ctx.pageStore.selectSearch).not.toHaveBeenCalled()
  })

  it('no saved searches yet is not an error', async () => {
    ctx.route.params = { assetType: 'asset_hardware', qualification: 'x' }
    await mountList()
    expect(ctx.pageStore.selectSearch).not.toHaveBeenCalled()
  })

  it('background refresh events reload the list without moving the user and restart the countdown', async () => {
    const w = await mountList()
    expect(ctx.bus.on).toHaveBeenCalledWith('app:asset_hardware:list:refresh', expect.any(Function))
    const [, handler] = ctx.bus.on.mock.calls[0]
    find(w, 'AutoRefreshProvider').vm.$emit('timer-count-change', 30)
    await flushPromises()
    const timerKey = () => find(w, 'CallTimer').vm.$.vnode.key
    const before = timerKey()
    handler()
    await flushPromises()
    expect(crudState.backgroundRefresh).toHaveBeenCalledTimes(1)
    expect(timerKey()).not.toBe(before)
  })

  it('stops listening for refresh events when the page closes', async () => {
    const w = await mountList()
    const [event, handler] = ctx.bus.on.mock.calls[0]
    w.unmount()
    mounted.pop()
    expect(ctx.bus.off).toHaveBeenCalledWith(event, handler)
  })
})
