import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { camelize, defineComponent, h, nextTick } from 'vue'
import constants from '@/constants'

const mocks = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    assetForm: ref({ fields: [] }),
    assetTypeOptions: ref([]),
    defaultCols: ref(() => []),
    isPortalLogin: ref(false),
    getAssetsApi: vi.fn(),
    updateAssetsApi: vi.fn(),
    searchAssetsApi: vi.fn(),
    getModuleRoute: vi.fn(),
    transformCriterias: vi.fn(),
    fixedSearchParams: vi.fn(),
    flattenFields: vi.fn(),
    customFieldsForAllAssetType: vi.fn(),
    customFieldForAssetType: vi.fn(),
    findValueObject: vi.fn(),
    getAvailableColumnsForTable: vi.fn(),
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k, n) => (k === undefined ? undefined : n === undefined ? k : `${k}:${n}`),
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (...a) => mocks.getModuleRoute(...a) }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: mocks.isPortalLogin }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ defaultListingColumns: mocks.defaultCols }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ assetForm: mocks.assetForm }),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({ assetTypeOptions: mocks.assetTypeOptions }),
}))
vi.mock('@/modules/asset-management/api/asset-movement-api.js', () => ({
  getAssetsApi: (...a) => mocks.getAssetsApi(...a),
  updateAssetsApi: (...a) => mocks.updateAssetsApi(...a),
}))
vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: (...a) => mocks.searchAssetsApi(...a),
}))
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: (...a) => mocks.transformCriterias(...a),
}))
vi.mock('@/components/search/sources', () => ({
  assetMovementAssetSelectionFixedSearchParams: (...a) => mocks.fixedSearchParams(...a),
}))
vi.mock('@/modules/asset/helpers/table-columns', () => ({
  getAvailableColumnsForTable: (...a) => mocks.getAvailableColumnsForTable(...a),
}))
vi.mock('@data/form', () => ({ flattenFields: (...a) => mocks.flattenFields(...a) }))
vi.mock('@/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: (...a) => mocks.customFieldsForAllAssetType(...a),
  customFieldForAssetType: (...a) => mocks.customFieldForAssetType(...a),
}))
vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { asset_hardware: 'hardware' },
}))
vi.mock('@data/recursive', () => ({ findValueObject: (...a) => mocks.findValueObject(...a) }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/bytes', () => ({ default: (v, unit) => `bytes:${v}:${unit}` }))

import AssetList from '../../../components/asset-movement/asset-list.vue'

// Reflects every attr (camelised) into JSON so tests can assert what the parent bound.
const echo = (name) =>
  defineComponent({
    name,
    inheritAttrs: false,
    render() {
      const attrs = Object.fromEntries(
        Object.entries(this.$attrs).map(([k, v]) => [camelize(k), v])
      )
      return h(
        'div',
        { 'data-name': name, 'data-props': JSON.stringify(attrs) },
        this.$slots.default?.()
      )
    },
  })

const crud = {}
const resetCrud = () =>
  Object.assign(crud, {
    only: undefined,
    item: {},
    remove: vi.fn(),
    refreshList: vi.fn(),
    refresh: vi.fn(),
  })

// Renders every slot the parent supplies; `crud.only` limits it to one to keep cell tests cheap.
const CrudStub = defineComponent({
  name: 'FlotoCrudContainer',
  inheritAttrs: false,
  props: {
    asTable: Boolean,
    prependNewItem: Boolean,
    scrollable: Boolean,
    selectable: Boolean,
    showNoData: Boolean,
    fetchFn: Function,
    deleteFn: Function,
    columns: Array,
  },
  emits: ['selection-change'],
  setup(props, { slots, expose }) {
    expose({ refresh: (...a) => crud.refresh(...a) })
    return () =>
      h(
        'div',
        { class: 'crud' },
        Object.keys(slots)
          .filter((name) => (crud.only ? name === crud.only : true))
          // The real container renders the actions cell only when that column exists.
          .filter(
            (name) =>
              name !== 'actions' || crud.only || props.columns.some((c) => c.key === 'actions')
          )
          .map((name) =>
            h(
              'div',
              { 'data-slot': name },
              slots[name]({
                item: crud.item,
                remove: crud.remove,
                refreshList: crud.refreshList,
              })
            )
          )
      )
  },
})

const echoed = [
  'ResourceListTitle',
  'FlotoSearchBar',
  'FlotoAssetTypePicker',
  'FlotoStatusPicker',
  'AssetConditionPicker',
  'AssetMovementRepairTypePicker',
  'AssetPickerDrawer',
  'FlotoUserDrawer',
  'FlotoImpactPicker',
  'FlotoTechnicianPicker',
  'FlotoRequesterPicker',
  'FlotoTechnicianGroupPicker',
  'FlotoLocationPicker',
  'FlotoDepartmentPicker',
  'FlotoCategoryPicker',
  'FlotoDropdownPicker',
  'CompanyPicker',
  'ManufacturerPicker',
  'HertzPicker',
  'AssetGroupPicker',
  'ListTableCustomFieldValue',
  'AssetEditDrawer',
  'FlotoDeleteBtn',
]

const stubs = () => ({
  ...Object.fromEntries(echoed.map((n) => [n, echo(n)])),
  FlotoCrudContainer: CrudStub,
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MTooltip: {
    template: '<div class="tip"><slot name="trigger" /><i class="tip-body"><slot /></i></div>',
  },
})

const mounted = []
const mountList = (props = {}, { item, slots } = {}) => {
  if (item) crud.item = item
  const wrapper = mount(AssetList, {
    props: { resource: { id: 1, movementType: 'send_to_repair', status: 'pending' }, ...props },
    slots,
    global: { stubs: stubs() },
  })
  mounted.push(wrapper)
  return wrapper
}

const slotEl = (wrapper, name) => wrapper.find(`[data-slot="${name}"]`)
const propsOf = (scope, name) =>
  JSON.parse(scope.find(`[data-name="${name}"]`).attributes('data-props'))
const container = (wrapper) => wrapper.findComponent(CrudStub)
const columnsOf = (wrapper) => container(wrapper).props('columns')
const colKeys = (wrapper) => columnsOf(wrapper).map((c) => c.key)

beforeEach(() => {
  vi.clearAllMocks()
  resetCrud()
  mocks.assetForm.value = { fields: [] }
  mocks.assetTypeOptions.value = []
  mocks.defaultCols.value = () => []
  mocks.isPortalLogin.value = false
  mocks.getAssetsApi.mockResolvedValue({ items: [], total: 0 })
  mocks.updateAssetsApi.mockResolvedValue({ updated: true })
  mocks.searchAssetsApi.mockResolvedValue({ items: [], total: 0 })
  mocks.getModuleRoute.mockImplementation((mod, route, opts) => ({
    name: `${mod}.${route}`,
    ...(opts || {}),
  }))
  mocks.transformCriterias.mockImplementation((mod, quals) => ({ module: mod, quals }))
  mocks.fixedSearchParams.mockReturnValue([
    { key: 'a', supportedIn: ['asset_transfer', 'send_to_repair'] },
    { key: 'b', supportedIn: ['send_to_repair'] },
    { key: 'c', supportedIn: ['asset_transfer'] },
  ])
  mocks.flattenFields.mockImplementation((fields) => fields)
  mocks.customFieldsForAllAssetType.mockReturnValue([])
  mocks.customFieldForAssetType.mockReturnValue([])
  mocks.findValueObject.mockReturnValue(undefined)
  mocks.getAvailableColumnsForTable.mockReturnValue([])
})

afterEach(() => {
  // Shared module-level refs would otherwise keep re-rendering earlier lists.
  mounted.splice(0).forEach((w) => w.unmount())
})

const BASE = [
  'name',
  'displayName',
  'assetTypeId',
  'statusId',
  'barCode',
  'assetCondition',
  'inWarranty',
  'remarks',
  'referenceNumber',
  'expectedDate',
]
const REPAIR = {
  resource: { id: 1, movementType: 'return_from_repair', status: 'pending' },
}

describe('static columns', () => {
  it('defaults hiddenColumns to just the actions column, which hides nothing here', () => {
    expect(colKeys(mountList())).toEqual(BASE)
  })

  it.each([
    ['assetTypeId'],
    ['statusId'],
    ['barCode'],
    ['assetCondition'],
    ['inWarranty'],
    ['remarks'],
    ['referenceNumber'],
    ['expectedDate'],
  ])('hiding %s removes only that column', (hidden) => {
    expect(colKeys(mountList({ hiddenColumns: [hidden] }))).toEqual(
      BASE.filter((k) => k !== hidden)
    )
  })

  it.each([['name'], ['displayName']])('%s can never be hidden', (key) => {
    expect(colKeys(mountList({ hiddenColumns: [key] }))).toContain(key)
  })

  it.each([
    ['no resource', { resource: undefined }],
    ['send_to_repair', { resource: { id: 1, movementType: 'send_to_repair' } }],
    ['asset_transfer', { resource: { id: 1, movementType: 'asset_transfer' } }],
  ])('repair-only columns are absent for %s', (_, props) => {
    const keys = colKeys(mountList(props))
    ;['movementDate', 'repairType', 'warrantyCovered', 'replaced', 'replaceBy'].forEach((k) =>
      expect(keys).not.toContain(k)
    )
  })

  it('return_from_repair inserts the repair columns between remarks and reference number', () => {
    expect(colKeys(mountList(REPAIR))).toEqual([
      'name',
      'displayName',
      'assetTypeId',
      'statusId',
      'barCode',
      'assetCondition',
      'inWarranty',
      'remarks',
      'movementDate',
      'repairType',
      'warrantyCovered',
      'replaced',
      'replaceBy',
      'referenceNumber',
      'expectedDate',
    ])
  })

  it.each([['repairType'], ['warrantyCovered'], ['replaced'], ['replaceBy']])(
    'return_from_repair still lets %s be hidden',
    (hidden) => {
      expect(colKeys(mountList({ ...REPAIR, hiddenColumns: [hidden] }))).not.toContain(hidden)
    }
  )

  it('keeps movementDate for return_from_repair even when other repair columns are hidden', () => {
    const keys = colKeys(
      mountList({
        ...REPAIR,
        hiddenColumns: ['repairType', 'warrantyCovered', 'replaced', 'replaceBy'],
      })
    )
    expect(keys).toContain('movementDate')
  })

  it.each([
    [true, true],
    [false, false],
  ])('hasActions=%s -> actions column last: %s', (hasActions, present) => {
    const cols = columnsOf(mountList({ hasActions }))
    expect(cols.some((c) => c.key === 'actions')).toBe(present)
    if (present) expect(cols[cols.length - 1]).toMatchObject({ key: 'actions', width: '120px' })
  })
})

describe('preference columns', () => {
  const prefer = (keys, available) => {
    mocks.defaultCols.value = vi.fn(() => keys)
    mocks.getAvailableColumnsForTable.mockReturnValue(available)
  }

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['empty', []],
  ])('adds nothing when saved preferences are %s', (_, keys) => {
    mocks.defaultCols.value = vi.fn(() => keys)
    const wrapper = mountList({ moduleName: constants.ASSET_HARDWARE })
    expect(colKeys(wrapper)).toEqual(BASE)
    expect(mocks.getAvailableColumnsForTable).not.toHaveBeenCalled()
  })

  it('does not read preferences at all without a module name', () => {
    prefer(['agentName'], [{ key: 'agentName' }])
    const wrapper = mountList()
    expect(mocks.defaultCols.value).not.toHaveBeenCalled()
    expect(colKeys(wrapper)).toEqual(BASE)
  })

  it('builds the catalogue from supported custom field types and the asset type', () => {
    const types = [
      'text',
      'radio',
      'dropdown',
      'dependent',
      'datetime',
      'number',
      'url',
      'currency',
    ]
    const fields = [...types, 'checkbox', 'textarea', 'file'].map((type, id) => ({ type, id }))
    prefer(['agentName'], [{ key: 'agentName' }])
    mocks.assetForm.value = { fields }
    mocks.assetTypeOptions.value = [{ id: 1 }]
    mocks.findValueObject.mockReturnValue({ id: 33 })
    mocks.customFieldsForAllAssetType.mockReturnValue([{ key: '1' }])
    mocks.customFieldForAssetType.mockReturnValue([{ key: '2' }])
    mountList({ moduleName: constants.ASSET_HARDWARE })

    const supported = fields.filter((f) => types.includes(f.type))
    expect(mocks.defaultCols.value).toHaveBeenCalledWith(constants.ASSET_HARDWARE)
    expect(mocks.customFieldsForAllAssetType).toHaveBeenCalledWith(
      supported,
      constants.ASSET_HARDWARE
    )
    expect(mocks.findValueObject).toHaveBeenCalledWith(
      mocks.assetTypeOptions.value,
      'hardware',
      'children',
      'systemName'
    )
    expect(mocks.customFieldForAssetType).toHaveBeenCalledWith(
      constants.ASSET_HARDWARE,
      supported,
      [33]
    )
    expect(mocks.getAvailableColumnsForTable).toHaveBeenCalledWith(constants.ASSET_HARDWARE, [
      { key: '1' },
      { key: '2' },
    ])
  })

  it.each([
    ['no form', null],
    ['a form without fields', {}],
  ])('survives %s and an unresolved asset type', (_, form) => {
    prefer(['agentName'], [])
    mocks.assetForm.value = form
    mountList({ moduleName: constants.ASSET_HARDWARE })
    expect(mocks.flattenFields).toHaveBeenCalledWith([])
    expect(mocks.customFieldForAssetType).toHaveBeenCalledWith(
      constants.ASSET_HARDWARE,
      [],
      [undefined]
    )
  })

  it('keeps saved order, drops unknown keys, and applies the 100px default min width', () => {
    prefer(
      ['hostName', 'unknown', 'agentName'],
      [
        { key: 'agentName', name: 'Agent' },
        { key: 'hostName', name: 'Host', minWidth: '80px' },
      ]
    )
    const cols = columnsOf(mountList({ moduleName: constants.ASSET_HARDWARE }))
    const extra = cols.slice(BASE.length)
    expect(extra.map((c) => c.key)).toEqual(['hostName', 'agentName'])
    expect(extra.map((c) => c.minWidth)).toEqual(['80px', '100px'])
  })

  it.each([
    ['exact static key', 'statusId'],
    ['different casing of a static key', 'barcode'],
    ['id column', 'name'],
    ['CI id column in any casing', 'ciName'],
  ])('does not duplicate a column already shown: %s', (_, key) => {
    prefer([key], [{ key, name: key }])
    expect(colKeys(mountList({ moduleName: constants.ASSET_HARDWARE }))).toEqual(BASE)
  })

  it('still shows a preferred column that the movement type hid statically', () => {
    prefer(['barCode'], [{ key: 'barCode', name: 'Barcode' }])
    const keys = colKeys(
      mountList({ moduleName: constants.ASSET_HARDWARE, hiddenColumns: ['barCode'] })
    )
    expect(keys).toContain('barCode')
  })

  it('puts preferred columns ahead of the actions column', () => {
    prefer(['agentName'], [{ key: 'agentName', name: 'Agent' }])
    const keys = colKeys(mountList({ moduleName: constants.ASSET_HARDWARE, hasActions: true }))
    expect(keys.slice(-2)).toEqual(['agentName', 'actions'])
  })

  it('renders numeric custom-field preference columns through the custom value cell', () => {
    prefer(['501'], [{ key: '501', name: 'Custom' }])
    const item = { id: 1, 501: 'v' }
    const wrapper = mountList({ moduleName: constants.ASSET_HARDWARE }, { item })
    expect(propsOf(slotEl(wrapper, '501'), 'ListTableCustomFieldValue')).toMatchObject({
      moduleName: constants.ASSET_HARDWARE,
      column: { key: '501' },
      item,
    })
  })

  it.each([
    ['asset form', (m) => (m.assetForm.value = { fields: [{ type: 'text' }] })],
    ['asset types', (m) => (m.assetTypeOptions.value = [{ id: 2 }])],
    ['saved columns', (m) => (m.defaultCols.value = vi.fn(() => ['agentName']))],
  ])('recomputes columns when the %s arrive after mount', async (_, change) => {
    const wrapper = mountList({ moduleName: constants.ASSET_HARDWARE })
    expect(colKeys(wrapper)).toEqual(BASE)
    mocks.getAvailableColumnsForTable.mockReturnValue([{ key: 'agentName', name: 'Agent' }])
    mocks.defaultCols.value = vi.fn(() => ['agentName'])
    await nextTick()
    change(mocks)
    await nextTick()
    expect(colKeys(wrapper)).toContain('agentName')
  })
})

describe('container wiring', () => {
  it('configures the table container', () => {
    const wrapper = mountList({ scrollable: true, selectable: true, showNoData: true })
    expect(container(wrapper).props()).toMatchObject({
      asTable: true,
      prependNewItem: true,
      scrollable: true,
      selectable: true,
      showNoData: true,
    })
  })

  it('re-emits selection-change with its payload', () => {
    const wrapper = mountList()
    container(wrapper).vm.$emit('selection-change', [{ id: 2 }])
    expect(wrapper.emitted('selection-change')).toEqual([[[{ id: 2 }]]])
  })

  it('refresh() delegates to the container', () => {
    mountList().vm.refresh()
    expect(crud.refresh).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['without a search flag', { moduleName: 'asset_hardware' }],
    ['without a module name', { searchable: true }],
  ])('has no search bar %s', (_, props) => {
    expect(slotEl(mountList(props), 'add-controls').exists()).toBe(false)
  })

  it('offers a search bar scoped to the module when searchable', () => {
    const wrapper = mountList({ searchable: true, moduleName: constants.ASSET_HARDWARE })
    expect(propsOf(wrapper, 'FlotoSearchBar')).toMatchObject({
      moduleName: constants.ASSET_HARDWARE,
      allowSaveSearch: false,
      persistCriteria: false,
      allowKeywords: false,
    })
  })

  it.each([
    ['send_to_repair', ['a', 'b']],
    ['asset_transfer', ['a', 'c']],
    ['return_from_repair', []],
  ])('limits the extra search filters to those supported by %s', (movementType, keys) => {
    const wrapper = mountList({
      searchable: true,
      moduleName: constants.ASSET_HARDWARE,
      resource: { id: 1, movementType },
    })
    expect(propsOf(wrapper, 'FlotoSearchBar').additionSearchParams.map((p) => p.key)).toEqual(keys)
  })

  it('applies searched criteria, refreshes the list and sends them on the next fetch', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [] })
    const wrapper = mountList({ searchable: true, moduleName: constants.ASSET_HARDWARE, fetchFn })
    const criteria = { module: 'x', quals: [{ paramName: 'name' }] }
    wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', criteria)
    expect(crud.refreshList).toHaveBeenCalledTimes(1)
    await container(wrapper).props('fetchFn')(10, 0)
    expect(fetchFn.mock.calls[0][1]).toEqual(criteria)
  })
})

describe('fetching', () => {
  const fetchOf = (wrapper) => container(wrapper).props('fetchFn')

  it('without a host fetchFn loads the movement assets for the resource id', async () => {
    const wrapper = mountList({ resourceId: 77, isApproval: true })
    await fetchOf(wrapper)(10, 0)
    expect(mocks.getAssetsApi).toHaveBeenCalledWith(77, true)
  })

  it('defaults isApproval to false', async () => {
    await fetchOf(mountList({ resourceId: 5 }))(10, 0)
    expect(mocks.getAssetsApi).toHaveBeenCalledWith(5, false)
  })

  it('seeds the criteria from the module and starts empty without one', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [] })
    await fetchOf(mountList({ moduleName: constants.ASSET_HARDWARE, fetchFn }))(10, 0)
    expect(fetchFn.mock.calls[0][1]).toEqual({ module: constants.ASSET_HARDWARE, quals: [] })

    fetchFn.mockClear()
    await fetchOf(mountList({ fetchFn }))(10, 0)
    expect(fetchFn.mock.calls[0][1]).toEqual({})
  })

  it.each([
    ['nothing', {}, {}],
    ['excluded ids', { excludedIds: [1, 2] }, { excludedIds: [1, 2] }],
    ['ids', { ids: [3] }, { ids: [3] }],
    ['both', { excludedIds: [1], ids: [3] }, { excludedIds: [1], ids: [3] }],
  ])('host fetchFn gets filters for %s', async (_, props, filters) => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [] })
    await fetchOf(mountList({ fetchFn, ...props }))(15, 30)
    expect(fetchFn).toHaveBeenCalledWith(filters, expect.anything(), 15, 30)
  })

  it('flattens nested asset payloads on the returned items', async () => {
    mocks.getAssetsApi.mockResolvedValue({
      total: 1,
      items: [{ id: 1, assetRest: { hostName: 'h1' } }],
    })
    const result = await fetchOf(mountList())(10, 0)
    expect(result.total).toBe(1)
    expect(result.items[0]).toMatchObject({ id: 1, hostName: 'h1' })
  })

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['no items', { total: 0 }],
    ['non-array items', { items: {} }],
  ])('passes a response with %s through untouched', async (_, response) => {
    mocks.getAssetsApi.mockResolvedValue(response)
    expect(await fetchOf(mountList())(10, 0)).toBe(response)
  })

  it('propagates load failures', async () => {
    mocks.getAssetsApi.mockRejectedValue(new Error('down'))
    await expect(fetchOf(mountList())(10, 0)).rejects.toThrow('down')
  })

  it('delete delegates to the host deleteFn and returns its result', async () => {
    const deleteFn = vi.fn().mockResolvedValue({ ok: 1 })
    const result = await container(mountList({ deleteFn })).props('deleteFn')({ id: 4 })
    expect(deleteFn).toHaveBeenCalledWith({ id: 4 })
    expect(result).toEqual({ ok: 1 })
  })

  it('delete resolves to an empty object when the host gave no deleteFn', async () => {
    await expect(container(mountList()).props('deleteFn')({ id: 4 })).resolves.toEqual({})
  })
})

describe('cells', () => {
  const cell = (slot, item, props = {}) => {
    crud.only = slot
    return slotEl(mountList(props, { item }), slot)
  }

  it.each([
    ['barcode', { barCode: 'B1' }, 'B1'],
    ['barcode', {}, '---'],
    ['barCode', { barCode: 'B2' }, 'B2'],
    ['barCode', {}, '---'],
    ['movementDate', { movementDate: 5 }, 'dt:5'],
    ['movementDate', {}, '---'],
    ['expectedDate', { expectedDate: 6 }, 'dt:6'],
    ['expectedDate', {}, '---'],
    ['referenceNumber', { referenceNumber: 'R-1' }, 'R-1'],
    ['referenceNumber', {}, '---'],
    ['inWarranty', { inWarranty: true }, 'yes'],
    ['inWarranty', { inWarranty: false }, 'no'],
    ['inWarranty', { inWarranty: 1 }, 'no'],
    ['inWarranty', {}, 'no'],
    ['warrantyCovered', { warrantyCovered: true }, 'yes'],
    ['warrantyCovered', {}, 'no'],
    ['replaced', { replaced: true }, 'yes'],
    ['replaced', { replaced: 'true' }, 'no'],
    ['replaceBy', { replaceBy: 0 }, '---'],
    ['replaceBy', {}, ''],
    ['tags', { tags: ['a', 'b'] }, 'a, b'],
    ['tags', { tags: [] }, '---'],
    ['tags', {}, '---'],
    ['origin', { origin: 'manual' }, 'manual'],
    ['origin', {}, '---'],
    ['agentName', { agentName: 'ag' }, 'ag'],
    ['agentName', {}, '---'],
    ['ipAddress', { ipAddress: '1.1.1.1' }, '1.1.1.1'],
    ['ipAddress', {}, '---'],
    ['hostName', { hostName: 'h' }, 'h'],
    ['hostName', {}, '---'],
    ['computerUuid', { computerUuid: 'u' }, 'u'],
    ['computerUuid', {}, '---'],
    ['domainName', { domainName: 'd' }, 'd'],
    ['domainName', {}, '---'],
    ['version', { version: '3' }, '3'],
    ['version', {}, '---'],
    ['assignmentTime', { assignmentTime: 1 }, 'dt:1'],
    ['assignmentTime', {}, '---'],
    ['acquitionTime', { acquitionTime: 2 }, 'dt:2'],
    ['acquitionTime', {}, '---'],
    ['createdTime', { createdAt: 3, createdTime: 4 }, 'dt:3'],
    ['createdTime', { createdTime: 4 }, 'dt:4'],
    ['updatedTime', { updatedAt: 5, updatedTime: 6 }, 'dt:5'],
    ['updatedTime', { updatedTime: 6 }, 'dt:6'],
    ['updatedTime', {}, '---'],
    ['lastAgentSyncTime', { lastAgentSyncTime: 7 }, 'dt:7'],
    ['lastAgentSyncTime', { lastAgentSyncTime: 0 }, '---'],
    ['lastQRAndBarcodeScanDate', { lastQRAndBarcodeScanDate: 8 }, 'dt:8'],
    ['lastQRAndBarcodeScanDate', {}, '---'],
    ['availableQuantity', { availableQuantity: 9 }, '9'],
    ['approvalStatus', { approvalStatus: 'approved' }, 'approved'],
    ['approvalStatus', {}, '---'],
    ['ciApprovalStatus', { ciApprovalStatus: 'pending' }, 'pending'],
    ['ciApprovalStatus', {}, '---'],
    ['checkerApprovalStatus', { checkerApprovalStatus: 'rejected' }, 'rejected'],
    ['checkerApprovalStatus', {}, '---'],
    ['HardwarePropertyGroup.auditDate', { HardwarePropertyGroup: { auditDate: 1 } }, 'dt:1'],
    ['HardwarePropertyGroup.auditDate', {}, '---'],
    [
      'HardwarePropertyGroup.warrentyExpirationDate',
      { HardwarePropertyGroup: { warrentyExpirationDate: 2 } },
      'dt:2',
    ],
    ['HardwarePropertyGroup.warrentyExpirationDate', {}, '---'],
    [
      'HardwarePropertyGroup.warrantyStartDate',
      { HardwarePropertyGroup: { warrantyStartDate: 3 } },
      'dt:3',
    ],
    ['HardwarePropertyGroup.warrantyStartDate', {}, '---'],
    [
      'HardwarePropertyGroup.warrantySyncLastDate',
      { HardwarePropertyGroup: { warrantySyncLastDate: 4 } },
      'dt:4',
    ],
    ['HardwarePropertyGroup.warrantySyncLastDate', {}, '---'],
    ['HardwarePropertyGroup.serialNumber', { HardwarePropertyGroup: { serialNumber: 'SN' } }, 'SN'],
    ['HardwarePropertyGroup.serialNumber', {}, '---'],
    ['HardwarePropertyGroup.manufacturerId', {}, '---'],
    ['ComputerPropertyGroup.osVersion', { ComputerPropertyGroup: { osVersion: '11' } }, '11'],
    ['ComputerPropertyGroup.osVersion', {}, '---'],
    [
      'ComputerPropertyGroup.osArchitecture',
      { ComputerPropertyGroup: { osArchitecture: 'x64' } },
      'x64',
    ],
    ['ComputerPropertyGroup.osArchitecture', {}, '---'],
    ['ComputerPropertyGroup.osManufacturer', {}, '---'],
    [
      'ComputerPropertyGroup.memorySize',
      { ComputerPropertyGroup: { memorySize: 2048 } },
      'bytes:2048:gb',
    ],
    ['ComputerPropertyGroup.memorySize', {}, '---'],
    [
      'ComputerPropertyGroup.diskSize',
      { ComputerPropertyGroup: { diskSize: 512 } },
      'bytes:512:gb',
    ],
    ['ComputerPropertyGroup.diskSize', {}, '---'],
    ['ComputerPropertyGroup.cpuSpeed', {}, '---'],
    ['ComputerPropertyGroup.cpuCoreCount', { ComputerPropertyGroup: { cpuCoreCount: 8 } }, '8'],
    ['ComputerPropertyGroup.cpuCoreCount', {}, '---'],
    [
      'ComputerPropertyGroup.lastRebootTime',
      { ComputerPropertyGroup: { lastRebootTime: 5 } },
      'dt:5',
    ],
    ['ComputerPropertyGroup.lastRebootTime', {}, '---'],
    [
      'ComputerPropertyGroup.lastLoggedInUser',
      { ComputerPropertyGroup: { lastLoggedInUser: 'bob' } },
      'bob',
    ],
    ['ComputerPropertyGroup.lastLoggedInUser', {}, '---'],
    ['MotherboardComponent.manufacturerId', {}, '---'],
    ['MotherboardComponent.serialNumber', { MotherboardComponent: { serialNumber: 'M1' } }, 'M1'],
    ['MotherboardComponent.serialNumber', {}, '---'],
    ['MotherboardComponent.version', { MotherboardComponent: { version: 'v2' } }, 'v2'],
    ['MotherboardComponent.version', {}, '---'],
    ['RamPropertyGroup.totalSize', { RamPropertyGroup: { totalSize: 16 } }, 'bytes:16:gb'],
    ['RamPropertyGroup.totalSize', {}, '---'],
    ['ComputerSystemComponent.manufacturerId', {}, '---'],
    ['ComputerSystemComponent.modelName', { ComputerSystemComponent: { modelName: 'XPS' } }, 'XPS'],
    ['ComputerSystemComponent.modelName', {}, '---'],
    [
      'ComputerSystemComponent.systemFamily',
      { ComputerSystemComponent: { systemFamily: 'Dell' } },
      'Dell',
    ],
    ['ComputerSystemComponent.systemFamily', {}, '---'],
    ['NonITPropertyGroup.auditDate', { NonITPropertyGroup: { auditDate: 1 } }, 'dt:1'],
    ['NonITPropertyGroup.auditDate', {}, '---'],
    [
      'NonITPropertyGroup.warrentyExpirationDate',
      { NonITPropertyGroup: { warrentyExpirationDate: 2 } },
      'dt:2',
    ],
    ['NonITPropertyGroup.warrentyExpirationDate', {}, '---'],
    [
      'NonITPropertyGroup.warrantyStartDate',
      { NonITPropertyGroup: { warrantyStartDate: 3 } },
      'dt:3',
    ],
    ['NonITPropertyGroup.warrantyStartDate', {}, '---'],
    ['NonITPropertyGroup.serialNumber', { NonITPropertyGroup: { serialNumber: 'N1' } }, 'N1'],
    ['NonITPropertyGroup.serialNumber', {}, '---'],
  ])('%s with %j renders "%s"', (slot, item, text) => {
    expect(cell(slot, item).text()).toBe(text)
  })

  it.each([
    ['HardwarePropertyGroup.manufacturerId', 'HardwarePropertyGroup', 'manufacturerId'],
    ['ComputerPropertyGroup.osManufacturer', 'ComputerPropertyGroup', 'osManufacturer'],
    ['MotherboardComponent.manufacturerId', 'MotherboardComponent', 'manufacturerId'],
    ['ComputerSystemComponent.manufacturerId', 'ComputerSystemComponent', 'manufacturerId'],
  ])('%s shows a read-only manufacturer picker when set', (slot, group, field) => {
    const el = cell(slot, { [group]: { [field]: 42 } })
    expect(propsOf(el, 'ManufacturerPicker')).toMatchObject({ modelValue: 42, textOnly: '' })
    expect(el.text()).not.toContain('---')
  })

  it('shows a read-only hertz picker for the CPU speed when set', () => {
    const el = cell('ComputerPropertyGroup.cpuSpeed', { ComputerPropertyGroup: { cpuSpeed: 3 } })
    expect(propsOf(el, 'HertzPicker')).toMatchObject({ modelValue: 3, unit: 'ghz' })
  })

  it.each([
    ['assetTypeId', 'FlotoAssetTypePicker', { assetTypeId: 4 }, { modelValue: 4 }],
    [
      'statusId',
      'FlotoStatusPicker',
      { statusId: 2 },
      { modelValue: 2, moduleName: constants.ASSET },
    ],
    ['assetCondition', 'AssetConditionPicker', { assetCondition: 'good' }, { modelValue: 'good' }],
    [
      'repairType',
      'AssetMovementRepairTypePicker',
      { repairType: 'warranty' },
      { modelValue: 'warranty' },
    ],
    ['createdById', 'FlotoUserDrawer', { createdBy: 14 }, { userId: 14 }],
    ['updatedById', 'FlotoUserDrawer', { lastUpdatedByData: { id: 3 } }, { user: { id: 3 } }],
    ['impactId', 'FlotoImpactPicker', { impactId: 3 }, { modelValue: 3 }],
    [
      'managedById',
      'FlotoTechnicianPicker',
      { managedById: 1, managedByGroupId: 2 },
      { modelValue: 1, groupId: 2 },
    ],
    ['managedByGroupId', 'FlotoTechnicianGroupPicker', { managedByGroupId: 2 }, { modelValue: 2 }],
    [
      'assignedUserIds',
      'FlotoRequesterPicker',
      { assignedUserIds: [1, 2] },
      { modelValue: [1, 2] },
    ],
    ['locationId', 'FlotoLocationPicker', { locationId: 8 }, { modelValue: 8 }],
    [
      'assignedDepartmentId',
      'FlotoDepartmentPicker',
      { assignedDepartmentId: 9 },
      { modelValue: 9, moduleName: constants.ASSET },
    ],
    ['companyId', 'CompanyPicker', { companyId: 10 }, { modelValue: 10 }],
    ['swTypeId', 'FlotoDropdownPicker', { swTypeId: 5 }, { modelValue: 5 }],
    [
      'swCategoryId',
      'FlotoCategoryPicker',
      { swCategoryId: 7 },
      { modelValue: 7, moduleName: constants.ASSET_SOFTWARE },
    ],
    ['assetGroupId', 'AssetGroupPicker', { assetGroupId: 11 }, { modelValue: 11 }],
    [
      'ciGroupId',
      'AssetGroupPicker',
      { ciGroupId: 12 },
      { modelValue: 12, moduleName: constants.CMDB },
    ],
    [
      'lastQRAndBarcodeScanBy',
      'FlotoRequesterPicker',
      { lastQRAndBarcodeScanBy: 15 },
      { modelValue: 15 },
    ],
  ])('%s cell binds %s from the item', (slot, stub, item, expected) => {
    expect(propsOf(cell(slot, item), stub)).toMatchObject(expected)
  })

  it.each([
    ['assignedUserIds', {}, 'FlotoRequesterPicker'],
    ['lastQRAndBarcodeScanBy', { lastQRAndBarcodeScanBy: 0 }, 'FlotoRequesterPicker'],
  ])('%s cell passes undefined instead of a falsy value when unset', (slot, item, stub) => {
    expect(propsOf(cell(slot, item), stub)).not.toHaveProperty('modelValue')
  })

  it.each([
    ['asset_hardware', constants.ASSET],
    [constants.ASSET_SOFTWARE, constants.ASSET],
    [constants.ASSET_NON_IT, constants.ASSET],
    [constants.ASSET_CONSUMABLE, constants.ASSET],
    [constants.CMDB, constants.CMDB],
    [undefined, undefined],
  ])('category cell for module %s uses category tree %s', (moduleName, parent) => {
    const props = propsOf(
      cell('categoryId', { categoryId: 1 }, { moduleName }),
      'FlotoCategoryPicker'
    )
    expect(props.modelValue).toBe(1)
    expect(props.moduleName).toBe(parent)
  })

  it.each([
    ['a remark', { remarks: 'needs screen' }, 'needs screen'],
    ['no remark', {}, '---'],
    ['an empty remark', { remarks: '' }, '---'],
  ])('remarks cell with %s shows "%s" and the full text in the tooltip', (_, item, shown) => {
    const el = cell('remarks', item)
    expect(el.find('.tip').text()).toContain(shown)
    expect(el.find('.tip-body').text()).toBe(item.remarks || '')
  })

  it('replace-by cell opens a read-only asset picker for the replacement', async () => {
    const el = cell('replaceBy', { replaceBy: 55, model: constants.ASSET_HARDWARE })
    expect(propsOf(el, 'AssetPickerDrawer')).toMatchObject({
      modelValue: 55,
      moduleName: constants.ASSET_HARDWARE,
      asInput: false,
    })
    const picker = el.findComponent({ name: 'AssetPickerDrawer' })
    await picker.vm.$attrs['fetch-fn']('asset_hardware', { quals: [] }, 10, 20)
    expect(mocks.searchAssetsApi).toHaveBeenCalledWith('asset_hardware', { quals: [] }, 10, 20)
  })
})

describe('asset id cell', () => {
  const title = (wrapper) => propsOf(slotEl(wrapper, 'name'), 'ResourceListTitle')
  const item = { id: 9, name: 'LAP-9', model: 'asset_hardware' }

  it('links to the asset record, opening in a new tab', () => {
    const props = title(mountList({}, { item }))
    expect(props).toMatchObject({ name: 'LAP-9', openInNewTab: '', internalLink: true })
    expect(props.link).toEqual({
      name: 'asset.view',
      params: { id: 9, assetType: 'asset_hardware' },
    })
  })

  it.each([
    [false, true],
    [true, false],
  ])('portal login=%s -> internal link %s', (portal, linked) => {
    mocks.isPortalLogin.value = portal
    expect(title(mountList({}, { item })).internalLink).toBe(linked)
  })

  it('reacts to the portal flag changing after mount', async () => {
    const wrapper = mountList({}, { item })
    mocks.isPortalLogin.value = true
    await nextTick()
    expect(title(wrapper).internalLink).toBe(false)
  })
})

describe('actions cell', () => {
  const actions = (props = {}, resource) =>
    slotEl(
      mountList(
        {
          hasActions: true,
          resource: { id: 1, movementType: 'send_to_repair', ...resource },
          ...props,
        },
        { item: { id: 5 } }
      ),
      'actions'
    )

  it('offers only the delete button unless editing is enabled', () => {
    const el = actions()
    expect(el.find('[data-name="AssetEditDrawer"]').exists()).toBe(false)
    expect(el.find('[data-name="FlotoDeleteBtn"]').exists()).toBe(true)
  })

  it('confirming delete removes that row', () => {
    const wrapper = mountList({ hasActions: true }, { item: { id: 5 } })
    wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(crud.remove).toHaveBeenCalledTimes(1)
    expect(propsOf(slotEl(wrapper, 'actions'), 'FlotoDeleteBtn')).toMatchObject({
      onlyIcon: '',
      message: 'confirm_delete_item',
    })
  })

  it.each([
    ['pending', undefined, false],
    ['cancelled', undefined, true],
    ['completed', undefined, true],
    ['pending', 'approved', true],
    ['pending', 'pre_approved', true],
    ['pending', 'rejected', false],
    ['pending', 'waiting', false],
  ])('delete for status=%s approval=%s is disabled: %s', (status, approvalStatus, disabled) => {
    const props = propsOf(actions({}, { status, approvalStatus }), 'FlotoDeleteBtn')
    expect(props.disabled === true).toBe(disabled)
  })

  it.each([
    ['pending', false],
    ['cancelled', true],
    ['completed', true],
    ['approved', false],
  ])('edit drawer for status=%s is disabled: %s', (status, disabled) => {
    const el = actions({ showEdit: true }, { status, movementType: 'return_from_repair' })
    const props = propsOf(el, 'AssetEditDrawer')
    expect(props.disabled === true).toBe(disabled)
    expect(props.movementType).toBe('return_from_repair')
    expect(props.defaultValue).toEqual({ id: 5 })
  })

  it('saving from the edit drawer updates the asset on the resource, refreshes and returns the data', async () => {
    const wrapper = mountList({ hasActions: true, showEdit: true }, { item: { id: 5 } })
    const drawer = wrapper.findComponent({ name: 'AssetEditDrawer' })
    const result = await drawer.vm.$attrs.update({ id: 5, remarks: 'x' })
    expect(mocks.updateAssetsApi).toHaveBeenCalledWith(1, 5, { id: 5, remarks: 'x' })
    expect(crud.refresh).toHaveBeenCalledTimes(1)
    expect(result).toEqual({ updated: true })
  })

  it('does not refresh when saving fails', async () => {
    mocks.updateAssetsApi.mockRejectedValue(new Error('bad'))
    const wrapper = mountList({ hasActions: true, showEdit: true }, { item: { id: 5 } })
    await expect(
      wrapper.findComponent({ name: 'AssetEditDrawer' }).vm.$attrs.update({ id: 5 })
    ).rejects.toThrow('bad')
    expect(crud.refresh).not.toHaveBeenCalled()
  })

  it.each([
    [true, true],
    [false, false],
  ])('hoverableActions=%s -> hover class %s', (hoverableActions, has) => {
    expect(
      actions({ hoverableActions }).find('td').classes().includes('hover-action-container')
    ).toBe(has)
  })

  it('lets the host replace the buttons and control the sticky state', async () => {
    let api
    const wrapper = mountList(
      { hasActions: true },
      {
        item: { id: 5 },
        slots: {
          action: (slotProps) => {
            api = slotProps
            return h('b', { class: 'mine' }, `row ${slotProps.item.id}`)
          },
        },
      }
    )
    const td = () => slotEl(wrapper, 'actions').find('td')
    expect(td().find('.mine').text()).toBe('row 5')
    expect(td().find('[data-name="FlotoDeleteBtn"]').exists()).toBe(false)
    api.stickAction()
    await nextTick()
    expect(td().classes()).toContain('sticky-action')
    api.stickAction()
    api.unstickAction()
    await nextTick()
    expect(td().classes()).not.toContain('sticky-action')
  })
})
