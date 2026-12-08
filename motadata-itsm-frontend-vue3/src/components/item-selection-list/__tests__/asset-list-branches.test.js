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
    tenantPrefrences: { qrCodeSupport: false },
    allowBarcode: ref(false),
    searchAssetsApi: vi.fn(),
    getModuleRoute: vi.fn(),
    initModule: vi.fn(),
    fetchPreferences: vi.fn(),
    fetchAssetForm: vi.fn(),
    initAssetTypes: vi.fn(),
    fetchAssetStatus: vi.fn(),
    fetchCmdbStatus: vi.fn(),
    transformCriterias: vi.fn(),
    transformCriteria: vi.fn(),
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
vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: (...a) => mocks.searchAssetsApi(...a),
}))
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: (...a) => mocks.transformCriterias(...a),
  transformSearchCriteriaForServer: (...a) => mocks.transformCriteria(...a),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (...a) => mocks.getModuleRoute(...a) }),
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: mocks.tenantPrefrences,
    defaultListingColumns: mocks.defaultCols,
  }),
  usePreferenceMethods: () => ({ fetchPreferences: mocks.fetchPreferences }),
}))
vi.mock('@/state/support-portal-config', () => ({
  useSupportPortalConfigComputed: () => ({
    allowRequesterToViewBarcodeAndQRCode: mocks.allowBarcode,
  }),
}))
vi.mock('@/composables/useItemSelectionList', () => ({
  useItemSelectionList: () => ({ initModule: mocks.initModule }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ assetForm: mocks.assetForm }),
  useFormMethods: () => ({ fetchAssetForm: mocks.fetchAssetForm }),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({ assetTypeOptions: mocks.assetTypeOptions }),
  useAssetTypeMethods: () => ({ initAssetTypes: mocks.initAssetTypes }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    fetchAssetStatus: mocks.fetchAssetStatus,
    fetchCmdbStatus: mocks.fetchCmdbStatus,
  }),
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

import AssetList from '../asset-list.vue'

// Reflects every attr into JSON so a test can assert on what the parent bound.
const echo = (name, extra = {}) =>
  defineComponent({
    name,
    inheritAttrs: false,
    ...extra,
    render() {
      return h(
        'div',
        {
          'data-name': name,
          'data-props': JSON.stringify(
            Object.fromEntries(Object.entries(this.$attrs).map(([k, v]) => [camelize(k), v]))
          ),
        },
        this.$slots.default?.()
      )
    },
  })

const crud = {}
const LAYOUT_SLOTS = ['add-controls', 'bulk-actions', 'list-items', 'no-data', 'form', 'default']
const resetCrud = () => {
  Object.assign(crud, {
    only: undefined,
    item: {},
    items: [],
    selectedItemIds: [],
    remove: vi.fn(),
    update: vi.fn(),
    refreshList: vi.fn(),
    refresh: vi.fn(),
    toggleSelectItem: vi.fn(),
  })
}

// Renders every slot the parent supplies, as the real container does per column.
const CrudStub = defineComponent({
  name: 'FlotoCrudContainer',
  inheritAttrs: false,
  props: [
    'asTable',
    'scrollable',
    'moduleName',
    'immediate',
    'fetchFn',
    'updateFn',
    'columns',
    'selectable',
    'maxAllowedSelection',
    'defaultSelectedItemIds',
    'defaultSort',
    'usePadding',
  ],
  emits: ['selection-change'],
  setup(props, { slots, expose }) {
    expose({ refresh: (...a) => crud.refresh(...a) })
    // Column slots only exist in table mode; `crud.only` renders one slot to keep cell tests cheap.
    const isColumnSlot = (name) => !LAYOUT_SLOTS.includes(name)
    return () =>
      h(
        'div',
        { class: 'crud' },
        Object.keys(slots)
          .filter((name) => (crud.only ? name === crud.only : props.asTable || !isColumnSlot(name)))
          .map((name) =>
            h(
              'div',
              { 'data-slot': name },
              slots[name]({
                item: crud.item,
                items: crud.items,
                remove: crud.remove,
                update: crud.update,
                refreshList: crud.refreshList,
                selectedItemIds: crud.selectedItemIds,
                toggleSelectItem: crud.toggleSelectItem,
              })
            )
          )
      )
  },
})

const names = [
  'FlotoSearchBar',
  'FlotoSearchSelector',
  'FlotoAssetTypePicker',
  'FlotoCITypePicker',
  'FlotoStatusPicker',
  'FlotoImpactPicker',
  'FlotoTechnicianPicker',
  'FlotoRequesterPicker',
  'FlotoTechnicianGroupPicker',
  'FlotoCategoryPicker',
  'FlotoLocationPicker',
  'FlotoDepartmentPicker',
  'FlotoUserDrawer',
  'FlotoDeleteBtn',
  'FlotoCardSkeleton',
  'FlotoTableSkeleton',
  'MSwitch',
  'ResourceListTitle',
  'AssetTypeIcon',
  'SoftwareTypePicker',
  'AssetGroupPicker',
  'AssetConditionPicker',
  'CompanyPicker',
  'ManufacturerPicker',
  'HertzPicker',
  'PaginatedCrud',
  'ViewModeToggle',
  'BulkActions',
  'BarcodeQrcodeRenderer',
  'ListTableCustomFieldValue',
]

const stubs = () => ({
  ...Object.fromEntries(names.map((n) => [n, echo(n)])),
  FlotoCrudContainer: CrudStub,
  EntityCardGrid: defineComponent({
    name: 'EntityCardGrid',
    props: ['items'],
    setup(props, { slots }) {
      return () =>
        h(
          'div',
          { class: 'grid' },
          props.items.map((item) => slots.default({ item }))
        )
    },
  }),
  AssetCardItem: defineComponent({
    name: 'AssetCardItem',
    props: ['item', 'columns', 'moduleName', 'link', 'selectable', 'isSelected'],
    emits: ['toggle-select'],
    setup(props, { slots, emit }) {
      return () =>
        h('div', { class: 'card', 'data-id': props.item.id }, [
          h('span', { class: 'toggle', onClick: () => emit('toggle-select') }),
          slots.actions?.(),
        ])
    },
  }),
})

// Mounted lists share module-level refs (form, asset types), so leftovers would keep reacting.
const mounted = []
const track = (w) => (mounted.push(w), w)

const mountList = (props = {}, { slots, item, items } = {}) => {
  if (item) crud.item = item
  if (items) crud.items = items
  return track(
    mount(AssetList, {
      props: { moduleName: 'asset', ...props },
      slots,
      global: { stubs: stubs() },
    })
  )
}

const slotEl = (wrapper, name) => wrapper.find(`[data-slot="${name}"]`)
const stubProps = (wrapper, name, scope) =>
  JSON.parse((scope || wrapper).find(`[data-name="${name}"]`).attributes('data-props'))
const container = (wrapper) => wrapper.findComponent(CrudStub)
const columnsOf = (wrapper) => wrapper.vm.$.setupState.tableColumns
const colKeys = (wrapper) => columnsOf(wrapper).map((c) => c.key)

beforeEach(() => {
  vi.clearAllMocks()
  resetCrud()
  mocks.assetForm.value = { fields: [] }
  mocks.assetTypeOptions.value = []
  mocks.defaultCols.value = () => []
  mocks.tenantPrefrences.qrCodeSupport = false
  mocks.allowBarcode.value = false
  mocks.searchAssetsApi.mockResolvedValue({ items: [], total: 0 })
  mocks.getModuleRoute.mockImplementation((mod, route, opts) => ({
    name: `${mod}.${route}`,
    ...(opts || {}),
  }))
  mocks.transformCriterias.mockImplementation((mod, quals) => ({ module: mod, quals: quals || [] }))
  mocks.transformCriteria.mockImplementation((mod, c) => ({ module: mod, ...c }))
  mocks.flattenFields.mockImplementation((fields) => fields)
  mocks.customFieldsForAllAssetType.mockReturnValue([])
  mocks.customFieldForAssetType.mockReturnValue([])
  mocks.findValueObject.mockReturnValue(undefined)
  mocks.getAvailableColumnsForTable.mockReturnValue([])
})

afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

describe('AssetList static columns per module', () => {
  it.each([
    [
      constants.ASSET,
      [
        'displayName',
        'assetTypeId',
        'statusId',
        'hostName',
        'ipAddress',
        'assignedUserIds',
        'createdTime',
      ],
    ],
    [
      constants.ASSET_HARDWARE,
      [
        'displayName',
        'assetTypeId',
        'statusId',
        'hostName',
        'ipAddress',
        'assignedUserIds',
        'managedByGroupId',
        'managedById',
        'createdTime',
      ],
    ],
    [
      constants.ASSET_SOFTWARE,
      [
        'displayName',
        'assetTypeId',
        'statusId',
        'version',
        'swTypeId',
        'managedByGroupId',
        'managedById',
        'createdTime',
      ],
    ],
    [
      constants.ASSET_NON_IT,
      [
        'displayName',
        'assetTypeId',
        'statusId',
        'impactId',
        'assignedUserIds',
        'managedByGroupId',
        'managedById',
        'createdTime',
      ],
    ],
    [
      constants.ASSET_CONSUMABLE,
      [
        'displayName',
        'assetTypeId',
        'statusId',
        'impactId',
        'assignedUserIds',
        'managedByGroupId',
        'managedById',
        'createdTime',
      ],
    ],
    [
      constants.CMDB,
      ['displayName', 'ciTypeId', 'statusId', 'hostName', 'ipAddress', 'createdTime'],
    ],
  ])('%s gets exactly the expected column set, in order', (moduleName, expected) => {
    expect(colKeys(mountList({ moduleName }))).toEqual(expected)
  })

  it.each([
    [
      'ignore-version column sits before the created date',
      { showIgnoreVersion: true },
      'ignoreVersion',
    ],
    ['actions column is appended last', { hasActions: true }, 'actions'],
  ])('%s', (_, props, key) => {
    const keys = colKeys(mountList({ moduleName: constants.ASSET_SOFTWARE, ...props }))
    expect(keys).toContain(key)
    if (key === 'actions') expect(keys[keys.length - 1]).toBe('actions')
    else expect(keys.indexOf(key)).toBe(keys.indexOf('createdTime') - 1)
  })

  it.each([
    ['statusId'],
    ['impactId'],
    ['version'],
    ['swTypeId'],
    ['hostName'],
    ['ipAddress'],
    ['assignedUserIds'],
    ['managedByGroupId'],
    ['managedById'],
    ['createdTime'],
  ])('hiding %s removes just that column', (hidden) => {
    const all = {
      [constants.ASSET_HARDWARE]: [
        'statusId',
        'hostName',
        'ipAddress',
        'assignedUserIds',
        'managedByGroupId',
        'managedById',
        'createdTime',
      ],
      [constants.ASSET_SOFTWARE]: ['version', 'swTypeId'],
      [constants.ASSET_NON_IT]: ['impactId'],
    }
    const moduleName = Object.keys(all).find((m) => all[m].includes(hidden))
    const full = colKeys(mountList({ moduleName }))
    const trimmed = colKeys(mountList({ moduleName, hiddenColumns: [hidden] }))
    expect(full).toContain(hidden)
    expect(trimmed).toEqual(full.filter((k) => k !== hidden))
  })

  it.each([
    ['feature enabled for requesters, asset module', 'asset', true, true, true],
    ['feature disabled in portal config', 'asset', true, false, false],
    ['prop off', 'asset', false, true, false],
    ['CMDB never shows it', 'cmdb', true, true, false],
  ])('barcode/QR column: %s', (_, moduleName, show, allowed, expected) => {
    mocks.allowBarcode.value = allowed
    const keys = colKeys(mountList({ moduleName, showBarcodeAndQrcode: show }))
    expect(keys.includes('barcodeAndQrcode')).toBe(expected)
  })

  it.each([
    [true, true],
    [false, false],
  ])('sortable=%s marks sortable columns as %s', (sortable, expected) => {
    const cols = columnsOf(mountList({ moduleName: constants.ASSET_SOFTWARE, sortable }))
    const byKey = Object.fromEntries(cols.map((c) => [c.key, c]))
    expect(byKey.displayName.sortable).toBe(expected)
    expect(byKey.statusId.sortable).toBe(expected)
    expect(byKey.swTypeId.sortable).toBe(expected)
    expect(byKey.createdTime.sortable).toBe(expected)
    // columns that never sort stay unflagged regardless of the prop
    expect(byKey.version.sortable).toBeUndefined()
  })
})

describe('AssetList preference columns', () => {
  const selectPrefs = (keys) => {
    mocks.defaultCols.value = vi.fn(() => keys)
  }

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['empty', []],
  ])('adds nothing and never builds the catalogue when preferences are %s', (_, keys) => {
    selectPrefs(keys)
    const wrapper = mountList({ moduleName: constants.ASSET_HARDWARE })
    expect(mocks.getAvailableColumnsForTable).not.toHaveBeenCalled()
    expect(colKeys(wrapper)).not.toContain('agentName')
  })

  it('asks the preference store for the list columns of this module', () => {
    selectPrefs([])
    mountList({ moduleName: constants.ASSET_HARDWARE })
    expect(mocks.defaultCols.value).toHaveBeenCalledWith(constants.ASSET_HARDWARE)
  })

  it('skips preferences entirely when useDynamicColumns is off', () => {
    selectPrefs(['agentName'])
    mocks.getAvailableColumnsForTable.mockReturnValue([{ key: 'agentName', name: 'Agent' }])
    const wrapper = mountList({ moduleName: constants.ASSET_HARDWARE, useDynamicColumns: false })
    expect(mocks.defaultCols.value).not.toHaveBeenCalled()
    expect(colKeys(wrapper)).not.toContain('agentName')
  })

  it('only offers supported field types as custom columns and passes the asset type id', () => {
    selectPrefs(['agentName'])
    const types = [
      'text',
      'radio',
      'dropdown',
      'dependent',
      'datetime',
      'number',
      'url',
      'currency',
      'checkbox',
      'textarea',
      'file',
      'section',
    ]
    const fields = types.map((type, i) => ({ type, id: i }))
    mocks.assetForm.value = { fields }
    mocks.assetTypeOptions.value = [{ id: 1, children: [] }]
    mocks.findValueObject.mockReturnValue({ id: 77 })
    mocks.customFieldsForAllAssetType.mockReturnValue([{ key: '1' }])
    mocks.customFieldForAssetType.mockReturnValue([{ key: '2' }])
    mountList({ moduleName: constants.ASSET_HARDWARE })

    const supported = fields.filter((f) =>
      ['text', 'radio', 'dropdown', 'dependent', 'datetime', 'number', 'url', 'currency'].includes(
        f.type
      )
    )
    expect(mocks.flattenFields).toHaveBeenCalledWith(fields)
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
      [77]
    )
    expect(mocks.getAvailableColumnsForTable).toHaveBeenCalledWith(constants.ASSET_HARDWARE, [
      { key: '1' },
      { key: '2' },
    ])
  })

  it.each([
    ['no form at all', null],
    ['form without fields', {}],
  ])('tolerates %s and an unresolved asset type', (_, form) => {
    selectPrefs(['agentName'])
    mocks.assetForm.value = form
    mountList({ moduleName: constants.ASSET_HARDWARE })
    expect(mocks.flattenFields).toHaveBeenCalledWith([])
    expect(mocks.customFieldForAssetType).toHaveBeenCalledWith(
      constants.ASSET_HARDWARE,
      [],
      [undefined]
    )
  })

  it('keeps the saved order, drops unknown keys, static duplicates and id-like columns', () => {
    selectPrefs([
      'agentName',
      'unknown',
      'hostName',
      'name',
      'ciName',
      'ciDisplayName',
      'ciStatusId',
      'barcode',
      'statusId',
    ])
    mocks.getAvailableColumnsForTable.mockReturnValue([
      { key: 'barcode', name: 'Barcode', minWidth: '90px' },
      { key: 'agentName', name: 'Agent' },
      { key: 'hostName', name: 'Host' },
      { key: 'name', name: 'Name' },
      { key: 'ciName', name: 'CI' },
      { key: 'ciDisplayName', name: 'CID' },
      { key: 'ciStatusId', name: 'CIS' },
      { key: 'statusId', name: 'Status' },
    ])
    const cols = columnsOf(mountList({ moduleName: constants.ASSET_HARDWARE }))
    const extra = cols.slice(cols.findIndex((c) => c.key === 'createdTime') + 1)
    expect(extra.map((c) => c.key)).toEqual(['agentName', 'barcode'])
    expect(extra.find((c) => c.key === 'agentName').minWidth).toBe('100px')
    expect(extra.find((c) => c.key === 'barcode').minWidth).toBe('90px')
  })

  it('puts preference columns before the trailing actions column', () => {
    selectPrefs(['agentName'])
    mocks.getAvailableColumnsForTable.mockReturnValue([{ key: 'agentName', name: 'Agent' }])
    const keys = colKeys(mountList({ moduleName: constants.ASSET_HARDWARE, hasActions: true }))
    expect(keys.slice(-2)).toEqual(['agentName', 'actions'])
  })

  it('renders a cell slot for numeric custom-field preference columns', async () => {
    selectPrefs(['501'])
    mocks.getAvailableColumnsForTable.mockReturnValue([{ key: '501', name: 'Custom' }])
    const item = { id: 1, 501: 'v' }
    const wrapper = mountList({ moduleName: constants.ASSET_HARDWARE }, { item })
    await nextTick()
    expect(stubProps(wrapper, 'ListTableCustomFieldValue', slotEl(wrapper, '501'))).toMatchObject({
      moduleName: constants.ASSET_HARDWARE,
      column: { key: '501' },
      item,
    })
  })

  it.each([
    ['asset form', (m) => (m.assetForm.value = { fields: [{ type: 'text' }] })],
    ['asset type options', (m) => (m.assetTypeOptions.value = [{ id: 9 }])],
    ['saved list columns', (m) => (m.defaultCols.value = vi.fn(() => ['agentName']))],
  ])('rebuilds columns when the %s arrives after mount', async (_, change) => {
    const wrapper = mountList({ moduleName: constants.ASSET_HARDWARE })
    expect(colKeys(wrapper)).not.toContain('agentName')
    mocks.getAvailableColumnsForTable.mockReturnValue([{ key: 'agentName', name: 'Agent' }])
    mocks.defaultCols.value = vi.fn(() => ['agentName'])
    await nextTick()
    change(mocks)
    await nextTick()
    expect(colKeys(wrapper)).toContain('agentName')
  })

  it('does not let a late preference override hiddenColumns', async () => {
    const wrapper = mountList({
      moduleName: constants.ASSET_HARDWARE,
      hiddenColumns: ['agentName'],
    })
    mocks.getAvailableColumnsForTable.mockReturnValue([{ key: 'agentName', name: 'Agent' }])
    mocks.defaultCols.value = vi.fn(() => ['agentName'])
    await nextTick()
    expect(colKeys(wrapper)).not.toContain('agentName')
  })
})

describe('AssetList mount side effects', () => {
  it.each([
    ['asset', undefined, { serviceCatalogId: undefined }],
    ['asset', 12, { serviceCatalogId: 12 }],
  ])('loads the asset form for %s (catalog %s)', (moduleName, serviceCatalogId, expected) => {
    mountList({ moduleName, serviceCatalogId })
    if (serviceCatalogId) expect(mocks.fetchAssetForm).toHaveBeenCalledWith(expected)
    else expect(mocks.fetchAssetForm).toHaveBeenCalledWith(undefined)
  })

  it('forces a preference refresh and loads asset types', () => {
    mountList()
    expect(mocks.fetchPreferences).toHaveBeenCalledWith({ force: true })
    expect(mocks.initAssetTypes).toHaveBeenCalledTimes(1)
  })

  it.each([
    [false, 1],
    [true, 0],
  ])('skipInit=%s initialises the module %s time(s)', (skipInit, calls) => {
    mountList({ moduleName: constants.ASSET_HARDWARE, skipInit })
    expect(mocks.initModule).toHaveBeenCalledTimes(calls)
    if (calls) expect(mocks.initModule).toHaveBeenCalledWith(constants.ASSET_HARDWARE)
  })

  it.each([
    [constants.CMDB, 'fetchCmdbStatus', 'fetchAssetStatus'],
    [constants.ASSET, 'fetchAssetStatus', 'fetchCmdbStatus'],
    [constants.ASSET_SOFTWARE, 'fetchAssetStatus', 'fetchCmdbStatus'],
  ])('%s loads statuses via %s only', (moduleName, called, notCalled) => {
    mountList({ moduleName })
    expect(mocks[called]).toHaveBeenCalledTimes(1)
    expect(mocks[notCalled]).not.toHaveBeenCalled()
  })
})

describe('AssetList container wiring', () => {
  it('passes selection and table settings to the container', () => {
    const wrapper = mountList({
      selectable: true,
      maxAllowedSelection: 3,
      defaultSelectedItemIds: [4, 5],
      moduleName: constants.ASSET_HARDWARE,
    })
    expect(container(wrapper).props()).toMatchObject({
      asTable: true,
      selectable: true,
      maxAllowedSelection: 3,
      defaultSelectedItemIds: [4, 5],
      moduleName: constants.ASSET_HARDWARE,
      defaultSort: 'createdTime',
      usePadding: false,
    })
  })

  it.each([
    [false, false, false, true],
    [true, false, false, false],
    [true, true, false, true],
    [false, true, false, true],
  ])(
    'searchable=%s hideSearchSelector=%s -> immediate fetch %s',
    (searchable, hideSearchSelector, _unused, immediate) => {
      const wrapper = mountList({ searchable, hideSearchSelector })
      expect(container(wrapper).props('immediate')).toBe(immediate)
    }
  )

  it.each([
    [false, false, false],
    [true, false, true],
    [false, true, true],
  ])('scrollable: searchable=%s scrollable=%s -> %s', (searchable, scrollable, expected) => {
    expect(container(mountList({ searchable, scrollable })).props('scrollable')).toBe(expected)
  })

  it('uses the client-side paginated container when requested', () => {
    const wrapper = mountList({ clientSidePagination: true })
    expect(wrapper.findComponent(CrudStub).exists()).toBe(false)
    expect(wrapper.find('[data-name="PaginatedCrud"]').exists()).toBe(true)
  })

  it('re-emits selection-change with its payload', () => {
    const wrapper = mountList()
    container(wrapper).vm.$emit('selection-change', [3, 4])
    expect(wrapper.emitted('selection-change')).toEqual([[[3, 4]]])
  })

  it('forwards a no-data slot only when the host supplies one', () => {
    expect(slotEl(mountList(), 'no-data').exists()).toBe(false)
    const wrapper = mountList({}, { slots: { 'no-data': '<p class="empty">none</p>' } })
    expect(slotEl(wrapper, 'no-data').find('.empty').text()).toBe('none')
  })

  it('forwards the default slot with the container slot props', () => {
    crud.items = [{ id: 1 }, { id: 2 }]
    const wrapper = mountList(
      {},
      {
        slots: {
          default: `<template #default="{ items }"><i class="row" v-for="i in items" :key="i.id">{{ i.id }}</i></template>`,
        },
      }
    )
    expect(
      slotEl(wrapper, 'default')
        .findAll('.row')
        .map((r) => r.text())
    ).toEqual(['1', '2'])
  })

  it('renders the bulk-action section only when allowed, wired to the resource', async () => {
    expect(slotEl(mountList(), 'bulk-actions').exists()).toBe(false)
    const wrapper = mountList({
      allowBulkAction: true,
      resourceId: 31,
      moduleName: constants.ASSET_SOFTWARE,
    })
    expect(stubProps(wrapper, 'BulkActions')).toMatchObject({
      resourceId: 31,
      moduleName: constants.ASSET_SOFTWARE,
      mode: 'license_installation',
    })
    wrapper.findComponent({ name: 'BulkActions' }).vm.$emit('refresh')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })
})

describe('AssetList data fetching', () => {
  const fetchOf = (wrapper) => container(wrapper).props('fetchFn')

  it('searches assets for the module with the current criteria, limit and offset', async () => {
    const wrapper = mountList({ moduleName: constants.ASSET_HARDWARE })
    await fetchOf(wrapper)(25, 50)
    expect(mocks.searchAssetsApi).toHaveBeenCalledWith(
      constants.ASSET_HARDWARE,
      { module: constants.ASSET_HARDWARE, quals: [] },
      25,
      50
    )
  })

  it('adds a not_in qualifier for excluded ids and an in qualifier for ids', async () => {
    const wrapper = mountList({ excludeItemsById: [1, 2], ids: [8, 9] })
    await fetchOf(wrapper)(10, 0)
    const [, criteria] = mocks.searchAssetsApi.mock.calls[0]
    expect(criteria.quals).toEqual([
      {
        module: 'asset',
        operator: { value: 'not_in' },
        paramName: 'id',
        value: [1, 2],
        valueType: 'long',
      },
      {
        module: 'asset',
        operator: { value: 'in' },
        paramName: 'id',
        value: [8, 9],
        valueType: 'long',
      },
    ])
  })

  it('does not mutate the stored search criteria across fetches', async () => {
    const wrapper = mountList({ ids: [8] })
    await fetchOf(wrapper)(10, 0)
    await fetchOf(wrapper)(10, 0)
    expect(mocks.searchAssetsApi.mock.calls[1][1].quals).toHaveLength(1)
  })

  it('delegates to a host fetchFn with module, criteria, limit, offset and sort', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const sort = { name: 'createdTime', order: 'desc' }
    const wrapper = mountList({ fetchFn })
    await fetchOf(wrapper)(10, 20, sort)
    expect(fetchFn).toHaveBeenCalledWith('asset', { module: 'asset', quals: [] }, 10, 20, sort)
    expect(mocks.searchAssetsApi).not.toHaveBeenCalled()
  })

  it('flattens nested asset payloads on each returned item', async () => {
    mocks.searchAssetsApi.mockResolvedValue({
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
    ['a response without items', { total: 0 }],
    ['non-array items', { items: 'x' }],
  ])('passes %s through untouched', async (_, response) => {
    mocks.searchAssetsApi.mockResolvedValue(response)
    expect(await fetchOf(mountList())(10, 0)).toBe(response)
  })

  it('propagates API failures to the container', async () => {
    mocks.searchAssetsApi.mockRejectedValue(new Error('boom'))
    await expect(fetchOf(mountList())(10, 0)).rejects.toThrow('boom')
  })

  it('updates through the host updateFn then refreshes the list', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    const wrapper = mountList({ updateFn })
    await container(wrapper).props('updateFn')({ id: 3 })
    expect(updateFn).toHaveBeenCalledWith({ id: 3 })
    expect(crud.refresh).toHaveBeenCalledTimes(1)
  })

  it('does not refresh when the host update fails', async () => {
    const updateFn = vi.fn().mockRejectedValue(new Error('nope'))
    const wrapper = mountList({ updateFn })
    await expect(container(wrapper).props('updateFn')({ id: 3 })).rejects.toThrow('nope')
    expect(crud.refresh).not.toHaveBeenCalled()
  })

  it('exposes refresh which delegates to the container', () => {
    const wrapper = mountList()
    wrapper.vm.refresh()
    expect(crud.refresh).toHaveBeenCalledTimes(1)
  })
})

describe('AssetList search toolbar', () => {
  it('renders no toolbar unless searchable or card view is enabled', () => {
    expect(slotEl(mountList(), 'add-controls').exists()).toBe(false)
  })

  it.each([
    [constants.CMDB, 'ci:2'],
    [constants.ASSET, 'asset:2'],
    [constants.ASSET_SOFTWARE, 'asset_software:2'],
  ])('%s heading reads %s', (moduleName, heading) => {
    const wrapper = mountList({ searchable: true, moduleName })
    expect(wrapper.find('h5').text()).toBe(heading)
  })

  it('shows the saved-search selector unless hidden', () => {
    expect(mountList({ searchable: true }).find('[data-name="FlotoSearchSelector"]').exists()).toBe(
      true
    )
    expect(
      mountList({ searchable: true, hideSearchSelector: true })
        .find('[data-name="FlotoSearchSelector"]')
        .exists()
    ).toBe(false)
  })

  it('lets the host replace the heading+selector via the search-selector slot', () => {
    const wrapper = mountList(
      { searchable: true },
      { slots: { 'search-selector': '<b class="custom">mine</b>' } }
    )
    expect(wrapper.find('.custom').exists()).toBe(true)
    expect(wrapper.find('h5').exists()).toBe(false)
    expect(wrapper.find('[data-name="FlotoSearchSelector"]').exists()).toBe(false)
    expect(container(wrapper).props('immediate')).toBe(true)
  })

  it('omits the search bar when only the card toggle is enabled', () => {
    const wrapper = mountList({ cardView: true })
    expect(wrapper.find('[data-name="FlotoSearchBar"]').exists()).toBe(false)
    expect(stubProps(wrapper, 'ViewModeToggle')).toMatchObject({ storageKey: '' })
  })

  it('binds selector-derived defaults onto the search bar', async () => {
    const wrapper = mountList({ searchable: true, notifyOnDefaultChange: true })
    expect(stubProps(wrapper, 'FlotoSearchBar')).toMatchObject({
      defaultValue: [],
      shouldNotifyOnDefaultChange: true,
      moduleName: 'asset',
      allowSaveSearch: false,
      persistCriteria: false,
    })
    const quals = [{ paramName: 'x' }]
    wrapper
      .findComponent({ name: 'FlotoSearchSelector' })
      .vm.$emit('change', { id: 1, qualifications: quals })
    await nextTick()
    expect(stubProps(wrapper, 'FlotoSearchBar').defaultValue).toEqual(quals)
  })

  it('does not set selector defaults when the selector is hidden, and honours searchBarProps', () => {
    const wrapper = mountList({
      searchable: true,
      hideSearchSelector: true,
      searchBarProps: { allowKeywords: false },
    })
    const props = stubProps(wrapper, 'FlotoSearchBar')
    expect(props).not.toHaveProperty('defaultValue')
    expect(props).not.toHaveProperty('shouldNotifyOnDefaultChange')
    expect(props.allowKeywords).toBe(false)
  })

  it('applies new criteria, refreshes the list and uses them for the next fetch', async () => {
    const wrapper = mountList({ searchable: true })
    const criteria = { module: 'asset', quals: [{ paramName: 'hostName' }] }
    wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', criteria)
    expect(crud.refreshList).toHaveBeenCalledTimes(1)
    await container(wrapper).props('fetchFn')(10, 0)
    expect(mocks.searchAssetsApi.mock.calls[0][1]).toEqual(criteria)
  })

  it.each([
    ['spam_folder', true],
    ['archived', true],
    ['archive', true],
    ['open_assets', false],
    [undefined, false],
  ])('search bar wrapper is invisible for saved search "%s": %s', async (systemName, hidden) => {
    const wrapper = mountList({ searchable: true })
    wrapper
      .findComponent({ name: 'FlotoSearchSelector' })
      .vm.$emit('change', { id: 1, systemName, qualifications: [] })
    await nextTick()
    const box = wrapper.find('[data-name="FlotoSearchBar"]').element.parentElement
    expect(box.classList.contains('invisible')).toBe(hidden)
  })

  it('shows the view toggle only when uncontrolled, and drives the mode from it', async () => {
    const wrapper = mountList({ searchable: true, cardView: true, viewModeStorageKey: 'k' })
    expect(stubProps(wrapper, 'ViewModeToggle')).toMatchObject({
      storageKey: 'k',
      modelValue: 'list',
    })
    const controlled = mountList({ searchable: true, cardView: true, viewMode: 'card' })
    expect(controlled.find('[data-name="ViewModeToggle"]').exists()).toBe(false)
  })

  it.each([
    [true, 'mb-4', 'my-4'],
    [false, 'my-4', 'mb-4'],
  ])('compactToolbar=%s uses %s and not %s', (compactToolbar, present, absent) => {
    const classes = mountList({ searchable: true, compactToolbar }).find('.gap-3').classes()
    expect(classes).toContain(present)
    expect(classes).not.toContain(absent)
  })
})

describe('AssetList saved-search switching', () => {
  const quals = [{ paramName: 'status' }]

  it('rebuilds criteria from the selected search and refreshes the list', async () => {
    const wrapper = mountList({ searchable: true })
    mocks.transformCriterias.mockClear()
    wrapper
      .findComponent({ name: 'FlotoSearchSelector' })
      .vm.$emit('change', { id: 1, qualifications: quals })
    await nextTick()
    expect(mocks.transformCriterias).toHaveBeenCalledWith('asset', quals)
    expect(crud.refresh).toHaveBeenCalledTimes(1)
    await container(wrapper).props('fetchFn')(10, 0)
    expect(mocks.searchAssetsApi.mock.calls[0][1]).toEqual({ module: 'asset', quals })
  })

  it('treats a search without qualifications as an empty filter', async () => {
    const wrapper = mountList({ searchable: true })
    mocks.transformCriterias.mockClear()
    wrapper.findComponent({ name: 'FlotoSearchSelector' }).vm.$emit('change', { id: 1 })
    await nextTick()
    expect(mocks.transformCriterias).toHaveBeenCalledWith('asset', [])
  })

  it('ignores re-selecting the same saved search but reacts to a different one', async () => {
    const wrapper = mountList({ searchable: true })
    const selector = wrapper.findComponent({ name: 'FlotoSearchSelector' })
    selector.vm.$emit('change', { id: 1, qualifications: quals })
    await nextTick()
    selector.vm.$emit('change', { id: 1, qualifications: [{ paramName: 'other' }] })
    await nextTick()
    expect(crud.refresh).toHaveBeenCalledTimes(1)
    selector.vm.$emit('change', { id: 2, qualifications: quals })
    await nextTick()
    expect(crud.refresh).toHaveBeenCalledTimes(2)
  })

  it('does nothing when the selection is cleared', async () => {
    const wrapper = mountList({ searchable: true })
    const selector = wrapper.findComponent({ name: 'FlotoSearchSelector' })
    selector.vm.$emit('change', { id: 1, qualifications: quals })
    await nextTick()
    crud.refresh.mockClear()
    selector.vm.$emit('change', null)
    await nextTick()
    expect(crud.refresh).not.toHaveBeenCalled()
  })

  it('ignores saved searches entirely when the selector is hidden', async () => {
    const wrapper = mountList({ searchable: true, hideSearchSelector: true })
    wrapper.vm.$.setupState.currentSelectedSearch = { id: 1, qualifications: quals }
    await nextTick()
    expect(crud.refresh).not.toHaveBeenCalled()
  })
})

describe('AssetList cell rendering', () => {
  const cell = (slot, item, props = {}) => {
    crud.only = slot
    return slotEl(mountList(props, { item }), slot)
  }

  it.each([
    ['ipAddress', { ipAddress: '10.0.0.1' }, '10.0.0.1'],
    ['ipAddress', {}, '---'],
    ['hostName', { hostName: 'srv1' }, 'srv1'],
    ['hostName', {}, '---'],
    ['version', { version: '2.1' }, '2.1'],
    ['version', {}, '---'],
    ['agentName', { agentName: 'ag' }, 'ag'],
    ['agentName', {}, '---'],
    ['barcode', { barCode: 'BC1' }, 'BC1'],
    ['barcode', {}, '---'],
    ['computerUuid', { computerUuid: 'u-1' }, 'u-1'],
    ['computerUuid', {}, '---'],
    ['domainName', { domainName: 'corp' }, 'corp'],
    ['domainName', {}, '---'],
    ['tags', { tags: ['a', 'b'] }, 'a, b'],
    ['tags', { tags: [] }, '---'],
    ['tags', {}, '---'],
    ['origin', { origin: 'manual' }, 'manual'],
    ['origin', {}, '---'],
    ['availableQuantity', { availableQuantity: 4 }, '4'],
    ['createdTime', { createdAt: 5, createdTime: 6 }, 'dt:5'],
    ['createdTime', { createdTime: 6 }, 'dt:6'],
    ['lastDiscoveredTime', { lastDiscoveredTime: 7 }, 'dt:7'],
    ['lastDiscoveredTime', {}, '---'],
    ['assignmentTime', { assignmentTime: 8 }, 'dt:8'],
    ['assignmentTime', {}, '---'],
    ['acquitionTime', { acquitionTime: 9 }, 'dt:9'],
    ['acquitionTime', {}, '---'],
    ['updatedTime', { updatedAt: 1, updatedTime: 2 }, 'dt:1'],
    ['updatedTime', { updatedTime: 2 }, 'dt:2'],
    ['updatedTime', {}, '---'],
    ['lastAgentSyncTime', { lastAgentSyncTime: 3 }, 'dt:3'],
    ['lastAgentSyncTime', { lastAgentSyncTime: 0 }, '---'],
    ['lastQRAndBarcodeScanDate', { lastQRAndBarcodeScanDate: 4 }, 'dt:4'],
    ['lastQRAndBarcodeScanDate', {}, '---'],
    ['approvalStatus', { approvalStatus: 'approved' }, 'approved'],
    ['approvalStatus', {}, '---'],
    ['ciApprovalStatus', { ciApprovalStatus: 'pending' }, 'pending'],
    ['ciApprovalStatus', {}, '---'],
    ['checkerApprovalStatus', { checkerApprovalStatus: 'rejected' }, 'rejected'],
    ['checkerApprovalStatus', {}, '---'],
    // property-group columns: filled, then missing group, then missing field
    ['HardwarePropertyGroup.auditDate', { HardwarePropertyGroup: { auditDate: 1 } }, 'dt:1'],
    ['HardwarePropertyGroup.auditDate', {}, '---'],
    [
      'HardwarePropertyGroup.warrentyExpirationDate',
      { HardwarePropertyGroup: { warrentyExpirationDate: 2 } },
      'dt:2',
    ],
    ['HardwarePropertyGroup.warrentyExpirationDate', { HardwarePropertyGroup: {} }, '---'],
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
    ['EoslPropertyGroup.eoslStatus', { EoslPropertyGroup: { eoslStatus: 'active' } }, 'active'],
    ['EoslPropertyGroup.eoslStatus', {}, '---'],
    ['EoslPropertyGroup.releaseDate', { EoslPropertyGroup: { releaseDate: 1 } }, 'dt:1'],
    ['EoslPropertyGroup.releaseDate', {}, '---'],
    [
      'EoslPropertyGroup.endOfActiveSupportDate',
      { EoslPropertyGroup: { endOfActiveSupportDate: 2 } },
      'dt:2',
    ],
    ['EoslPropertyGroup.endOfActiveSupportDate', {}, '---'],
    ['EoslPropertyGroup.endOfLifeDate', { EoslPropertyGroup: { endOfLifeDate: 3 } }, 'dt:3'],
    ['EoslPropertyGroup.endOfLifeDate', {}, '---'],
    [
      'EoslPropertyGroup.endOfExtendedSupportDate',
      { EoslPropertyGroup: { endOfExtendedSupportDate: 4 } },
      'dt:4',
    ],
    ['EoslPropertyGroup.endOfExtendedSupportDate', {}, '---'],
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
    expect(stubProps(el, 'ManufacturerPicker')).toMatchObject({
      modelValue: 42,
      disabled: '',
      textOnly: '',
    })
    expect(el.text()).not.toContain('---')
  })

  it('shows a read-only hertz picker for the CPU speed when set', () => {
    const el = cell('ComputerPropertyGroup.cpuSpeed', { ComputerPropertyGroup: { cpuSpeed: 3 } })
    expect(stubProps(el, 'HertzPicker')).toMatchObject({ modelValue: 3, unit: 'ghz' })
  })

  it.each([
    ['assetTypeId', 'FlotoAssetTypePicker', { assetTypeId: 4 }, { modelValue: 4 }],
    ['ciTypeId', 'FlotoCITypePicker', { ciTypeId: 6 }, { modelValue: 6 }],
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
    ['swTypeId', 'SoftwareTypePicker', { swTypeId: 5 }, { modelValue: 5 }],
    [
      'swCategoryId',
      'FlotoCategoryPicker',
      { swCategoryId: 7 },
      { modelValue: 7, moduleName: constants.ASSET_SOFTWARE },
    ],
    ['locationId', 'FlotoLocationPicker', { locationId: 8 }, { modelValue: 8 }],
    [
      'assignedDepartmentId',
      'FlotoDepartmentPicker',
      { assignedDepartmentId: 9 },
      { modelValue: 9, moduleName: constants.ASSET },
    ],
    ['companyId', 'CompanyPicker', { companyId: 10 }, { modelValue: 10 }],
    ['assetGroupId', 'AssetGroupPicker', { assetGroupId: 11 }, { modelValue: 11 }],
    [
      'ciGroupId',
      'AssetGroupPicker',
      { ciGroupId: 12 },
      { modelValue: 12, moduleName: constants.CMDB },
    ],
    ['assetCondition', 'AssetConditionPicker', { assetCondition: 'good' }, { modelValue: 'good' }],
    ['updatedById', 'FlotoUserDrawer', { lastUpdatedByData: { id: 3 } }, { user: { id: 3 } }],
    ['createdById', 'FlotoUserDrawer', { createdBy: 14 }, { userId: 14 }],
    [
      'lastQRAndBarcodeScanBy',
      'FlotoRequesterPicker',
      { lastQRAndBarcodeScanBy: 15 },
      { modelValue: 15 },
    ],
  ])('%s cell binds %s from the item', (slot, stub, item, expected) => {
    expect(stubProps(cell(slot, item), stub)).toMatchObject(expected)
  })

  it.each([
    ['assignedUserIds', {}, 'FlotoRequesterPicker'],
    ['assetCondition', {}, 'AssetConditionPicker'],
    ['lastQRAndBarcodeScanBy', { lastQRAndBarcodeScanBy: 0 }, 'FlotoRequesterPicker'],
  ])('%s cell passes undefined (not a falsy value) when unset', (slot, item, stub) => {
    expect(stubProps(cell(slot, item), stub)).not.toHaveProperty('modelValue')
  })

  it.each([
    ['asset', { statusId: 3, ciStatusId: 5 }, { moduleName: constants.ASSET, modelValue: 3 }],
    [constants.CMDB, { statusId: 3, ciStatusId: 5 }, { moduleName: constants.CMDB, modelValue: 5 }],
  ])('status cell for %s picks the right status field and module', (moduleName, item, expected) => {
    expect(stubProps(cell('statusId', item, { moduleName }), 'FlotoStatusPicker')).toMatchObject(
      expected
    )
  })

  it.each([
    ['asset_hardware', constants.ASSET],
    [constants.ASSET_SOFTWARE, constants.ASSET],
    [constants.ASSET_NON_IT, constants.ASSET],
    [constants.ASSET_CONSUMABLE, constants.ASSET],
    [constants.CMDB, constants.CMDB],
    [constants.ASSET, constants.ASSET],
  ])('category cell for %s uses the %s category tree', (moduleName, parent) => {
    const el = cell('categoryId', { categoryId: 1 }, { moduleName })
    expect(stubProps(el, 'FlotoCategoryPicker')).toMatchObject({
      modelValue: 1,
      moduleName: parent,
    })
  })

  it.each([
    [constants.ASSET, 'assetTypeId', 'FlotoAssetTypePicker'],
    [constants.CMDB, 'ciTypeId', 'FlotoCITypePicker'],
  ])('type cell on %s is dropped when %s is hidden', (moduleName, key, picker) => {
    const shown = mountList({ moduleName }, { item: { assetTypeId: 1, ciTypeId: 1 } })
    expect(slotEl(shown, key).find(`[data-name="${picker}"]`).exists()).toBe(true)
    const hidden = mountList(
      { moduleName, hiddenColumns: [key] },
      { item: { assetTypeId: 1, ciTypeId: 1 } }
    )
    expect(slotEl(hidden, key).exists()).toBe(false)
  })

  it('does not render the last-discovered cell when that column is hidden', () => {
    const wrapper = mountList(
      { hiddenColumns: ['lastDiscoveredTime'] },
      { item: { lastDiscoveredTime: 1 } }
    )
    expect(slotEl(wrapper, 'lastDiscoveredTime').exists()).toBe(false)
  })

  it('shows the type icon alongside the asset type picker', () => {
    const el = cell('assetTypeId', { assetTypeId: 4 })
    expect(stubProps(el, 'AssetTypeIcon')).toMatchObject({ assetTypeId: 4, size: 'md' })
  })

  it.each([
    [
      'asset',
      { id: 1, name: 'A-1', displayName: 'Laptop', ciName: 'C-1', ciDisplayName: 'Server' },
      { name: 'A-1', subject: 'Laptop' },
    ],
    [
      constants.CMDB,
      { id: 1, name: 'A-1', displayName: 'Laptop', ciName: 'C-1', ciDisplayName: 'Server' },
      { name: 'C-1', subject: 'Server' },
    ],
  ])('title cell for %s shows the right identity', (moduleName, item, expected) => {
    expect(stubProps(cell('displayName', item, { moduleName }), 'ResourceListTitle')).toMatchObject(
      {
        ...expected,
        createdAt: 0,
        internalLink: true,
      }
    )
  })

  it('does not link the title internally when linkable is off', () => {
    const el = cell('displayName', { id: 1 }, { linkable: false })
    expect(stubProps(el, 'ResourceListTitle').internalLink).toBe(false)
  })

  it.each([
    ['asset', { id: '100:hardware' }, 'asset.view', { id: '100', assetType: 'hardware' }],
    ['asset_software', { id: 7 }, 'asset.view', { id: 7, assetType: 'asset_software' }],
    [constants.CMDB, { id: '5:server' }, 'cmdb.view', { id: '5', ciType: constants.CMDB }],
    [constants.CMDB, { id: 9 }, 'cmdb.view', { id: 9, ciType: constants.CMDB }],
  ])('title link for %s item %j routes to %s', (moduleName, item, route, params) => {
    const link = stubProps(cell('displayName', item, { moduleName }), 'ResourceListTitle').link
    expect(link).toEqual({ name: route, params })
  })

  it.each([
    [{ barCode: 'B1' }, false, true],
    [{}, true, true],
    [{}, false, false],
  ])('barcode/QR cell for %j (qrSupport=%s) renders renderer: %s', (item, qr, renders) => {
    mocks.tenantPrefrences.qrCodeSupport = qr
    const el = cell('barcodeAndQrcode', { ...item, model: 'asset_hardware' })
    expect(el.find('[data-name="BarcodeQrcodeRenderer"]').exists()).toBe(renders)
    if (renders) {
      expect(stubProps(el, 'BarcodeQrcodeRenderer')).toMatchObject({ moduleName: 'asset_hardware' })
    } else {
      expect(el.text()).toBe('---')
    }
  })

  it('renders the tags tooltip with the joined tags', () => {
    expect(
      cell('tags', { tags: ['x', 'y'] })
        .find('span')
        .attributes('title')
    ).toBe('x, y')
  })

  it('toggling ignore-version updates the item through the container', () => {
    const item = { id: 1, ignoreVersion: false }
    const wrapper = mountList({}, { item })
    const sw = wrapper.findComponent({ name: 'MSwitch' })
    expect(stubProps(wrapper, 'MSwitch')).toMatchObject({ modelValue: false, size: 'small' })
    sw.vm.$emit('update:model-value', true)
    expect(crud.update).toHaveBeenCalledWith(item)
  })
})

describe('AssetList actions cell', () => {
  const actionsCell = (props = {}, opts = {}) =>
    slotEl(mountList(props, { item: { id: 5 }, ...opts }), 'actions')

  it('renders a delete button wired to remove, with the localised confirmation', () => {
    const wrapper = mountList({}, { item: { id: 5 } })
    const btn = slotEl(wrapper, 'actions').findComponent({ name: 'FlotoDeleteBtn' })
    expect(JSON.parse(btn.attributes('data-props'))).toMatchObject({
      onlyIcon: '',
      size: 'lg',
      message: 'confirm_delete_item',
    })
    btn.vm.$emit('confirm')
    expect(crud.remove).toHaveBeenCalledTimes(1)
  })

  it.each([
    [true, true],
    [false, false],
  ])('disabled=%s disables the delete button: %s', (disabled, expected) => {
    const props = JSON.parse(
      actionsCell({ disabled }).find('[data-name="FlotoDeleteBtn"]').attributes('data-props')
    )
    expect(Boolean(props.disabled) || props.disabled === '').toBe(expected)
  })

  it.each([
    [true, 'hover-action-container'],
    [false, null],
  ])('hoverableActions=%s -> class %s', (hoverableActions, cls) => {
    const td = actionsCell({ hoverableActions }).find('td')
    expect(td.classes().includes('hover-action-container')).toBe(Boolean(cls))
  })

  it('replaces the default delete button with the host action slot and supports sticking', async () => {
    let api
    const wrapper = track(
      mount(AssetList, {
        props: { moduleName: 'asset' },
        slots: {
          action: (slotProps) => {
            api = slotProps
            return h('span', { class: 'mine' }, `item:${slotProps.item.id}`)
          },
        },
        global: { stubs: stubs() },
      })
    )
    crud.item = { id: 5 }
    await wrapper.vm.$forceUpdate()
    await nextTick()
    const cell = slotEl(wrapper, 'actions')
    expect(cell.find('.mine').text()).toBe('item:5')
    expect(cell.find('[data-name="FlotoDeleteBtn"]').exists()).toBe(false)

    api.stickAction()
    await nextTick()
    expect(cell.find('td').classes()).toContain('sticky-action')
    api.unstickAction()
    await nextTick()
    expect(cell.find('td').classes()).not.toContain('sticky-action')
  })
})

describe('AssetList card view', () => {
  const settle = async () => {
    vi.advanceTimersByTime(100)
    await nextTick()
  }

  beforeEach(() => {
    vi.useFakeTimers()
  })

  it('renders the table, not cards, until card mode is chosen', () => {
    const wrapper = mountList({ cardView: true }, { items: [{ id: 1 }] })
    expect(container(wrapper).props('asTable')).toBe(true)
    expect(wrapper.find('.card').exists()).toBe(false)
  })

  it('shows a card skeleton while switching to cards, then the cards', async () => {
    const wrapper = mountList(
      { cardView: true, viewMode: 'list' },
      { items: [{ id: 1 }, { id: 2 }] }
    )
    await wrapper.setProps({ viewMode: 'card' })
    expect(wrapper.find('[data-name="FlotoCardSkeleton"]').exists()).toBe(true)
    expect(wrapper.find('[data-name="FlotoTableSkeleton"]').exists()).toBe(false)
    await settle()
    expect(wrapper.find('[data-name="FlotoCardSkeleton"]').exists()).toBe(false)
    expect(container(wrapper).props('asTable')).toBe(false)
    expect(wrapper.findAll('.card').map((c) => c.attributes('data-id'))).toEqual(['1', '2'])
  })

  it('shows a table skeleton while switching back to the table', async () => {
    const wrapper = mountList({ cardView: true, viewMode: 'card' }, { items: [{ id: 1 }] })
    await wrapper.setProps({ viewMode: 'list' })
    expect(wrapper.find('[data-name="FlotoTableSkeleton"]').exists()).toBe(true)
    await settle()
    expect(wrapper.find('[data-name="FlotoTableSkeleton"]').exists()).toBe(false)
    expect(container(wrapper).props('asTable')).toBe(true)
  })

  it('switches mode from the built-in toggle', async () => {
    const wrapper = mountList({ cardView: true }, { items: [{ id: 1 }] })
    wrapper.findComponent({ name: 'ViewModeToggle' }).vm.$emit('update:modelValue', 'card')
    await nextTick()
    await settle()
    expect(wrapper.find('.card').exists()).toBe(true)
  })

  it('never goes into card mode unless the cardView prop is set', async () => {
    const wrapper = mountList({ viewMode: 'card' }, { items: [{ id: 1 }] })
    await settle()
    expect(wrapper.find('.card').exists()).toBe(false)
    expect(container(wrapper).props('asTable')).toBe(true)
  })

  it('hands the cards the filtered columns, module and selection state', async () => {
    crud.selectedItemIds = [2]
    const wrapper = mountList(
      {
        cardView: true,
        viewMode: 'card',
        selectable: true,
        cardHiddenColumns: ['statusId'],
        moduleName: constants.ASSET_HARDWARE,
      },
      { items: [{ id: 1 }, { id: 2 }] }
    )
    await settle()
    const cards = wrapper.findAllComponents({ name: 'AssetCardItem' })
    expect(cards.map((c) => c.props('isSelected'))).toEqual([false, true])
    expect(cards[0].props('selectable')).toBe(true)
    expect(cards[0].props('moduleName')).toBe(constants.ASSET_HARDWARE)
    const keys = cards[0].props('columns').map((c) => c.key)
    expect(keys).not.toContain('statusId')
    expect(keys).toContain('assetTypeId')
    cards[1].vm.$emit('toggle-select')
    expect(crud.toggleSelectItem).toHaveBeenCalledWith({ id: 2 })
  })

  it.each([
    ['asset', { id: 3 }, true, { name: 'asset.view', params: { id: 3, assetType: 'asset' } }],
    [
      constants.CMDB,
      { id: 3 },
      true,
      { name: 'cmdb.view', params: { id: 3, ciType: constants.CMDB } },
    ],
    ['asset', { id: 3 }, false, ''],
  ])('card link for %s (linkable=%s)', async (moduleName, item, linkable, expected) => {
    const wrapper = mountList(
      { cardView: true, viewMode: 'card', moduleName, linkable },
      { items: [item] }
    )
    await settle()
    expect(wrapper.findComponent({ name: 'AssetCardItem' }).props('link')).toEqual(expected)
  })

  it('falls back to no link when routing throws', async () => {
    mocks.getModuleRoute.mockImplementation(() => {
      throw new Error('no route')
    })
    const wrapper = mountList({ cardView: true, viewMode: 'card' }, { items: [{ id: 3 }] })
    await settle()
    expect(wrapper.findComponent({ name: 'AssetCardItem' }).props('link')).toBe('')
  })

  it('shows card actions only when hasActions, and delete removes that card item', async () => {
    const without = mountList({ cardView: true, viewMode: 'card' }, { items: [{ id: 3 }] })
    await settle()
    expect(without.find('[data-name="FlotoDeleteBtn"]').exists()).toBe(false)

    const wrapper = mountList(
      { cardView: true, viewMode: 'card', hasActions: true },
      { items: [{ id: 3 }] }
    )
    await settle()
    wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(crud.remove).toHaveBeenCalledWith({ id: 3 })
  })

  it('renders the host action slot inside each card', async () => {
    const wrapper = track(
      mount(AssetList, {
        props: { moduleName: 'asset', cardView: true, viewMode: 'card', hasActions: true },
        slots: {
          action: `<template #action="{ item }"><b class="mine">{{ item.id }}</b></template>`,
        },
        global: { stubs: stubs() },
      })
    )
    crud.items = [{ id: 8 }]
    await wrapper.vm.$forceUpdate()
    await settle()
    expect(wrapper.find('.card .mine').text()).toBe('8')
    expect(wrapper.find('.card [data-name="FlotoDeleteBtn"]').exists()).toBe(false)
  })
})
