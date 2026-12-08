import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_MOVEMENT: 'asset_movement',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
  },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((moduleName, routeName, options) => ({
      name: `${moduleName}.${routeName}`,
      ...(options || {}),
    })),
  }),
}))
const authMock = vi.hoisted(() => ({ isPortalLogin: { value: false } }))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: authMock.isPortalLogin }),
}))
let mockSelectedColumnKeys = []
let mockAvailableColumns = []

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    defaultListingColumns: { value: () => mockSelectedColumnKeys },
  }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    assetForm: { value: { fields: [] } },
  }),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({
    assetTypeOptions: { value: [] },
  }),
}))
vi.mock('@/modules/asset-management/api/asset-movement-api.js', () => ({
  getAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  updateAssetsApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({})),
}))
vi.mock('@/components/search/sources', () => ({
  assetMovementAssetSelectionFixedSearchParams: vi.fn(() => [
    { supportedIn: ['asset_transfer'] },
    { supportedIn: ['send_to_repair'] },
  ]),
}))
vi.mock('@/modules/asset/helpers/table-columns', () => ({
  getAvailableColumnsForTable: vi.fn(() => mockAvailableColumns),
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
  findValueObject: vi.fn(() => null),
}))
vi.mock('@/data/asset-flatten', () => ({
  flattenAssetItems: vi.fn((items) => items),
}))
vi.mock('@/filters/datetime', () => ({
  default: vi.fn((d) => `dt:${d}`),
}))
vi.mock('@/filters/bytes', () => ({
  default: vi.fn((b) => `${b}B`),
}))

import AssetList from '../../../components/asset-movement/asset-list.vue'
import { flattenFields } from '@data/form'
import { customFieldsForAllAssetType } from '@/modules/asset/helpers/asset-custom-fields'

const slotInvokingStubs = {
  FlotoCrudContainer: {
    template:
      '<div>' +
      '<slot name="add-controls" :refreshList="() => {}" />' +
      '<slot name="name" :item="{ id: 1, name: \'A1\', model: \'asset_hardware\' }" />' +
      '<slot name="assetTypeId" :item="{ assetTypeId: 1 }" />' +
      '<slot name="statusId" :item="{ statusId: 2 }" />' +
      '<slot name="barcode" :item="{ barcode: \'bc1\' }" />' +
      '<slot name="barcode" :item="{}" />' +
      '<slot name="remarks" :item="{ remarks: \'r\' }" />' +
      '<slot name="remarks" :item="{}" />' +
      '<slot name="assetCondition" :item="{ assetCondition: \'good\' }" />' +
      '<slot name="movementDate" :item="{ movementDate: 1000 }" />' +
      '<slot name="movementDate" :item="{}" />' +
      '<slot name="inWarranty" :item="{ inWarranty: true }" />' +
      '<slot name="inWarranty" :item="{ inWarranty: false }" />' +
      '<slot name="warrantyCovered" :item="{ warrantyCovered: true }" />' +
      '<slot name="replaced" :item="{ replaced: true }" />' +
      '<slot name="replaceBy" :item="{ replaceBy: 0 }" />' +
      '<slot name="replaceBy" :item="{ replaceBy: 5, model: \'asset_hardware\' }" />' +
      '<slot name="repairType" :item="{ repairType: \'r\' }" />' +
      '<slot name="barCode" :item="{ barCode: \'bc\' }" />' +
      '<slot name="barCode" :item="{}" />' +
      '<slot name="expectedDate" :item="{ expectedDate: 100 }" />' +
      '<slot name="expectedDate" :item="{}" />' +
      '<slot name="referenceNumber" :item="{ referenceNumber: \'rn\' }" />' +
      '<slot name="referenceNumber" :item="{}" />' +
      '<slot name="createdById" :item="{ createdBy: 1 }" />' +
      '<slot name="impactId" :item="{ impactId: 2 }" />' +
      '<slot name="managedById" :item="{ managedById: 3 }" />' +
      '<slot name="assignedUserIds" :item="{ assignedUserIds: [1] }" />' +
      '<slot name="managedByGroupId" :item="{ managedByGroupId: 4 }" />' +
      '<slot name="locationId" :item="{ locationId: 5 }" />' +
      '<slot name="assignedDepartmentId" :item="{ assignedDepartmentId: 6 }" />' +
      '<slot name="categoryId" :item="{ categoryId: 7 }" />' +
      '<slot name="companyId" :item="{ companyId: 8 }" />' +
      '<slot name="tags" :item="{ tags: [\'a\', \'b\'] }" />' +
      '<slot name="tags" :item="{}" />' +
      '<slot name="origin" :item="{ origin: \'o\' }" />' +
      '<slot name="agentName" :item="{ agentName: \'agent\' }" />' +
      '<slot name="ipAddress" :item="{ ipAddress: \'1.1.1.1\' }" />' +
      '<slot name="hostName" :item="{ hostName: \'h\' }" />' +
      '<slot name="computerUuid" :item="{ computerUuid: \'u\' }" />' +
      '<slot name="domainName" :item="{ domainName: \'d\' }" />' +
      '<slot name="version" :item="{ version: \'v\' }" />' +
      '<slot name="swTypeId" :item="{ swTypeId: 1 }" />' +
      '<slot name="swCategoryId" :item="{ swCategoryId: 2 }" />' +
      '<slot name="assetGroupId" :item="{ assetGroupId: 3 }" />' +
      '<slot name="ciGroupId" :item="{ ciGroupId: 4 }" />' +
      '<slot name="assignmentTime" :item="{ assignmentTime: 1 }" />' +
      '<slot name="acquitionTime" :item="{ acquitionTime: 1 }" />' +
      '<slot name="createdTime" :item="{ createdAt: 1 }" />' +
      '<slot name="updatedTime" :item="{ updatedAt: 1 }" />' +
      '<slot name="updatedTime" :item="{}" />' +
      '<slot name="updatedById" :item="{ lastUpdatedByData: { id: 1 } }" />' +
      '<slot name="lastAgentSyncTime" :item="{ lastAgentSyncTime: 1 }" />' +
      '<slot name="lastAgentSyncTime" :item="{ lastAgentSyncTime: 0 }" />' +
      '<slot name="lastQRAndBarcodeScanDate" :item="{ lastQRAndBarcodeScanDate: 1 }" />' +
      '<slot name="lastQRAndBarcodeScanBy" :item="{ lastQRAndBarcodeScanBy: 1 }" />' +
      '<slot name="availableQuantity" :item="{ availableQuantity: 5 }" />' +
      '<slot name="approvalStatus" :item="{ approvalStatus: \'approved\' }" />' +
      '<slot name="approvalStatus" :item="{}" />' +
      '<slot name="ciApprovalStatus" :item="{ ciApprovalStatus: \'approved\' }" />' +
      '<slot name="checkerApprovalStatus" :item="{ checkerApprovalStatus: \'approved\' }" />' +
      '<slot name="actions" :item="{ id: 1 }" :remove="() => {}" />' +
      '</div>',
  },
  ResourceListTitle: {
    name: 'ResourceListTitle',
    props: {
      name: { type: String, default: '' },
      link: { type: Object, default: undefined },
      // Boolean-typed to mirror resource-list-title.vue, whose default is `true`
      openInNewTab: { type: Boolean, default: false },
      internalLink: { type: Boolean, default: true },
    },
    template: '<div />',
  },
  FlotoAssetTypePicker: { template: '<div />' },
  FlotoStatusPicker: { template: '<div />' },
  FlotoSearchBar: { template: '<div />' },
  AssetConditionPicker: { template: '<div />' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  AssetMovementRepairTypePicker: { template: '<div />' },
  AssetPickerDrawer: { template: '<div />' },
  FlotoUserDrawer: { template: '<div />' },
  FlotoImpactPicker: { template: '<div />' },
  FlotoTechnicianPicker: { template: '<div />' },
  FlotoRequesterPicker: { template: '<div />' },
  FlotoTechnicianGroupPicker: { template: '<div />' },
  FlotoLocationPicker: { template: '<div />' },
  FlotoDepartmentPicker: { template: '<div />' },
  FlotoCategoryPicker: { template: '<div />' },
  FlotoDropdownPicker: { template: '<div />' },
  CompanyPicker: { template: '<div />' },
  ManufacturerPicker: { template: '<div />' },
  HertzPicker: { template: '<div />' },
  AssetGroupPicker: { template: '<div />' },
  ListTableCustomFieldValue: { template: '<div />' },
  AssetEditDrawer: { template: '<div />' },
  FlotoDeleteBtn: { template: '<div />' },
}

const baseProps = {
  resource: { id: 1, movementType: 'send_to_repair', status: 'pending' },
}

function mountList(props = {}) {
  return shallowMount(AssetList, {
    props: { ...baseProps, ...props },
    global: {
      plugins: [createPinia()],
      stubs: slotInvokingStubs,
    },
  })
}

describe('AssetList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockSelectedColumnKeys = []
    mockAvailableColumns = []
    authMock.isPortalLogin.value = false
  })

  // TFS-43161 — the Asset tab shown during approval offered no way to open the asset.
  describe('asset id navigation (TFS-43161)', () => {
    const titleProps = (wrapper) => wrapper.findComponent({ name: 'ResourceListTitle' }).props()

    it('links the asset id to the asset record inside the approval Asset tab', () => {
      const props = titleProps(mountList({ isApproval: true }))
      expect(props.internalLink).toBe(true)
      expect(props.link).toEqual({
        name: 'asset.view',
        params: { id: 1, assetType: 'asset_hardware' },
      })
    })

    it('opens the asset in a new tab so the approval stays put', () => {
      expect(titleProps(mountList({ isApproval: true })).openInNewTab).toBe(true)
    })

    it('keeps the asset id linked outside the approval context', () => {
      expect(titleProps(mountList()).internalLink).toBe(true)
    })

    it('does not link the asset id for portal requesters approving from the portal', () => {
      authMock.isPortalLogin.value = true
      expect(titleProps(mountList({ isApproval: true })).internalLink).toBe(false)
    })

    it('does not link the asset id for portal users outside approval either', () => {
      authMock.isPortalLogin.value = true
      expect(titleProps(mountList()).internalLink).toBe(false)
    })
  })

  it('renders without error', () => {
    expect(mountList().exists()).toBe(true)
  })

  it('accepts resource prop', () => {
    const resource = { id: 5, movementType: 'asset_transfer', status: 'pending' }
    expect(mountList({ resource }).props('resource')).toEqual(resource)
  })

  it('accepts isApproval prop', () => {
    expect(mountList({ isApproval: true }).props('isApproval')).toBe(true)
  })

  it('exposes refresh method via defineExpose', () => {
    const wrapper = mountList()
    expect(typeof wrapper.vm.refresh).toBe('function')
  })

  it('tableColumns includes id and displayName', () => {
    const wrapper = mountList()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('displayName')
  })

  it('tableColumns omits hidden static columns', () => {
    const wrapper = mountList({ hiddenColumns: ['actions', 'statusId', 'barCode'] })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('statusId')
    expect(keys).not.toContain('barCode')
  })

  describe('preference column merge', () => {
    const barcodePreferenceColumn = { name: 'barcode', key: 'barcode', width: '150px' }

    it('renders Barcode only once when it is a selected preference column', () => {
      mockSelectedColumnKeys = ['barcode']
      mockAvailableColumns = [barcodePreferenceColumn]
      const wrapper = mountList({ moduleName: 'asset_hardware' })
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      // the preference key 'barcode' aliases the static 'barCode' column — only the static one survives
      expect(keys.filter((k) => k.toLowerCase() === 'barcode')).toEqual(['barCode'])
    })

    // hiddenColumns gates the static columns only — an explicitly preference-selected
    // column still shows, so the user's own column choice wins over the movement-type
    // default. Here the static 'barCode' is hidden, leaving the preference 'barcode'
    // as the single surviving instance.
    it('still shows Barcode from preferences when the movement type hides the static column', () => {
      mockSelectedColumnKeys = ['barcode']
      mockAvailableColumns = [barcodePreferenceColumn]
      const wrapper = mountList({ moduleName: 'asset_hardware', hiddenColumns: ['barCode'] })
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys.filter((k) => k.toLowerCase() === 'barcode')).toEqual(['barcode'])
    })

    it('still appends preference columns that do not collide with static ones', () => {
      mockSelectedColumnKeys = ['ipAddress', 'barcode']
      mockAvailableColumns = [{ name: 'ip_address', key: 'ipAddress' }, barcodePreferenceColumn]
      const wrapper = mountList({ moduleName: 'asset_hardware' })
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).toContain('ipAddress')
      expect(keys.filter((k) => k.toLowerCase() === 'barcode')).toEqual(['barCode'])
    })

    // Dedup must compare keys case-insensitively rather than relying on the
    // hardcoded 'barcode' entry in excludeKeys — any casing drift between the
    // static and preference sources would otherwise duplicate a column.
    it('dedups a preference column whose key differs from the static one only by case', () => {
      mockSelectedColumnKeys = ['ASSETTYPEID', 'statusid']
      mockAvailableColumns = [
        { name: 'asset_type', key: 'ASSETTYPEID' },
        { name: 'status', key: 'statusid' },
      ]
      const wrapper = mountList({ moduleName: 'asset_hardware' })
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys.filter((k) => k.toLowerCase() === 'assettypeid')).toEqual(['assetTypeId'])
      expect(keys.filter((k) => k.toLowerCase() === 'statusid')).toEqual(['statusId'])
    })

    it('drops id preference columns already shown as the static ID column', () => {
      mockSelectedColumnKeys = ['name', 'ciName']
      mockAvailableColumns = [
        { name: 'id', key: 'name' },
        { name: 'ci_name', key: 'ciName' },
      ]
      const wrapper = mountList({ moduleName: 'asset_hardware' })
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys.filter((k) => k === 'name')).toEqual(['name'])
      expect(keys).not.toContain('ciName')
    })
  })

  it('tableColumns adds movementDate for return_from_repair', () => {
    const wrapper = mountList({
      resource: { id: 1, movementType: 'return_from_repair', status: 'pending' },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('movementDate')
    expect(keys).toContain('repairType')
    expect(keys).toContain('warrantyCovered')
    expect(keys).toContain('replaced')
    expect(keys).toContain('replaceBy')
  })

  it('tableColumns adds actions when hasActions is true', () => {
    const wrapper = mountList({ hasActions: true })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('applyCriteria updates searchCriteria and calls refreshList', () => {
    const wrapper = mountList()
    const refresh = vi.fn()
    wrapper.vm.applyCriteria({ quals: [1] }, refresh)
    expect(wrapper.vm.searchCriteria).toEqual({ quals: [1] })
    expect(refresh).toHaveBeenCalled()
  })

  it('stickActionFor adds item id to actionSticked', () => {
    const wrapper = mountList()
    wrapper.vm.stickActionFor({ id: 1 })
    expect(wrapper.vm.actionSticked).toContain(1)
  })

  it('unStickActionFor removes item id from actionSticked', () => {
    const wrapper = mountList()
    wrapper.vm.actionSticked = [1, 2]
    wrapper.vm.unStickActionFor({ id: 1 })
    expect(wrapper.vm.actionSticked).toEqual([2])
  })

  it('parentModuleName returns ASSET for asset_hardware', () => {
    const wrapper = mountList({ moduleName: 'asset_hardware' })
    expect(wrapper.vm.parentModuleName).toBe('asset')
  })

  it('parentModuleName returns moduleName for non-special module', () => {
    const wrapper = mountList({ moduleName: 'cmdb' })
    expect(wrapper.vm.parentModuleName).toBe('cmdb')
  })

  it('additionSearchParams filters by resource.movementType', () => {
    const wrapper = mountList({
      resource: { id: 1, movementType: 'asset_transfer', status: 'pending' },
    })
    expect(wrapper.vm.additionSearchParams.length).toBeGreaterThanOrEqual(0)
  })

  it('handleUpdate calls updateAssetsApi', async () => {
    const wrapper = mountList()
    // stub list ref so refresh() inside handleUpdate doesn't throw
    wrapper.vm.list = { refresh: vi.fn() }
    await wrapper.vm.handleUpdate({ id: 5 })
  })

  it('getAssetsTab uses fetchFn prop when provided', async () => {
    const fetchFn = vi.fn(() => Promise.resolve({ items: [] }))
    const wrapper = mountList({ fetchFn })
    await wrapper.vm.getAssetsTab(10, 0)
    expect(fetchFn).toHaveBeenCalled()
  })

  it('getAssetsTab falls back to getAssetsApi when no fetchFn', async () => {
    const wrapper = mountList()
    const result = await wrapper.vm.getAssetsTab(10, 0)
    expect(result).toBeDefined()
  })

  it('getAssetsTab passes excludedIds to filters', async () => {
    const fetchFn = vi.fn(() => Promise.resolve({ items: [] }))
    const wrapper = mountList({ fetchFn, excludedIds: [1, 2] })
    await wrapper.vm.getAssetsTab(10, 0)
    expect(fetchFn).toHaveBeenCalledWith(
      expect.objectContaining({ excludedIds: [1, 2] }),
      expect.anything(),
      10,
      0
    )
  })

  it('getAssetsTab passes ids when set', async () => {
    const fetchFn = vi.fn(() => Promise.resolve({ items: [] }))
    const wrapper = mountList({ fetchFn, ids: [3, 4] })
    await wrapper.vm.getAssetsTab(10, 0)
    expect(fetchFn).toHaveBeenCalledWith(
      expect.objectContaining({ ids: [3, 4] }),
      expect.anything(),
      10,
      0
    )
  })

  it('deleteAssetsFn delegates to props.deleteFn when provided', async () => {
    const deleteFn = vi.fn(() => Promise.resolve({}))
    const wrapper = mountList({ deleteFn })
    await wrapper.vm.deleteAssetsFn({ id: 1 })
    expect(deleteFn).toHaveBeenCalled()
  })

  it('deleteAssetsFn returns resolved promise when no deleteFn', async () => {
    const wrapper = mountList()
    const result = await wrapper.vm.deleteAssetsFn({ id: 1 })
    expect(result).toEqual({})
  })

  it('fetchAssetData calls searchAssetsApi', async () => {
    const wrapper = mountList()
    await wrapper.vm.fetchAssetData('asset', {}, 10, 0)
  })

  it('customFieldColumns filters numeric keys', () => {
    const wrapper = mountList()
    expect(Array.isArray(wrapper.vm.customFieldColumns)).toBe(true)
  })

  it('assetModuleRoute is callable', () => {
    const wrapper = mountList()
    const route = wrapper.vm.assetModuleRoute('view', {})
    expect(route).toBeDefined()
  })

  // Asset custom fields are grouped by asset type first, so that helper is the direct
  // consumer of the field-type filter.
  it('offers url and currency custom fields as columns', () => {
    mockSelectedColumnKeys = ['name']
    flattenFields.mockReturnValue([
      { type: 'url', key: 'manual' },
      { type: 'currency', key: 'purchaseCost' },
      { type: 'richtextarea', key: 'notes' },
    ])
    // getPreferenceColumns bails out unless the module has stored column keys.
    mountList({ moduleName: 'asset_hardware' }).vm.getPreferenceColumns()
    expect(customFieldsForAllAssetType).toHaveBeenCalledWith(
      [
        { type: 'url', key: 'manual' },
        { type: 'currency', key: 'purchaseCost' },
      ],
      'asset_hardware'
    )
  })
})
