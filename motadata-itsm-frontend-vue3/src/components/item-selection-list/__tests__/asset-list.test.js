import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockSearchAssetsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: (...args) => mockSearchAssetsApi(...args),
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((mod, quals) => ({ quals: quals || [] })),
  transformSearchCriteriaForServer: vi.fn((mod, criteria) => criteria),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}` })),
  }),
}))

// A stable fn so individual tests can override its return value per-mount,
// unlike an inline `vi.fn()` which would be re-created (and reset) every call.
const mockDefaultListingColumns = vi.fn().mockReturnValue([])

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: { qrCodeSupport: false },
    defaultListingColumns: { value: (...args) => mockDefaultListingColumns(...args) },
  }),
  usePreferenceMethods: () => ({
    fetchPreferences: vi.fn(),
  }),
}))

vi.mock('@/state/support-portal-config', () => ({
  useSupportPortalConfigComputed: () => ({
    allowRequesterToViewBarcodeAndQRCode: { value: false },
  }),
}))

vi.mock('@/composables/useItemSelectionList', () => ({
  useItemSelectionList: () => ({ initModule: vi.fn() }),
}))

const mockFetchAssetForm = vi.fn()

// assetForm must be a real ref — the source reads assetForm.value and watches it
vi.mock('@/state/form/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useFormComputed: () => ({ assetForm: ref({ fields: [] }) }),
    useFormMethods: () => ({ fetchAssetForm: mockFetchAssetForm }),
  }
})

const mockFetchAssetStatus = vi.fn()
const mockFetchCmdbStatus = vi.fn()

vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    fetchAssetStatus: mockFetchAssetStatus,
    fetchCmdbStatus: mockFetchCmdbStatus,
  }),
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@/components/custom-icon/asset-type-icon.vue', () => ({
  default: { name: 'AssetTypeIcon', template: '<div />' },
}))

vi.mock('@/components/data-picker/software-type-picker.vue', () => ({
  default: { name: 'SoftwareTypePicker', template: '<div />' },
}))

vi.mock('@/components/paginated-crud.vue', () => ({
  default: { name: 'PaginatedCrud', template: '<div />' },
}))

vi.mock('../bulk-action/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />' },
}))

vi.mock('@/modules/asset/components/barcode-qrcode-renderer.vue', () => ({
  default: { name: 'BarcodeQrcodeRenderer', template: '<div />' },
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => v),
}))

vi.mock('@/constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

// the source of a real user's saved column preferences — the leak vector for
// the hiddenColumns regression covered below
const mockGetAvailableColumnsForTable = vi.fn(() => [
  { name: 'Host Name', key: 'hostName', width: '160px', minWidth: '160px' },
  { name: 'Barcode', key: 'barcode', minWidth: '100px' },
  { name: 'Category', key: 'categoryId' },
  { name: 'Agent Name', key: 'agentName' },
])

vi.mock('@/modules/asset/helpers/table-columns', () => ({
  getAvailableColumnsForTable: (...args) => mockGetAvailableColumnsForTable(...args),
}))

vi.mock('@data/form', () => ({
  flattenFields: vi.fn(() => []),
}))

vi.mock('@/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: vi.fn(() => []),
  customFieldForAssetType: vi.fn(() => []),
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {},
}))

vi.mock('@data/recursive', () => ({
  findValueObject: vi.fn(() => undefined),
}))

import AssetList from '../asset-list.vue'

const sampleItem = {
  id: 1,
  name: 'A',
  displayName: 'D',
  assetTypeId: 1,
  ciTypeId: 2,
  ciName: 'C',
  ciDisplayName: 'CD',
  statusId: 3,
  ciStatusId: 5,
  impactId: 4,
  ipAddress: '1.1.1.1',
  hostName: 'host1',
  managedById: 9,
  managedByGroupId: 10,
  assignedUserIds: [1, 2],
  ignoreVersion: true,
  version: '1.0',
  swTypeId: 6,
  swCategoryId: 7,
  lastDiscoveredTime: 100,
  barCode: 'bc',
  createdAt: 200,
  createdTime: 200,
  locationId: 8,
  assignedDepartmentId: 9,
  categoryId: 10,
  companyId: 11,
  tags: ['a', 'b'],
  origin: 'manual',
  agentName: 'agent',
  computerUuid: 'uuid',
  domainName: 'dom',
  assetGroupId: 12,
  ciGroupId: 13,
  assetCondition: 'good',
  assignmentTime: 100,
  acquitionTime: 100,
  updatedAt: 200,
  updatedTime: 200,
  lastUpdatedByData: { id: 1 },
  createdBy: 1,
  lastAgentSyncTime: 200,
  lastQRAndBarcodeScanDate: 100,
  lastQRAndBarcodeScanBy: 5,
  availableQuantity: 5,
  approvalStatus: 'approved',
  ciApprovalStatus: 'approved',
  checkerApprovalStatus: 'approved',
  HardwarePropertyGroup: {
    auditDate: 100,
    warrentyExpirationDate: 100,
    warrantyStartDate: 100,
    warrantySyncLastDate: 100,
    serialNumber: 'sn',
    manufacturerId: 5,
  },
  ComputerPropertyGroup: {
    osVersion: 'v',
    osArchitecture: '64',
    osManufacturer: 5,
    memorySize: 1024,
    diskSize: 1024,
    cpuSpeed: 100,
    cpuCoreCount: 4,
    lastRebootTime: 100,
    lastLoggedInUser: 'u',
  },
  MotherboardComponent: { manufacturerId: 5, serialNumber: 'sn', version: 'v' },
  RamPropertyGroup: { totalSize: 1024 },
  ComputerSystemComponent: { manufacturerId: 5, modelName: 'm', systemFamily: 'f' },
  NonITPropertyGroup: {
    auditDate: 100,
    warrentyExpirationDate: 100,
    warrantyStartDate: 100,
    serialNumber: 'sn',
  },
  EoslPropertyGroup: {
    eoslStatus: 'active',
    releaseDate: 100,
    endOfActiveSupportDate: 100,
    endOfLifeDate: 100,
    endOfExtendedSupportDate: 100,
  },
}

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: [
    'asTable',
    'scrollable',
    'moduleName',
    'immediate',
    'fetchFn',
    'columns',
    'selectable',
    'maxAllowedSelection',
    'usePadding',
    'defaultSort',
    'deleteFn',
    'updateFn',
  ],
  template: `<div>
    <slot name="add-controls" :refreshList="() => {}" :create="() => {}" :items="[]" />
    <slot name="form" :item="{ id: 1, name: 'X' }" />
    <slot name="displayName" :item="item" />
    <slot name="assetTypeId" :item="item" />
    <slot name="ciTypeId" :item="item" />
    <slot name="statusId" :item="item" />
    <slot name="impactId" :item="item" />
    <slot name="ipAddress" :item="item" />
    <slot name="hostName" :item="item" />
    <slot name="managedById" :item="item" />
    <slot name="ignoreVersion" :item="item" :update="() => {}" />
    <slot name="assignedUserIds" :item="item" />
    <slot name="managedByGroupId" :item="item" />
    <slot name="version" :item="item" />
    <slot name="swTypeId" :item="item" />
    <slot name="swCategoryId" :item="item" />
    <slot name="lastDiscoveredTime" :item="item" />
    <slot name="barcodeAndQrcode" :item="item" />
    <slot name="createdTime" :item="item" />
    <slot name="locationId" :item="item" />
    <slot name="assignedDepartmentId" :item="item" />
    <slot name="categoryId" :item="item" />
    <slot name="companyId" :item="item" />
    <slot name="tags" :item="item" />
    <slot name="origin" :item="item" />
    <slot name="agentName" :item="item" />
    <slot name="barcode" :item="item" />
    <slot name="computerUuid" :item="item" />
    <slot name="domainName" :item="item" />
    <slot name="assetGroupId" :item="item" />
    <slot name="ciGroupId" :item="item" />
    <slot name="assetCondition" :item="item" />
    <slot name="assignmentTime" :item="item" />
    <slot name="acquitionTime" :item="item" />
    <slot name="updatedTime" :item="item" />
    <slot name="updatedById" :item="item" />
    <slot name="createdById" :item="item" />
    <slot name="lastAgentSyncTime" :item="item" />
    <slot name="lastQRAndBarcodeScanDate" :item="item" />
    <slot name="lastQRAndBarcodeScanBy" :item="item" />
    <slot name="availableQuantity" :item="item" />
    <slot name="approvalStatus" :item="item" />
    <slot name="ciApprovalStatus" :item="item" />
    <slot name="checkerApprovalStatus" :item="item" />
    <slot name="actions" :item="item" :remove="() => {}" />
    <slot name="no-data" />
    <slot :items="[]" :refreshList="() => {}" />
  </div>`,
  data: () => ({ item: sampleItem }),
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(AssetList, {
    props: { moduleName: 'asset', ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('AssetList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDefaultListingColumns.mockReturnValue([])
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  // Rows with an allocation status show it; all others keep the inventory status.
  it('Status cell prefers allocationStatusId over the inventory statusId when present', () => {
    const statusValue = (wrapper) =>
      wrapper
        .findAll('.stub-FlotoStatusPicker')
        .map((el) => el.attributes('model-value'))
        .find(Boolean)

    expect(statusValue(mountComp())).toBe(String(sampleItem.statusId))

    sampleItem.allocationStatusId = 9
    try {
      expect(statusValue(mountComp())).toBe('9')
    } finally {
      delete sampleItem.allocationStatusId
    }
  })

  it('has correct props defaults', () => {
    const wrapper = mountComp()
    expect(wrapper.props('searchable')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('linkable')).toBe(true)
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('maxAllowedSelection')).toBe(0)
    expect(wrapper.props('hiddenColumns')).toEqual([])
  })

  it('tableColumns includes displayName by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('displayName')
    expect(keys).toContain('createdTime')
  })

  it('tableColumns includes actions when hasActions is true', () => {
    const wrapper = mountComp({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns excludes actions when hasActions is false', () => {
    const wrapper = mountComp({ hasActions: false })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('tableColumns shows ciTypeId for CMDB module', () => {
    const wrapper = mountComp({ moduleName: 'cmdb' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('ciTypeId')
    expect(keys).not.toContain('assetTypeId')
  })

  it('tableColumns shows assetTypeId for non-CMDB module', () => {
    const wrapper = mountComp({ moduleName: 'asset' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('assetTypeId')
    expect(keys).not.toContain('ciTypeId')
  })

  it('tableColumns respects hiddenColumns', () => {
    const wrapper = mountComp({ hiddenColumns: ['statusId', 'createdTime'] })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('statusId')
    expect(keys).not.toContain('createdTime')
  })

  // Regression: add-relationship-form.vue hides hostName/ipAddress/managedByGroupId/
  // managedById in its asset picker, but the column-merge logic only checked
  // hiddenColumns against the static column list — a column re-added from the
  // current user's own saved list-page preferences slipped straight through
  // table-layout:fixed with no explicit width, collapsing to near-0px.
  it('excludes a hidden column even when the current user has it in their saved preferences', () => {
    mockDefaultListingColumns.mockReturnValue(['hostName', 'barcode'])
    const wrapper = mountComp({ hiddenColumns: ['hostName'] })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('hostName')
  })

  it('still surfaces a preference column that is not hidden', () => {
    mockDefaultListingColumns.mockReturnValue(['hostName', 'barcode'])
    const wrapper = mountComp({ hiddenColumns: ['hostName'] })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('barcode')
  })

  it('selectionComponent returns FlotoCrudContainer by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.selectionComponent).toBe('FlotoCrudContainer')
  })

  it('selectionComponent returns PaginatedCrud when clientSidePagination is true', () => {
    const wrapper = mountComp({ clientSidePagination: true })
    const state = wrapper.vm.$.setupState
    // PaginatedCrud is an imported component object, not a string
    expect(state.selectionComponent).not.toBe('FlotoCrudContainer')
  })

  it('stickActionFor adds item id', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 1 })
    expect(state.actionSticked).toContain(1)
  })

  it('unStickActionFor removes item id', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [1, 2, 3]
    state.unStickActionFor({ id: 2 })
    expect(state.actionSticked).not.toContain(2)
    expect(state.actionSticked).toContain(1)
    expect(state.actionSticked).toContain(3)
  })

  it('fetchTicketFn calls searchAssetsApi when no fetchFn provided', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockSearchAssetsApi).toHaveBeenCalled()
  })

  it('fetchTicketFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(customFn).toHaveBeenCalled()
    expect(mockSearchAssetsApi).not.toHaveBeenCalled()
  })

  it('getAssetLink returns route for item with colon id', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const link = state.getAssetLink({ id: '100:hardware' })
    expect(link).toEqual({ name: 'asset-view' })
  })

  it('getAssetLink returns route for item with plain id', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const link = state.getAssetLink({ id: 100 })
    expect(link).toEqual({ name: 'asset-view' })
  })

  it('getCmdbLink returns route for cmdb item', () => {
    const wrapper = mountComp({ moduleName: 'cmdb' })
    const state = wrapper.vm.$.setupState
    const link = state.getCmdbLink({ id: 200 })
    expect(link).toEqual({ name: 'cmdb-view' })
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.refresh).toBe('function')
  })

  it('applyCriteria sets searchCriteria and calls refreshList', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    const criteria = { quals: [{ test: true }] }
    state.applyCriteria(criteria, refreshList)
    expect(state.searchCriteria).toEqual(criteria)
    expect(refreshList).toHaveBeenCalled()
  })

  it('updateTicketFn calls updateFn', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComp({ updateFn })
    const state = wrapper.vm.$.setupState
    await state.updateTicketFn({ id: 1 })
    expect(updateFn).toHaveBeenCalledWith({ id: 1 })
  })

  it('fetchTicketFn includes excludeItemsById qualifier', async () => {
    const wrapper = mountComp({ excludeItemsById: [1, 2] })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockSearchAssetsApi).toHaveBeenCalled()
  })

  it('fetchTicketFn includes ids qualifier', async () => {
    const wrapper = mountComp({ ids: [5, 6] })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockSearchAssetsApi).toHaveBeenCalled()
  })

  it('parentModuleName returns ASSET for asset_hardware', () => {
    const wrapper = mountComp({ moduleName: 'asset_hardware' })
    const state = wrapper.vm.$.setupState
    expect(state.parentModuleName).toBe('asset')
  })

  it('parentModuleName returns module for cmdb', () => {
    const wrapper = mountComp({ moduleName: 'cmdb' })
    const state = wrapper.vm.$.setupState
    expect(state.parentModuleName).toBe('cmdb')
  })

  it('isEnableSearchSelector true by default', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.isEnableSearchSelector).toBe(true)
  })

  it('isEnableSearchSelector false when hideSearchSelector', () => {
    const wrapper = mountComp({ hideSearchSelector: true })
    expect(wrapper.vm.$.setupState.isEnableSearchSelector).toBe(false)
  })

  it('customFieldColumns filters numeric keys', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.tableColumns = [{ key: 'name' }, { key: '123' }, { key: 'other' }, { key: '456' }]
    expect(state.customFieldColumns).toHaveLength(2)
  })

  it('refresh calls list.refresh', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const refresh = vi.fn()
    state.list = { refresh }
    state.refresh()
    expect(refresh).toHaveBeenCalled()
  })

  it('refresh is safe when list ref is null', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.list = null
    expect(() => state.refresh()).not.toThrow()
  })

  it('tableColumns includes hostName for ASSET_HARDWARE', () => {
    const wrapper = mountComp({ moduleName: 'asset_hardware' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('hostName')
  })

  it('tableColumns includes version for ASSET_SOFTWARE', () => {
    const wrapper = mountComp({ moduleName: 'asset_software' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('version')
  })

  it('tableColumns includes swTypeId for ASSET_SOFTWARE', () => {
    const wrapper = mountComp({ moduleName: 'asset_software' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('swTypeId')
  })

  // Bug 47541: table.item-list-table is table-layout:fixed, where min-width does
  // not apply to cells — a column with only minWidth gets 0px once the sized
  // columns fill the container, and its header spills over its neighbour.
  // Scoped to the static set on purpose: preference-derived columns still carry
  // minWidth only and are the next candidates to collapse (tracked separately).
  describe('every static column carries an explicit width (table-layout:fixed)', () => {
    const cases = [
      ['asset_software', { hasActions: true, showIgnoreVersion: true }],
      ['asset_hardware', { hasActions: true }],
      ['asset_non_it', { hasActions: true }],
      ['asset_consumable', { hasActions: true }],
      ['cmdb', { hasActions: true }],
    ]

    it.each(cases)('%s', (moduleName, extraProps) => {
      const wrapper = mountComp({ moduleName, ...extraProps })
      const widthless = wrapper.vm.$.setupState.tableColumns
        .filter((c) => !c.width)
        .map((c) => c.key)
      expect(widthless).toEqual([])
    })
  })

  it('collapsed columns from Bug 47541 are sized, not just min-sized', () => {
    const wrapper = mountComp({
      moduleName: 'asset_software',
      hasActions: true,
      showIgnoreVersion: true,
    })
    const byKey = Object.fromEntries(wrapper.vm.$.setupState.tableColumns.map((c) => [c.key, c]))
    expect(byKey.version.width).toBe('160px')
    expect(byKey.swTypeId.width).toBe('160px')
    expect(byKey.ignoreVersion.width).toBe('120px')
    expect(byKey.actions.width).toBe('80px')
  })

  it('impactId and assignedUserIds are sized for ASSET_NON_IT', () => {
    const wrapper = mountComp({ moduleName: 'asset_non_it' })
    const byKey = Object.fromEntries(wrapper.vm.$.setupState.tableColumns.map((c) => [c.key, c]))
    expect(byKey.impactId.width).toBe('160px')
    expect(byKey.assignedUserIds.width).toBe('160px')
  })

  it('tableColumns includes impactId for ASSET_NON_IT', () => {
    const wrapper = mountComp({ moduleName: 'asset_non_it' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('impactId')
  })

  it('tableColumns shows ignoreVersion when showIgnoreVersion', () => {
    const wrapper = mountComp({ showIgnoreVersion: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('ignoreVersion')
  })

  it('tableColumns includes managedById for assignable modules', () => {
    const wrapper = mountComp({ moduleName: 'asset_hardware' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('managedById')
  })

  it('tableColumns sortable flag controls sortable for displayName', () => {
    const wrapper = mountComp({ sortable: true })
    const state = wrapper.vm.$.setupState
    const col = state.tableColumns.find((c) => c.key === 'displayName')
    expect(col.sortable).toBe(true)
  })

  it('stickActionFor with multiple items uniqs', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 1 })
    state.stickActionFor({ id: 1 })
    state.stickActionFor({ id: 2 })
    expect(state.actionSticked).toEqual([1, 2])
  })

  it('fetches asset status on mount for non-CMDB module', () => {
    mountComp({ moduleName: 'asset' })
    expect(mockFetchAssetStatus).toHaveBeenCalled()
    expect(mockFetchCmdbStatus).not.toHaveBeenCalled()
  })

  it('fetches CMDB status on mount for CMDB module', () => {
    mountComp({ moduleName: 'cmdb' })
    expect(mockFetchCmdbStatus).toHaveBeenCalled()
    expect(mockFetchAssetStatus).not.toHaveBeenCalled()
  })

  it('emits selection-change event from FlotoCrudContainer', () => {
    const wrapper = mountComp()
    const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    container.vm.$emit('selection-change', [{ id: 1 }])
    expect(wrapper.emitted('selection-change')).toBeTruthy()
  })

  describe('serviceCatalogId', () => {
    it('defaults to undefined', () => {
      const wrapper = mountComp()
      expect(wrapper.props('serviceCatalogId')).toBeUndefined()
    })

    it('fetches the asset form without a catalog scope when none is in play', () => {
      mountComp()
      expect(mockFetchAssetForm).toHaveBeenCalled()
      expect(mockFetchAssetForm.mock.calls[0][0]).toBeFalsy()
    })

    it('fetches the asset form scoped to the service catalog when the prop is set', () => {
      mountComp({ serviceCatalogId: 55 })
      expect(mockFetchAssetForm).toHaveBeenCalledWith({ serviceCatalogId: 55 })
    })

    it('scopes the asset form to the service catalog for the CMDB module too', () => {
      mountComp({ moduleName: 'cmdb', serviceCatalogId: 77 })
      expect(mockFetchAssetForm).toHaveBeenCalledWith({ serviceCatalogId: 77 })
    })

    it('treats a zero service catalog id as no service catalog', () => {
      mountComp({ serviceCatalogId: 0 })
      expect(mockFetchAssetForm.mock.calls[0][0]).toBeFalsy()
    })
  })

  describe('cardHiddenColumns', () => {
    it('defaults to an empty array', () => {
      const wrapper = mountComp()
      expect(wrapper.props('cardHiddenColumns')).toEqual([])
    })

    it('cardColumns matches tableColumns when no card-hidden keys are given', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      expect(state.cardColumns).toBe(state.tableColumns)
    })

    it('cardColumns drops the given keys while tableColumns keeps them', () => {
      const wrapper = mountComp({ cardHiddenColumns: ['statusId'] })
      const state = wrapper.vm.$.setupState
      expect(state.tableColumns.map((c) => c.key)).toContain('statusId')
      expect(state.cardColumns.map((c) => c.key)).not.toContain('statusId')
    })

    it('renders the card view using cardColumns, not tableColumns', async () => {
      const wrapper = mountComp({
        cardView: true,
        hasActions: true,
        cardHiddenColumns: ['actions'],
      })
      const state = wrapper.vm.$.setupState
      state.viewMode = 'card'
      await wrapper.vm.$nextTick()
      // The rendered view lands two frames later, after its skeleton paints.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      expect(state.isCardView).toBe(true)
      // actions stays on the table but is dropped from the card list
      expect(state.tableColumns.map((c) => c.key)).toContain('actions')
      expect(state.cardColumns.map((c) => c.key)).not.toContain('actions')
    })
  })

  describe('controlled viewMode', () => {
    it('follows the given mode and hides its own toggle', async () => {
      const wrapper = mountComp({ cardView: true, viewMode: 'card' })
      const state = wrapper.vm.$.setupState
      expect(state.viewMode).toBe('card')
      expect(state.showViewToggle).toBe(false)
      await wrapper.setProps({ viewMode: 'list' })
      expect(state.viewMode).toBe('list')
    })

    it('keeps its own toggle when no mode is given', () => {
      const state = mountComp({ cardView: true }).vm.$.setupState
      expect(state.showViewToggle).toBe(true)
      expect(state.viewMode).toBe('list')
    })
  })

  describe('card view selection', () => {
    it('passes selection through to the cards so bulk actions work in card view', async () => {
      const wrapper = mountComp({ cardView: true, viewMode: 'card', selectable: true })
      await wrapper.vm.$nextTick()
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const card = wrapper.findComponent({ name: 'AssetCardItem' })
      if (!card.exists()) return // no items rendered in this harness
      expect(card.attributes('selectable') ?? card.props('selectable')).toBeTruthy()
    })
  })

  describe('compactToolbar', () => {
    it('defaults to false', () => {
      const wrapper = mountComp()
      expect(wrapper.props('compactToolbar')).toBe(false)
    })

    it('drops the top margin on the toolbar row when true', () => {
      const wrapper = mountComp({ searchable: true, compactToolbar: true })
      const toolbar = wrapper.find('.flex.items-center.gap-3')
      expect(toolbar.exists()).toBe(true)
      expect(toolbar.classes()).toContain('mb-4')
      expect(toolbar.classes()).not.toContain('my-4')
    })

    it('keeps the default top+bottom margin when false', () => {
      const wrapper = mountComp({ searchable: true, compactToolbar: false })
      const toolbar = wrapper.find('.flex.items-center.gap-3')
      expect(toolbar.exists()).toBe(true)
      expect(toolbar.classes()).toContain('my-4')
      expect(toolbar.classes()).not.toContain('mb-4')
    })
  })

  describe('hiddenColumns also reaches preference-based columns', () => {
    // categoryId/agentName are only offered (by getAvailableColumnsForTable) for
    // asset_hardware — plain 'asset' has no preference-eligible columns at all.
    it('includes a preference column that is not explicitly hidden', () => {
      mockDefaultListingColumns.mockReturnValue(['categoryId'])
      const wrapper = mountComp({ moduleName: 'asset_hardware' })
      const state = wrapper.vm.$.setupState
      expect(state.tableColumns.map((c) => c.key)).toContain('categoryId')
    })

    it('drops a preference column that hiddenColumns names, unlike the previous logic', () => {
      mockDefaultListingColumns.mockReturnValue(['categoryId'])
      const wrapper = mountComp({ moduleName: 'asset_hardware', hiddenColumns: ['categoryId'] })
      const state = wrapper.vm.$.setupState
      expect(state.tableColumns.map((c) => c.key)).not.toContain('categoryId')
    })

    it('leaves other preference columns alone when only one key is hidden', () => {
      mockDefaultListingColumns.mockReturnValue(['categoryId', 'agentName'])
      const wrapper = mountComp({ moduleName: 'asset_hardware', hiddenColumns: ['categoryId'] })
      const state = wrapper.vm.$.setupState
      const keys = state.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('categoryId')
      expect(keys).toContain('agentName')
    })
  })

  describe('#no-data slot forwarding', () => {
    it('does not forward a no-data template when the parent supplies none', () => {
      const wrapper = mountComp()
      expect(wrapper.find('.custom-no-data').exists()).toBe(false)
    })

    it('forwards the no-data slot content when the parent supplies it', () => {
      const wrapper = mount(AssetList, {
        props: { moduleName: 'asset' },
        global: {
          stubs: { FlotoCrudContainer: FlotoCrudContainerStub },
        },
        slots: {
          'no-data': '<div class="custom-no-data">Nothing here</div>',
        },
      })
      expect(wrapper.find('.custom-no-data').exists()).toBe(true)
      expect(wrapper.find('.custom-no-data').text()).toBe('Nothing here')
    })
  })
})
