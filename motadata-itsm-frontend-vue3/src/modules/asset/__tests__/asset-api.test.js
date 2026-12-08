import { describe, it, expect, vi, beforeEach } from 'vitest'
import { encodePublicId } from '@utils/public-id-codec'

// ---- top-level mocks ----
vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

vi.mock('@data/asset', () => ({
  transformAssetForDetail: vi.fn((d) => ({ ...d, detailTransformed: true })),
  transformAssetForServer: vi.fn((d) => ({ ...d, serverTransformed: true })),
  transformAssetForList: vi.fn((d) => ({ ...d, listTransformed: true })),
  transformAssetComponentForServer: vi.fn((d) => ({
    ...d,
    componentServerTransformed: true,
  })),
  transformAssetComponent: vi.fn((d) => ({
    ...d,
    componentTransformed: true,
  })),
  transformAssetProperties: vi.fn((d) => ({
    ...d,
    propertiesTransformed: true,
  })),
  transformVmForDetail: vi.fn((d) => ({ ...d, vmTransformed: true })),
  transformSummaryBaseline: vi.fn((d) => ({
    ...d,
    baselineTransformed: true,
  })),
  transformBaselineHistory: vi.fn((d) => ({
    ...d,
    baselineHistoryTransformed: true,
  })),
  transformBaselineCompareInfo: vi.fn((d) => ({
    ...d,
    compareTransformed: true,
  })),
  transformVarianceHistory: vi.fn((d) => ({
    ...d,
    varianceHistoryTransformed: true,
  })),
  transformSummaryVariance: vi.fn((d) => ({
    ...d,
    varianceTransformed: true,
  })),
  transformSoftwareUninstallTask: vi.fn((d) => ({
    ...d,
    uninstallTransformed: true,
  })),
  transformSoftwareUninstallTasForServer: vi.fn((d) => ({
    ...d,
    uninstallServerTransformed: true,
  })),
  transformRdpHistory: vi.fn((d) => ({ ...d, rdpHistoryTransformed: true })),
  transformUsedByOrLocationHistory: vi.fn((d) => ({
    ...d,
    usedByTransformed: true,
  })),
  transformGeolocationHistory: vi.fn((d) => ({
    ...d,
    geoHistoryTransformed: true,
  })),
  transformGeolocationCoordinates: vi.fn((d) => ({
    ...d,
    geoCoordTransformed: true,
  })),
  transformAssetSystemAction: vi.fn((d) => ({
    ...d,
    systemActionTransformed: true,
  })),
  transformAssetUtilizationHistory: vi.fn((d) => ({
    ...d,
    utilizationTransformed: true,
  })),
  transformSuggestedRelationshipForServer: vi.fn((d) => ({
    ...d,
    suggestedServerTransformed: true,
  })),
}))

vi.mock('@data/ticket', () => ({
  transformTicketForServer: vi.fn((d) => ({
    ...d,
    ticketServerTransformed: true,
  })),
}))

vi.mock('@data/depreciation', () => ({
  transformCost: vi.fn((d) => ({ ...d, costTransformed: true })),
  transformCostForServer: vi.fn((d) => ({
    ...d,
    costServerTransformed: true,
  })),
  transformDepreciation: vi.fn((d) => ({
    ...d,
    depreciationTransformed: true,
  })),
  transformAssetDepreciationForList: vi.fn((d) => ({
    ...d,
    depreciationListTransformed: true,
  })),
  transformCostInfo: vi.fn((d) => ({ ...d, costInfoTransformed: true })),
}))

vi.mock('@data/snmp-property', () => ({
  transformSnmpPropertyValue: vi.fn((d) => ({
    ...d,
    snmpTransformed: true,
  })),
}))

vi.mock('@data/rdp-configuration', () => ({
  transformRDPRecording: vi.fn((d) => ({
    ...d,
    rdpRecordingTransformed: true,
  })),
}))

vi.mock('@data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn((name) => `/image/${name}`),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => quals),
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, scope) => ({
    field,
    op,
    value,
    type,
    scope,
  })),
}))

vi.mock('@data/scan-history', () => ({
  transformScanHistory: vi.fn((d) => ({ ...d, scanHistoryTransformed: true })),
}))

vi.mock('@data/change-log', () => ({
  transformChangeLog: vi.fn((d) => ({ ...d, changeLogTransformed: true })),
}))

vi.mock('@data/wol-history', () => ({
  transformWolHistory: vi.fn((d) => ({ ...d, wolHistoryTransformed: true })),
}))

vi.mock('@motadata/ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
  successNotification: vi.fn(),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key),
  getRootPluaralTranslator: () => (key, count) => (count !== undefined ? `${key}(${count})` : key),
  getModuleTranslator: () => (key) => `mod:${key}`,
  getModulePluaralTranslator: () => (key) => `modp:${key}`,
}))

vi.mock('@data/recursive', () => ({
  transformRecursive: vi.fn((list, fn, childKey) => list.map(fn)),
}))

vi.mock('@utils/localstore', () => ({
  setItem: vi.fn(),
}))

vi.mock('@data/asset-movement', () => ({
  transformMovementAndRepairHistory: vi.fn((d) => ({
    ...d,
    movementTransformed: true,
  })),
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/notification-helpers', () => ({
  showFileGenerationNotification: vi.fn(),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    infoNotification: vi.fn(),
  }),
}))

vi.mock('@src/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: vi.fn((moduleName) => (moduleName === 'cmdb' ? 'ci' : 'asset')),
}))

vi.mock('../config', () => ({
  default: {
    name: 'asset',
    translationKey: 'asset-module',
    routePrefix: 'asset',
    routeNamePrefix: 'asset',
  },
}))

// ---- imports (after mocks) ----
import api from '@api'
import { successToast, errorToast } from '@motadata/ui'
import { setItem as localStoreSetItem } from '@utils/localstore'
import { isPortalLogin } from '@utils/auth'
import { showFileGenerationNotification } from '@utils/notification-helpers'

import {
  searchAssetsApi,
  searchNutanixAssetsApi,
  searchComputerAssetsApi,
  getApi,
  myAssetsUserByIdApi,
  updateApi,
  createApi,
  bulkUpdateApi,
  deleteAssetApi,
  bulkDeleteApi,
  bulkUnarchiveApi,
  generateBarcodeApi,
  bulkPermanentDeleteApi,
  markForNotificationSoftwareApi,
  consolidateSoftwareApi,
  changeAssociateBracodeApi,
  generateAssociateBarcodeApi,
  getPropertyGroupApi,
  searchAssetPropertiesApi,
  updatePropertyGroupApi,
  getComponentsApi,
  searchAssetComponentsApi,
  createAssetComponentApi,
  getAssetComponentApi,
  updateAssetComponentApi,
  deleteAssetComponentApi,
  getMyAssetApi,
  getMyAssetListApi,
  getAssetCiByUserIdApi,
  getScanHistoryApi,
  getChangeLogApi,
  getAssetChangeLogComponentDataApi,
  getWolHistoryApi,
  searchAssetInstallationApi,
  addSoftwareComponentApi,
  fetchSoftwareUninstallTaskApi,
  updateUninstallTaskApi,
  scanNowApi,
  systemActionApi,
  wakeUpNowApi,
  searchSoftwareComponentApi,
  getVmDetailsApi,
  scanBarcodeApi,
  getSnmpPropertyValueApi,
  getEoslDataApi,
  searchSoftwareAssetsWithoutOSApi,
  searchSoftwareAssetsSoftwareLicenseApi,
  establishRDPSessionApi,
  getRDPRecordingApi,
  deleteRDPRecordingApi,
  getAssetRelationshipsAsTreeApi,
  getAssetRelationshipsApi,
  createAssetRelationshipApi,
  createAssetRelationshipBulkApi,
  deleteAssetRelationshipApi,
  scanQrCodeApi,
  generateQrCodeApi,
  varianceDetectionManuallyApi,
  checkSummaryBaselineRelationExistApi,
  getSummaryBaselineApi,
  getSummaryBaselinesApi,
  createSummaryBaselinesApi,
  updateSummaryBaselinesApi,
  deleteSummaryBaselinesApi,
  getSummaryVariancesApi,
  VarianceApprovalApi,
  VarianceRejectApi,
  getBaselineHistoryApi,
  compareBaselienApi,
  getVarianceHistoryApi,
  getAssetDepreciationCostInfoApi,
  searchFinancialCostApi,
  createFinancialCostApi,
  updateFinancialCostApi,
  deleteFinancialCostApi,
  getAssetDepreciationInfoApi,
  assetDepreciationTableApi,
  reconcileAssetApi,
  getAssetMovementAndRepairHistoryApi,
  getRdpHistoryApi,
  getUsedByOrLocationApi,
  getHardwareAssetTypeApi,
  getGeolocationHistory,
  getGeolocationCoordinatesApi,
  updateGeolocationNameApi,
  getGeolocationNameApi,
  searchAssetSystemActionApi,
  getgetAssetUtilizationHistoryApi,
  downloadDepreciationApi,
  downloadAssetRelationApi,
  getSuggestedRelationshipApi,
  createSuggestedRelaionshipApi,
  updateSuggestedRelaionshipApi,
  deleteSuggestedRelaionshipApi,
  syncWarrantyApi,
  bulkSyncWarrantyApi,
  updateEoslDataApi,
  bulkUpdateEoslDataApi,
} from '../asset-api'

// ---- setup ----
beforeEach(() => {
  vi.clearAllMocks()
  api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
  api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
  api.patch.mockResolvedValue({ id: 1 })
  api.delete.mockResolvedValue({})
})

// ===========================================================================
// Search APIs
// ===========================================================================
describe('searchAssetsApi', () => {
  it('calls POST with correct URL for asset module', async () => {
    await searchAssetsApi('asset_hardware', null, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/asset/asset_hardware/search/byqual',
      {},
      expect.objectContaining({
        params: expect.objectContaining({ offset: 0, size: 10 }),
      })
    )
  })

  it('calls POST with cmdb/ci prefix for CMDB module', async () => {
    await searchAssetsApi('cmdb', null, 10, 0)
    expect(api.post).toHaveBeenCalledWith('/cmdb/ci/cmdb/search/byqual', {}, expect.any(Object))
  })

  it('includes qualifications in body when provided', async () => {
    const quals = { field: 'test' }
    await searchAssetsApi('asset_hardware', quals, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: quals },
      expect.any(Object)
    )
  })

  it('defaults size to 1000 when limit is undefined', async () => {
    await searchAssetsApi('asset_hardware', null, undefined, 5)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Object),
      expect.objectContaining({
        params: expect.objectContaining({ size: 1000, offset: 5 }),
      })
    )
  })

  it('defaults offset to 0 when falsy', async () => {
    await searchAssetsApi('asset_hardware', null, 10, null)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Object),
      expect.objectContaining({
        params: expect.objectContaining({ offset: 0 }),
      })
    )
  })

  it('includes sort_by when sortedColumn is provided', async () => {
    await searchAssetsApi('asset_hardware', null, 10, 0, 'name')
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Object),
      expect.objectContaining({
        params: expect.objectContaining({ sort_by: 'name' }),
      })
    )
  })

  it('includes additionalUrlParams', async () => {
    await searchAssetsApi('asset_hardware', null, 10, 0, null, {
      archived: true,
    })
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Object),
      expect.objectContaining({
        params: expect.objectContaining({ archived: true }),
      })
    )
  })

  it('transforms objectList items using transformAssetForList', async () => {
    api.post.mockResolvedValue({
      objectList: [{ id: 1 }, { id: 2 }],
      totalCount: 2,
    })
    const result = await searchAssetsApi('asset_hardware', null, 10, 0)
    expect(result.items).toHaveLength(2)
    expect(result.items[0]).toHaveProperty('listTransformed', true)
    expect(result.total).toBe(2)
  })

  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await searchAssetsApi('asset_hardware', null, 10, 0)
    expect(result.items).toEqual([])
  })
})

describe('searchNutanixAssetsApi', () => {
  it('calls correct URL for asset module', async () => {
    await searchNutanixAssetsApi('asset_hardware', null, 5, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/asset/5/nutanix',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('calls correct URL for CMDB module', async () => {
    await searchNutanixAssetsApi('cmdb', null, 5, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/cmdb/ci/5/nutanix',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('transforms response correctly', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await searchNutanixAssetsApi('asset_hardware', null, 5, 10, 0)
    expect(result.items[0]).toHaveProperty('listTransformed', true)
  })
})

describe('searchComputerAssetsApi', () => {
  it('calls correct URL', async () => {
    await searchComputerAssetsApi('asset_hardware', null, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/asset/asset_hardware/Computer/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })
})

// ===========================================================================
// CRUD APIs
// ===========================================================================
describe('getApi', () => {
  it('calls GET with correct URL', async () => {
    api.get.mockResolvedValue({ id: 1 })
    await getApi('asset_hardware', 42)
    expect(api.get).toHaveBeenCalledWith('/asset/asset_hardware/42', expect.any(Object))
  })

  it('uses cmdb/ci for CMDB module', async () => {
    api.get.mockResolvedValue({ id: 1 })
    await getApi('cmdb', 42)
    expect(api.get).toHaveBeenCalledWith('/cmdb/ci/cmdb/42', expect.any(Object))
  })

  it('transforms response with transformAssetForDetail', async () => {
    api.get.mockResolvedValue({ id: 1, name: 'Test' })
    const result = await getApi('asset_hardware', 42)
    expect(result).toHaveProperty('detailTransformed', true)
  })

  it('passes additionalUrlParams', async () => {
    api.get.mockResolvedValue({ id: 1 })
    await getApi('asset_hardware', 42, { include: 'all' })
    expect(api.get).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        params: { include: 'all' },
      })
    )
  })

  it('passes notify parameter', async () => {
    api.get.mockResolvedValue({ id: 1 })
    await getApi('asset_hardware', 42, {}, false)
    expect(api.get).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ notify: false })
    )
  })
})

describe('myAssetsUserByIdApi', () => {
  it('calls correct URL for asset module', async () => {
    api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
    await myAssetsUserByIdApi('asset', 10)
    expect(api.get).toHaveBeenCalledWith('/myasset/user/10', { params: {} })
  })

  it('calls correct URL for CMDB module', async () => {
    api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
    await myAssetsUserByIdApi('cmdb', 10)
    expect(api.get).toHaveBeenCalledWith('/myci/user/10', { params: {} })
  })

  it('adds fake relation id to each item', async () => {
    api.get.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await myAssetsUserByIdApi('asset', 10)
    expect(result.items[0]).toHaveProperty('listTransformed', true)
  })
})

describe('updateApi', () => {
  it('calls PATCH with transformed data', async () => {
    api.patch.mockResolvedValue({ id: 1 })
    await updateApi('asset_hardware', { id: 1, name: 'Updated' })
    expect(api.patch).toHaveBeenCalledWith(
      '/asset/1',
      expect.objectContaining({ serverTransformed: true }),
      expect.any(Object)
    )
  })

  it('uses delete message when action is delete', async () => {
    api.patch.mockResolvedValue({ id: 1 })
    await updateApi('asset_hardware', { id: 1 }, 'asset', 'delete')
    expect(api.patch).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Object),
      expect.objectContaining({
        message: expect.stringContaining('deleted_successfully'),
      })
    )
  })

  it('uses custom message when provided', async () => {
    api.patch.mockResolvedValue({ id: 1 })
    await updateApi('asset_hardware', { id: 1 }, 'asset', null, 'Custom msg')
    expect(api.patch).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Object),
      expect.objectContaining({ message: 'Custom msg' })
    )
  })

  it('transforms response with transformAssetForDetail', async () => {
    api.patch.mockResolvedValue({ id: 1 })
    const result = await updateApi('asset_hardware', { id: 1 })
    expect(result).toHaveProperty('detailTransformed', true)
  })
})

describe('createApi', () => {
  it('calls POST with transformed data', async () => {
    await createApi('asset_hardware', { name: 'New Asset' })
    expect(api.post).toHaveBeenCalledWith(
      'asset',
      expect.objectContaining({ serverTransformed: true }),
      expect.any(Object)
    )
  })

  it('uses cmdb/ci for CMDB module', async () => {
    await createApi('cmdb', { name: 'New CI' })
    expect(api.post).toHaveBeenCalledWith('cmdb/ci', expect.any(Object), expect.any(Object))
  })
})

describe('bulkUpdateApi', () => {
  it('calls PATCH with objectIds and updateMap', async () => {
    api.patch.mockResolvedValue({ successIds: [1, 2], failerIds: {} })
    await bulkUpdateApi('asset_hardware', [1, 2], { statusId: 5 })
    expect(api.patch).toHaveBeenCalledWith(
      'asset/asset_hardware/bulk/update',
      expect.objectContaining({
        objectIds: [1, 2],
        updateMap: expect.objectContaining({ serverTransformed: true }),
      }),
      expect.any(Object)
    )
  })

  it('shows success toast when successIds present', async () => {
    api.patch.mockResolvedValue({ successIds: [1], failerIds: {} })
    await bulkUpdateApi('asset_hardware', [1], { statusId: 5 })
    expect(successToast).toHaveBeenCalled()
  })

  it('returns failed items from failerIds', async () => {
    api.patch.mockResolvedValue({
      successIds: [],
      failerIds: { 5: { userMessage: 'Permission denied' } },
    })
    const result = await bulkUpdateApi('asset_hardware', [5], { statusId: 5 })
    expect(result.failed).toEqual([{ id: 5, message: 'Permission denied' }])
  })

  it('handles empty failerIds', async () => {
    api.patch.mockResolvedValue({ successIds: [1] })
    const result = await bulkUpdateApi('asset_hardware', [1], {})
    expect(result.failed).toEqual([])
  })
})

describe('deleteAssetApi', () => {
  it('calls DELETE with correct URL', async () => {
    await deleteAssetApi('asset_hardware', 5)
    expect(api.delete).toHaveBeenCalledWith(
      '/asset/asset_hardware/5',
      expect.objectContaining({
        message: expect.stringContaining('archived_successfully'),
      })
    )
  })

  it('passes additionalUrlParams', async () => {
    await deleteAssetApi('asset_hardware', 5, { force: true })
    expect(api.delete).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        params: { force: true },
      })
    )
  })
})

describe('bulkDeleteApi', () => {
  it('calls DELETE with objectIds', async () => {
    api.delete.mockResolvedValue({ successIds: [1, 2], failerIds: {} })
    await bulkDeleteApi('asset_hardware', [1, 2])
    expect(api.delete).toHaveBeenCalledWith(
      '/asset/asset_hardware/bulk/delete',
      expect.objectContaining({
        data: { objectIds: [1, 2] },
      })
    )
  })

  it('shows success toast when successIds present', async () => {
    api.delete.mockResolvedValue({ successIds: [1], failerIds: {} })
    await bulkDeleteApi('asset_hardware', [1])
    expect(successToast).toHaveBeenCalled()
  })

  it('returns failed items', async () => {
    api.delete.mockResolvedValue({
      successIds: [],
      failerIds: { 3: { userMessage: 'In use' } },
    })
    const result = await bulkDeleteApi('asset_hardware', [3])
    expect(result.failed).toEqual([{ id: 3, message: 'In use' }])
  })
})

describe('bulkUnarchiveApi', () => {
  it('calls POST with objectIds (no options arg)', async () => {
    api.post.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
    await bulkUnarchiveApi('asset_hardware', [1, 2])
    expect(api.post).toHaveBeenCalledWith('/asset/asset_hardware/bulk/restore', {
      objectIds: [1, 2],
    })
  })

  it('shows success toast when successIds are present', async () => {
    api.post.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
    await bulkUnarchiveApi('asset_hardware', [1, 2])
    expect(successToast).toHaveBeenCalled()
  })

  it('resolves with failed items from failerIds', async () => {
    api.post.mockResolvedValueOnce({
      successIds: null,
      failerIds: { 1: { userMessage: 'X' } },
    })
    const result = await bulkUnarchiveApi('asset_hardware', [1])
    expect(result).toEqual({ failed: [{ id: 1, message: 'X' }] })
  })

  it('resolves with empty failed array when failerIds is empty', async () => {
    api.post.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
    const result = await bulkUnarchiveApi('asset_hardware', [1])
    expect(result).toEqual({ failed: [] })
  })
})

describe('bulkPermanentDeleteApi', () => {
  it('calls DELETE with objectIds in data (no options arg)', async () => {
    api.delete.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
    await bulkPermanentDeleteApi('asset_hardware', [1, 2])
    expect(api.delete).toHaveBeenCalledWith('/asset/asset_hardware/bulk/permanentdelete', {
      data: { objectIds: [1, 2] },
    })
  })

  it('shows success toast when successIds are present', async () => {
    api.delete.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
    await bulkPermanentDeleteApi('asset_hardware', [1, 2])
    expect(successToast).toHaveBeenCalled()
  })

  it('resolves with failed items from failerIds', async () => {
    api.delete.mockResolvedValueOnce({
      successIds: null,
      failerIds: { 1: { userMessage: 'X' } },
    })
    const result = await bulkPermanentDeleteApi('asset_hardware', [1])
    expect(result).toEqual({ failed: [{ id: 1, message: 'X' }] })
  })

  it('resolves with empty failed array when failerIds is empty', async () => {
    api.delete.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
    const result = await bulkPermanentDeleteApi('asset_hardware', [1])
    expect(result).toEqual({ failed: [] })
  })
})

// ===========================================================================
// Barcode / QR APIs
// ===========================================================================
describe('generateBarcodeApi', () => {
  it('calls POST and returns objectList', async () => {
    api.post.mockResolvedValue({ objectList: ['barcode1'] })
    const result = await generateBarcodeApi({ ids: [1] }, 'asset_hardware')
    expect(api.post).toHaveBeenCalledWith(
      '/asset/asset_hardware/barcode',
      { ids: [1] },
      expect.any(Object)
    )
    expect(result).toEqual(['barcode1'])
  })

  it('returns empty array when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null })
    const result = await generateBarcodeApi({}, 'asset_hardware')
    expect(result).toEqual([])
  })
})

describe('changeAssociateBracodeApi', () => {
  it('calls GET with correct URL', async () => {
    await changeAssociateBracodeApi('asset_hardware', 5)
    expect(api.get).toHaveBeenCalledWith('/asset/asset_hardware/5/associate/barcode')
  })
})

describe('generateAssociateBarcodeApi', () => {
  it('calls POST with objectIds', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }] })
    await generateAssociateBarcodeApi('asset_hardware', [1, 2])
    expect(api.post).toHaveBeenCalledWith(
      'asset/asset_hardware/associate/barcode',
      { objectIds: [1, 2] },
      expect.any(Object)
    )
  })
})

describe('scanBarcodeApi', () => {
  it('calls POST and transforms result', async () => {
    api.post.mockResolvedValue({ id: 1 })
    const result = await scanBarcodeApi('BC123')
    expect(api.post).toHaveBeenCalledWith('/asset/scan/barcode', {
      barcode: 'BC123',
    })
    expect(result.item).toHaveProperty('detailTransformed', true)
  })

  it('returns null item when data is null', async () => {
    api.post.mockResolvedValue(null)
    const result = await scanBarcodeApi('BC123')
    expect(result.item).toBeNull()
  })
})

describe('scanQrCodeApi', () => {
  it('calls POST and transforms result', async () => {
    api.post.mockResolvedValue({ id: 1 })
    const result = await scanQrCodeApi('QR123')
    expect(api.post).toHaveBeenCalledWith(
      '/asset/scanqrcode',
      { assetId: 'QR123' },
      { notify: false }
    )
    expect(result.item).toHaveProperty('detailTransformed', true)
  })
})

describe('generateQrCodeApi', () => {
  it('calls POST with objectIds and templateId', async () => {
    api.post.mockResolvedValue({ url: 'qr.png' })
    await generateQrCodeApi('asset_hardware', [1, 2], 10)
    expect(api.post).toHaveBeenCalledWith(
      '/asset/asset_hardware/associate/qrcode',
      { objectIds: [1, 2] },
      expect.objectContaining({
        params: { templateId: 10 },
      })
    )
  })

  it('prepends /cportal when isPortalLogin', async () => {
    const { isPortalLogin: isPortalLoginMock } = await import('@utils/auth')
    isPortalLoginMock.mockReturnValue(true)
    api.post.mockResolvedValue({})
    await generateQrCodeApi('asset_hardware', [1], 5)
    expect(api.post).toHaveBeenCalledWith(
      '/cportal/asset/asset_hardware/associate/qrcode',
      expect.any(Object),
      expect.any(Object)
    )
    isPortalLoginMock.mockReturnValue(false)
  })

  it('calls errorToast on catch', async () => {
    api.post.mockRejectedValue({
      response: { data: { userMessage: 'QR error' } },
    })
    await generateQrCodeApi('asset_hardware', [1], 5)
    expect(errorToast).toHaveBeenCalledWith('QR error')
  })
})

// ===========================================================================
// Software APIs
// ===========================================================================
describe('markForNotificationSoftwareApi', () => {
  it('calls POST with objectIds', async () => {
    await markForNotificationSoftwareApi([1, 2])
    expect(api.post).toHaveBeenCalledWith(
      '/software_asset/notify',
      { objectIds: [1, 2] },
      expect.any(Object)
    )
  })
})

describe('consolidateSoftwareApi', () => {
  it('calls POST with primaryId and secondaryIds', async () => {
    await consolidateSoftwareApi(1, [2, 3])
    expect(api.post).toHaveBeenCalledWith(
      'software_asset/consolidate',
      { primaryId: 1, secondaryIds: [2, 3] },
      expect.any(Object)
    )
  })
})

describe('addSoftwareComponentApi', () => {
  it('calls POST with objectIds', async () => {
    await addSoftwareComponentApi(5, [10, 11])
    expect(api.post).toHaveBeenCalledWith('hardware_asset/5/addSoftware', {
      objectIds: [10, 11],
    })
  })
})

describe('searchSoftwareComponentApi', () => {
  it('calls POST with correct URL', async () => {
    await searchSoftwareComponentApi(5, null, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/hardware_asset/5/getSoftwareAsset/search/byqual',
      {},
      expect.any(Object)
    )
  })
})

describe('searchSoftwareAssetsWithoutOSApi', () => {
  it('calls POST with correct URL', async () => {
    await searchSoftwareAssetsWithoutOSApi(null, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/asset_software/withoutOS/search/byqual',
      {},
      expect.any(Object)
    )
  })
})

describe('searchSoftwareAssetsSoftwareLicenseApi', () => {
  it('calls POST with correct URL', async () => {
    await searchSoftwareAssetsSoftwareLicenseApi(null, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/asset_software/softwarelicense/search/byqual',
      {},
      expect.any(Object)
    )
  })
})

describe('fetchSoftwareUninstallTaskApi', () => {
  it('calls POST with qualifications', async () => {
    api.post.mockResolvedValue({
      objectList: [{ id: 1 }],
      totalCount: 1,
    })
    const result = await fetchSoftwareUninstallTaskApi(5, { quals: [{ field: 'status' }] }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/asset_software/5/uninstalltionTask/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
    expect(result.items[0]).toHaveProperty('uninstallTransformed', true)
  })

  it('sends undefined qualDetails when no quals', async () => {
    await fetchSoftwareUninstallTaskApi(5, {}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: undefined },
      expect.any(Object)
    )
  })
})

describe('updateUninstallTaskApi', () => {
  it('calls PATCH with transformed data', async () => {
    api.patch.mockResolvedValue({ id: 1 })
    const result = await updateUninstallTaskApi({ id: 5, status: 'done' })
    expect(api.patch).toHaveBeenCalledWith(
      '/asset_software/uninstalltionTask/5',
      expect.objectContaining({ uninstallServerTransformed: true }),
      expect.any(Object)
    )
    expect(result).toHaveProperty('uninstallTransformed', true)
  })
})

// ===========================================================================
// Property & Component APIs
// ===========================================================================
describe('getPropertyGroupApi', () => {
  it('calls GET with correct URL', async () => {
    await getPropertyGroupApi('asset_hardware', 5)
    expect(api.get).toHaveBeenCalledWith('/asset/5/assetPropertyGroup')
  })
})

describe('searchAssetPropertiesApi', () => {
  it('calls GET and transforms response', async () => {
    api.get.mockResolvedValue({ id: 1, model: 'hardware' })
    const result = await searchAssetPropertiesApi('asset_hardware', 5, 'computer')
    expect(api.get).toHaveBeenCalledWith('/asset/5/assetPropertyGroup/computer', expect.any(Object))
    expect(result.items[0]).toHaveProperty('propertiesTransformed', true)
    expect(result.total).toBe(1)
  })

  it('returns empty items when data is falsy', async () => {
    api.get.mockResolvedValue(null)
    const result = await searchAssetPropertiesApi('asset_hardware', 5, 'computer')
    expect(result.items).toEqual([])
  })
})

describe('updatePropertyGroupApi', () => {
  it('calls PATCH with data', async () => {
    await updatePropertyGroupApi('asset_hardware', {
      id: 10,
      model: 'computer',
      field1: 'val',
    })
    expect(api.patch).toHaveBeenCalledWith(
      '/asset/assetPropertyGroup/10',
      { model: 'computer', field1: 'val' },
      expect.any(Object)
    )
  })
})

describe('getComponentsApi', () => {
  it('calls GET with correct URL', async () => {
    await getComponentsApi('asset_hardware', 5)
    expect(api.get).toHaveBeenCalledWith('/asset/5/discoveryComponent')
  })
})

describe('searchAssetComponentsApi', () => {
  it('calls POST and transforms response', async () => {
    api.post.mockResolvedValue({
      discoveryComponentRestList: [{ id: 1 }],
      totalCount: 1,
    })
    const result = await searchAssetComponentsApi('asset_hardware', [], 5, 'bios', 10, 0)
    expect(result.items[0]).toHaveProperty('componentTransformed', true)
    expect(result.total).toBe(1)
  })

  it('returns empty when discoveryComponentRestList is null', async () => {
    api.post.mockResolvedValue({
      discoveryComponentRestList: null,
      totalCount: 0,
    })
    const result = await searchAssetComponentsApi('asset_hardware', [], 5, 'bios', 10, 0)
    expect(result.items).toEqual([])
  })
})

describe('createAssetComponentApi', () => {
  it('calls POST and transforms response', async () => {
    api.post.mockResolvedValue({ id: 1 })
    const result = await createAssetComponentApi('asset_hardware', 5, {
      type: 'bios',
    })
    expect(api.post).toHaveBeenCalledWith(
      '/asset/5/discoveryComponent',
      expect.objectContaining({ componentServerTransformed: true }),
      expect.any(Object)
    )
    expect(result).toHaveProperty('componentTransformed', true)
  })
})

describe('getAssetComponentApi', () => {
  it('calls GET with correct URL', async () => {
    api.get.mockResolvedValue({ id: 1 })
    const result = await getAssetComponentApi('asset_hardware', 'bios', 10)
    expect(api.get).toHaveBeenCalledWith('/asset/discoveryComponent/bios/10', expect.any(Object))
    expect(result).toHaveProperty('componentTransformed', true)
  })
})

describe('updateAssetComponentApi', () => {
  it('calls PATCH and transforms response', async () => {
    api.patch.mockResolvedValue({ id: 1 })
    const result = await updateAssetComponentApi('asset_hardware', {
      id: 10,
      type: 'bios',
    })
    expect(api.patch).toHaveBeenCalledWith(
      '/asset/discoveryComponent/10',
      expect.objectContaining({ componentServerTransformed: true }),
      expect.any(Object)
    )
    expect(result).toHaveProperty('componentTransformed', true)
  })
})

describe('deleteAssetComponentApi', () => {
  it('calls DELETE with correct URL', async () => {
    await deleteAssetComponentApi('asset_hardware', 'bios', 10)
    expect(api.delete).toHaveBeenCalledWith('/asset/discoveryComponent/bios/10', expect.any(Object))
  })
})

// ===========================================================================
// Portal APIs
// ===========================================================================
describe('getMyAssetApi', () => {
  it('calls POST for asset module', async () => {
    await getMyAssetApi('asset')
    expect(api.post).toHaveBeenCalledWith('/cportal/myasset/search/byqual', {}, expect.any(Object))
  })

  it('calls POST for cmdb module', async () => {
    await getMyAssetApi('cmdb')
    expect(api.post).toHaveBeenCalledWith('/cportal/myci/search/byqual', {}, expect.any(Object))
  })
})

describe('getMyAssetListApi', () => {
  it('calls POST and transforms response', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getMyAssetListApi('myasset', 'hardware', null, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/cportal/myasset/hardware/search/byqual',
      {},
      expect.any(Object)
    )
    expect(result.items[0]).toHaveProperty('listTransformed', true)
  })

  it('omits model from URL when falsy', async () => {
    await getMyAssetListApi('myasset', null, null, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/cportal/myasset/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })
})

describe('getAssetCiByUserIdApi', () => {
  it('calls GET with the requester user id', async () => {
    api.get.mockResolvedValue({ objectList: [{ id: 1 }] })
    const result = await getAssetCiByUserIdApi('asset', 7)
    expect(encodePublicId).toHaveBeenCalledWith(7)
    expect(api.get).toHaveBeenCalledWith('/cportal/asset/byuser/7', expect.any(Object))
    expect(result.items[0]).toHaveProperty('listTransformed', true)
  })
})

// ===========================================================================
// History APIs
// ===========================================================================
describe('getScanHistoryApi', () => {
  it('calls POST with date filters', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getScanHistoryApi(
      'asset_hardware',
      { startDate: 1000, endDate: 2000 },
      5,
      10,
      0
    )
    expect(api.post).toHaveBeenCalledWith(
      '/asset/5/assetscanaudit/search/byqual',
      expect.objectContaining({ qualDetails: expect.any(Array) }),
      expect.any(Object)
    )
    expect(result.items[0]).toHaveProperty('scanHistoryTransformed', true)
  })

  it('sends undefined qualDetails when no dates', async () => {
    await getScanHistoryApi('asset_hardware', {}, 5, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: undefined },
      expect.any(Object)
    )
  })

  it('includes discoveryMethod filter when not "all"', async () => {
    await getScanHistoryApi(
      'asset_hardware',
      { startDate: 1000, endDate: 2000, discoveryMethod: 'agent' },
      5,
      10,
      0
    )
    const callBody = api.post.mock.calls[0][1]
    expect(callBody.qualDetails).toHaveLength(2)
  })
})

describe('getChangeLogApi', () => {
  it('calls POST with correct URL and date filter', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getChangeLogApi(
      { startDate: 1000, endDate: 2000, componentType: 'bios' },
      5,
      10,
      0
    )
    expect(api.post).toHaveBeenCalledWith(
      '/5/changelog/search/byqual',
      expect.any(Object),
      expect.objectContaining({
        params: expect.objectContaining({ componentType: 'bios' }),
      })
    )
    expect(result.items[0]).toHaveProperty('changeLogTransformed', true)
  })
})

describe('getAssetChangeLogComponentDataApi', () => {
  it('calls GET with componentId', async () => {
    await getAssetChangeLogComponentDataApi(10, { extra: true })
    expect(api.get).toHaveBeenCalledWith('/changelog/componentdata/10', {
      params: { extra: true },
    })
  })
})

describe('getWolHistoryApi', () => {
  it('calls POST and transforms response', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getWolHistoryApi({ startDate: 1000, endDate: 2000 }, 5, 10, 0)
    expect(result.items[0]).toHaveProperty('wolHistoryTransformed', true)
  })
})

// ===========================================================================
// Scan & System Action APIs
// ===========================================================================
describe('scanNowApi', () => {
  it('calls POST with correct URL', async () => {
    await scanNowApi(5)
    expect(api.post).toHaveBeenCalledWith('/hardware_asset/scannow/5', {}, expect.any(Object))
  })
})

describe('systemActionApi', () => {
  it('calls POST with systemaction and id', async () => {
    await systemActionApi('shutdown', 5)
    expect(api.post).toHaveBeenCalledWith('/hardware_asset/shutdown/5', {}, expect.any(Object))
  })
})

describe('wakeUpNowApi', () => {
  it('calls GET with correct URL', async () => {
    await wakeUpNowApi(5)
    expect(api.get).toHaveBeenCalledWith('/asset/5/wakeupnow')
  })
})

describe('searchAssetInstallationApi', () => {
  it('calls POST and transforms response', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await searchAssetInstallationApi(5, null, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/software_asset/5/installation/search/byqual',
      {},
      expect.any(Object)
    )
    expect(result.items[0]).toHaveProperty('listTransformed', true)
  })
})

// ===========================================================================
// VM & SNMP APIs
// ===========================================================================
describe('getVmDetailsApi', () => {
  it('calls GET and transforms response', async () => {
    api.get.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getVmDetailsApi(5, 10, 0, 'asset_hardware')
    expect(api.get).toHaveBeenCalledWith('/asset_hardware/5/vmdetails', expect.any(Object))
    expect(result.items[0]).toHaveProperty('vmTransformed', true)
  })
})

describe('getSnmpPropertyValueApi', () => {
  it('calls GET and transforms response', async () => {
    api.get.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getSnmpPropertyValueApi(5, 'scalar')
    expect(api.get).toHaveBeenCalledWith('/5/snmpPropertyValue/scalar')
    expect(result.items[0]).toHaveProperty('snmpTransformed', true)
  })
})

describe('getEoslDataApi', () => {
  it('calls GET and transforms response', async () => {
    api.get.mockResolvedValue({
      releaseDate: 1000,
      endOfActiveSupportDate: 2000,
      endOfLifeDate: 3000,
      endOfExtendedSupportDate: 4000,
      longTermSupportDate: 5000,
      ltsSupport: true,
      extendedSupportDuration: 6,
      activeSupportDuration: 12,
      eoslStatus: 'active',
      releaseId: 42,
    })
    const result = await getEoslDataApi(5)
    expect(result.releaseDate).toBe(1000)
    expect(result.endOfActiveSupport).toBe(2000)
    expect(result.endOfLife).toBe(3000)
    expect(result.ltsSupport).toBe(true)
    expect(result.eoslStatus).toBe('active')
    expect(result.releaseId).toBe(42)
  })

  it('returns defaults when data fields are missing', async () => {
    api.get.mockResolvedValue({})
    const result = await getEoslDataApi(5)
    expect(result.releaseDate).toBe(0)
    expect(result.ltsSupport).toBe(false)
    expect(result.eoslStatus).toBeNull()
    expect(result.releaseId).toBeNull()
  })
})

// ===========================================================================
// RDP APIs
// ===========================================================================
describe('establishRDPSessionApi', () => {
  it('calls POST and stores token in localStorage', async () => {
    api.post.mockResolvedValue({ rdpToken: 'tok123' })
    const result = await establishRDPSessionApi(5, { resolution: '1080' })
    expect(api.post).toHaveBeenCalledWith('/rdp/obtaintoken/5', {
      resolution: '1080',
    })
    expect(localStoreSetItem).toHaveBeenCalledWith('GUAC_AUTH', JSON.stringify('tok123'))
    expect(result.rdpToken).toBe('tok123')
  })
})

describe('getRDPRecordingApi', () => {
  it('calls GET and transforms response', async () => {
    api.get.mockResolvedValue([{ id: 1 }])
    const result = await getRDPRecordingApi('asset-1')
    expect(api.get).toHaveBeenCalledWith('/rdp/recording/asset-1')
    expect(result[0]).toHaveProperty('rdpRecordingTransformed', true)
  })
})

describe('deleteRDPRecordingApi', () => {
  it('calls DELETE with objectIds', async () => {
    await deleteRDPRecordingApi({ id: 5 })
    expect(api.delete).toHaveBeenCalledWith(
      '/rdp/deleterecordings',
      { data: { objectIds: [5] } },
      expect.any(Object)
    )
  })
})

describe('getRdpHistoryApi', () => {
  it('calls POST and transforms response', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getRdpHistoryApi(10, 0, { assetId: 5 })
    expect(api.post).toHaveBeenCalledWith(
      '/rdp/sessiondetails/search/byqual',
      {},
      expect.objectContaining({
        params: expect.objectContaining({
          sort_by: 'startTime',
          assetId: 5,
        }),
      })
    )
    expect(result.items[0]).toHaveProperty('rdpHistoryTransformed', true)
  })
})

// ===========================================================================
// Relationship APIs
// ===========================================================================
describe('getAssetRelationshipsAsTreeApi', () => {
  it('calls GET and transforms tree data', async () => {
    api.get.mockResolvedValue({
      assetLinkNodeRest: [
        {
          relationshipId: 1,
          destinationId: 2,
          destinationModel: 'asset',
          destinationName: 'Test',
          assetDisplayName: 'Test Asset',
          assetType: 3,
          assetIconName: 'serverIcon',
          relationshipName: 'connects_to',
          towardsAsked: true,
          sourceId: 1,
          sourceModel: 'asset',
          colourCode: '#000',
          mainNodeModel: 'asset',
          mainNodeId: 1,
        },
      ],
      sourceId: 1,
      sourceName: 'Source',
    })
    const result = await getAssetRelationshipsAsTreeApi('asset_hardware', 5, 'asset')
    expect(api.get).toHaveBeenCalledWith(
      '/asset/assetrelationship/asset_hardware/5',
      expect.objectContaining({ params: { treeview: true } })
    )
    expect(result.relationData).toBeDefined()
    expect(result.sourceData).toHaveProperty('sourceId', 1)
  })
})

describe('getAssetRelationshipsApi', () => {
  it('calls GET and transforms flat list', async () => {
    api.get.mockResolvedValue({
      assetLinkNodeRest: [
        {
          relationshipId: 1,
          destinationId: 2,
          destinationModel: 'asset',
          destinationName: 'Test',
          assetDisplayName: 'Display',
          assetType: 3,
          assetIconName: '12345',
          relationshipName: 'rel',
          towardsAsked: false,
          sourceId: 1,
          sourceModel: 'asset',
          colourCode: '#fff',
          mainNodeModel: 'asset',
          mainNodeId: 1,
        },
      ],
    })
    const result = await getAssetRelationshipsApi('asset_hardware', 5, 'asset', {})
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe(1)
    expect(result[0].assetIconName).toBe('/image/12345')
  })
})

describe('createAssetRelationshipApi', () => {
  it('calls POST with correct data', async () => {
    await createAssetRelationshipApi(
      {
        sourceId: 1,
        destinationId: 2,
        sourceModel: 'asset',
        destinationModel: 'asset',
        relationId: 5,
        relationshipType: 'forward',
      },
      'asset'
    )
    expect(api.post).toHaveBeenCalledWith(
      '/asset/assetrelationship',
      expect.objectContaining({
        sourceId: 1,
        destinationId: 2,
        inverse: false,
      }),
      expect.any(Object)
    )
  })

  it('maps technician/requester destinationModel to user', async () => {
    await createAssetRelationshipApi(
      {
        sourceId: 1,
        destinationId: 2,
        sourceModel: 'asset',
        destinationModel: 'technician',
        relationId: 5,
        relationshipType: 'inverse',
      },
      'asset'
    )
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        destinationModel: 'user',
        inverse: true,
      }),
      expect.any(Object)
    )
  })
})

describe('createAssetRelationshipBulkApi', () => {
  it('calls POST with bulk data', async () => {
    await createAssetRelationshipBulkApi(
      {
        sourceId: 1,
        destinationId: [2, 3],
        sourceModel: 'asset',
        destinationModel: 'asset',
        relationId: 5,
        relationshipType: 'forward',
      },
      'asset'
    )
    expect(api.post).toHaveBeenCalledWith(
      '/asset/assetrelationship/bulk',
      expect.arrayContaining([
        expect.objectContaining({ destinationId: 2 }),
        expect.objectContaining({ destinationId: 3 }),
      ]),
      expect.any(Object)
    )
  })
})

describe('deleteAssetRelationshipApi', () => {
  it('calls DELETE with correct URL', async () => {
    await deleteAssetRelationshipApi(10, 'asset')
    expect(api.delete).toHaveBeenCalledWith('/asset/assetrelationship/10', expect.any(Object))
  })

  it('never calls a /cportal relationship write path', async () => {
    isPortalLogin.mockReturnValue(true)
    await deleteAssetRelationshipApi(10, 'asset')
    await createAssetRelationshipBulkApi(
      {
        sourceId: 1,
        destinationId: [2],
        sourceModel: 'asset',
        relationId: 5,
        relationshipType: 'forward',
      },
      'asset'
    )
    isPortalLogin.mockReturnValue(false)
    expect(api.delete).toHaveBeenCalledWith('/asset/assetrelationship/10', expect.any(Object))
    expect(api.post).toHaveBeenCalledWith(
      '/asset/assetrelationship/bulk',
      expect.any(Array),
      expect.any(Object)
    )
  })
})

// ===========================================================================
// Baseline & Variance APIs
// ===========================================================================
describe('varianceDetectionManuallyApi', () => {
  it('calls GET with assetId', async () => {
    await varianceDetectionManuallyApi(5)
    expect(api.get).toHaveBeenCalledWith('/varinaceConfig/manualdetection/5')
  })
})

describe('checkSummaryBaselineRelationExistApi', () => {
  it('calls GET with assetId', async () => {
    await checkSummaryBaselineRelationExistApi(5)
    expect(api.get).toHaveBeenCalledWith('/assetbaseline/exist/5')
  })
})

describe('getSummaryBaselineApi', () => {
  it('calls GET and transforms response', async () => {
    api.get.mockResolvedValue({ id: 1, totalCount: 1 })
    const result = await getSummaryBaselineApi(5)
    expect(api.get).toHaveBeenCalledWith('/baseline/byasset/5')
    expect(result.items[0]).toHaveProperty('baselineTransformed', true)
  })
})

describe('getSummaryBaselinesApi', () => {
  it('calls POST with criteria', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getSummaryBaselinesApi(10, { name: 'test' })
    expect(api.post).toHaveBeenCalledWith(
      '/baseline/search/byassettype',
      { name: 'test' },
      expect.objectContaining({ params: { assettypeId: 10 } })
    )
    expect(result.items[0]).toHaveProperty('baselineTransformed', true)
  })
})

describe('createSummaryBaselinesApi', () => {
  it('calls GET with correct URL', async () => {
    api.get.mockResolvedValue({ id: 1 })
    const result = await createSummaryBaselinesApi(5, 10)
    expect(api.get).toHaveBeenCalledWith('/baseline/addbaseline/5/10', {}, expect.any(Object))
    expect(result).toHaveProperty('baselineTransformed', true)
  })
})

describe('updateSummaryBaselinesApi', () => {
  it('calls GET with correct URL', async () => {
    api.get.mockResolvedValue({ id: 1 })
    const result = await updateSummaryBaselinesApi(5, 10)
    expect(api.get).toHaveBeenCalledWith('/baseline/changebaseline/5/10', {}, expect.any(Object))
    expect(result).toHaveProperty('baselineTransformed', true)
  })
})

describe('deleteSummaryBaselinesApi', () => {
  it('calls DELETE with correct URL', async () => {
    await deleteSummaryBaselinesApi(5)
    expect(api.delete).toHaveBeenCalledWith('/baseline/removebaseline/5', expect.any(Object))
  })
})

describe('getSummaryVariancesApi', () => {
  it('calls POST and transforms response', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getSummaryVariancesApi(5, null, 10, 0)
    expect(result.items[0]).toHaveProperty('varianceTransformed', true)
  })
})

describe('VarianceApprovalApi', () => {
  it('calls POST with correct payload', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await VarianceApprovalApi([1, 2], 5, 'request', [10])
    expect(api.post).toHaveBeenCalledWith('/varinace/approve', {
      model: 'request',
      varianceIds: [1, 2],
      assetId: 5,
      objectId: [10],
    })
    expect(result.items[0]).toHaveProperty('varianceTransformed', true)
  })
})

describe('VarianceRejectApi', () => {
  it('calls POST with transformed ticket data', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    await VarianceRejectApi([1], 5, { subject: 'Rejected' })
    expect(api.post).toHaveBeenCalledWith('/varinace/reject', {
      varianceIds: [1],
      assetId: 5,
      changeRest: expect.objectContaining({
        ticketServerTransformed: true,
      }),
    })
  })
})

describe('getBaselineHistoryApi', () => {
  it('calls POST and transforms response', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getBaselineHistoryApi(null, 10, 0)
    expect(result.items[0]).toHaveProperty('baselineHistoryTransformed', true)
  })
})

describe('compareBaselienApi', () => {
  it('calls GET with both baseline IDs', async () => {
    api.get.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await compareBaselienApi(1, 2)
    expect(api.get).toHaveBeenCalledWith('/baseline/compare', {
      params: { baseline1: 1, baseline2: 2 },
    })
    expect(result.items[0]).toHaveProperty('compareTransformed', true)
  })
})

describe('getVarianceHistoryApi', () => {
  it('calls POST with date filter', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getVarianceHistoryApi(5, { fromValue: 1000, toValue: 2000 }, 10, 0)
    expect(result.items[0]).toHaveProperty('varianceHistoryTransformed', true)
  })

  it('sends undefined qualDetails when no dates', async () => {
    await getVarianceHistoryApi(5, {}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: undefined },
      expect.any(Object)
    )
  })
})

// ===========================================================================
// Financial / Depreciation APIs
// ===========================================================================
describe('getAssetDepreciationCostInfoApi', () => {
  it('calls GET and transforms response', async () => {
    api.get.mockResolvedValue({ totalCost: 1000 })
    const result = await getAssetDepreciationCostInfoApi('asset_hardware', 5)
    expect(api.get).toHaveBeenCalledWith(
      '/asset/asset_hardware/5/assetcost/info',
      expect.any(Object)
    )
    expect(result).toHaveProperty('costInfoTransformed', true)
  })
})

describe('searchFinancialCostApi', () => {
  it('calls POST and transforms response', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await searchFinancialCostApi('asset_hardware', 5, 10, 0)
    expect(result.items[0]).toHaveProperty('costTransformed', true)
  })
})

describe('createFinancialCostApi', () => {
  it('calls POST with transformed data', async () => {
    api.post.mockResolvedValue({ id: 1 })
    const result = await createFinancialCostApi('asset_hardware', 5, {
      amount: 100,
    })
    expect(api.post).toHaveBeenCalledWith(
      '/asset/asset_hardware/5/assetcost',
      expect.objectContaining({ costServerTransformed: true }),
      expect.any(Object)
    )
    expect(result).toHaveProperty('costTransformed', true)
  })
})

describe('updateFinancialCostApi', () => {
  it('calls PATCH with transformed data', async () => {
    api.patch.mockResolvedValue({ id: 1 })
    const result = await updateFinancialCostApi('asset_hardware', 5, {
      id: 10,
      amount: 200,
    })
    expect(api.patch).toHaveBeenCalledWith(
      '/asset/asset_hardware/5/assetcost/10',
      expect.objectContaining({ costServerTransformed: true }),
      expect.any(Object)
    )
    expect(result).toHaveProperty('costTransformed', true)
  })
})

describe('deleteFinancialCostApi', () => {
  it('calls DELETE with correct URL', async () => {
    await deleteFinancialCostApi('asset_hardware', 5, 10)
    expect(api.delete).toHaveBeenCalledWith(
      '/asset/asset_hardware/5/assetcost/10',
      expect.any(Object)
    )
  })
})

describe('getAssetDepreciationInfoApi', () => {
  it('calls GET and transforms response', async () => {
    api.get.mockResolvedValue({ value: 500 })
    const result = await getAssetDepreciationInfoApi('asset_hardware', 5)
    expect(api.get).toHaveBeenCalledWith(
      '/asset/asset_hardware/assetdepreciation/byid/5',
      expect.any(Object)
    )
    expect(result).toHaveProperty('depreciationTransformed', true)
  })
})

describe('assetDepreciationTableApi', () => {
  it('calls POST and transforms response', async () => {
    api.post.mockResolvedValue({
      assetDepreciationScheduleResponses: [{ period: 1 }],
    })
    const result = await assetDepreciationTableApi('asset_hardware', 5)
    expect(result[0]).toHaveProperty('depreciationListTransformed', true)
  })

  it('returns empty array when no schedule data', async () => {
    api.post.mockResolvedValue({
      assetDepreciationScheduleResponses: null,
    })
    const result = await assetDepreciationTableApi('asset_hardware', 5)
    expect(result).toEqual([])
  })
})

// ===========================================================================
// Reconcile & Movement APIs
// ===========================================================================
describe('reconcileAssetApi', () => {
  it('calls POST with objectIds', async () => {
    await reconcileAssetApi('asset_hardware', [1, 2])
    expect(api.post).toHaveBeenCalledWith(
      '/asset/reconcile',
      { objectIds: [1, 2] },
      expect.any(Object)
    )
  })
})

describe('getAssetMovementAndRepairHistoryApi', () => {
  it('calls POST with date filter and sort_by for history type', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getAssetMovementAndRepairHistoryApi(
      { startDate: 1000, endDate: 2000 },
      'asset_hardware',
      5,
      'history',
      10,
      0
    )
    expect(api.post).toHaveBeenCalledWith(
      '/asset/movement/history/asset_hardware/5',
      expect.any(Object),
      expect.objectContaining({
        params: expect.objectContaining({ sort_by: 'movementDate' }),
      })
    )
    expect(result.items[0]).toHaveProperty('movementTransformed', true)
  })

  it('uses createdTime sort for non-history type', async () => {
    await getAssetMovementAndRepairHistoryApi({}, 'asset_hardware', 5, 'repair', 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/asset/movement/repair/asset_hardware/5',
      expect.any(Object),
      expect.objectContaining({
        params: expect.objectContaining({ sort_by: 'createdTime' }),
      })
    )
  })
})

// ===========================================================================
// Used By / Location APIs
// ===========================================================================
describe('getUsedByOrLocationApi', () => {
  it('calls POST with qualification filters', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getUsedByOrLocationApi(
      { type: 'used_by', moduleName: 'asset', ids: [1] },
      10,
      0
    )
    expect(result.items[0]).toHaveProperty('usedByTransformed', true)
  })

  it('posts to the /cportal twin on the support portal', async () => {
    isPortalLogin.mockReturnValueOnce(true)
    await getUsedByOrLocationApi({}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/cportal/assetFieldTransitionHistory/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('sends undefined qualDetails when no filters', async () => {
    await getUsedByOrLocationApi({}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: undefined },
      expect.any(Object)
    )
  })
})

describe('getHardwareAssetTypeApi', () => {
  it('calls POST and transforms response', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getHardwareAssetTypeApi('asset_hardware', null, 10, 0)
    expect(result.items[0]).toHaveProperty('listTransformed', true)
  })
})

// ===========================================================================
// Geolocation APIs
// ===========================================================================
describe('getGeolocationHistory', () => {
  it('calls POST with date filter', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getGeolocationHistory(5, { startDate: 1000, endDate: 2000 }, 10, 0)
    expect(result.items[0]).toHaveProperty('geoHistoryTransformed', true)
  })
})

describe('getGeolocationCoordinatesApi', () => {
  it('calls POST with id filter', async () => {
    api.post.mockResolvedValue([{ lat: 1, lng: 2 }])
    // mock totalCount on array
    const mockData = [{ lat: 1, lng: 2 }]
    mockData.totalCount = 1
    api.post.mockResolvedValue(mockData)
    const result = await getGeolocationCoordinatesApi({ ids: [1] }, 10, 0)
    expect(result.items[0]).toHaveProperty('geoCoordTransformed', true)
  })
})

describe('searchAssetSystemActionApi', () => {
  it('calls POST and transforms response', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await searchAssetSystemActionApi(5, 10, 0)
    expect(result.items[0]).toHaveProperty('systemActionTransformed', true)
  })
})

describe('getgetAssetUtilizationHistoryApi', () => {
  it('calls POST with date filter', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getgetAssetUtilizationHistoryApi(
      { startDate: 1000, endDate: 2000 },
      5,
      10,
      0
    )
    expect(result.items[0]).toHaveProperty('utilizationTransformed', true)
  })
})

// ===========================================================================
// Download APIs
// ===========================================================================
describe('downloadDepreciationApi', () => {
  it('calls POST and shows file notification', async () => {
    api.post.mockResolvedValue({ referenceId: 'ref-123' })
    await downloadDepreciationApi('asset_hardware', { format: 'csv' })
    expect(api.post).toHaveBeenCalledWith('analytics/download/asset_hardware/data', {
      format: 'csv',
    })
    expect(showFileGenerationNotification).toHaveBeenCalled()
  })
})

describe('downloadAssetRelationApi', () => {
  it('calls POST and shows file notification', async () => {
    api.post.mockResolvedValue({ referenceId: 'ref-456' })
    await downloadAssetRelationApi('asset_hardware', { format: 'xlsx' })
    expect(showFileGenerationNotification).toHaveBeenCalled()
  })
})

// ===========================================================================
// Suggested Relationship APIs
// ===========================================================================
describe('getSuggestedRelationshipApi', () => {
  it('calls POST and transforms response', async () => {
    api.post.mockResolvedValue({
      objectList: [
        {
          id: 1,
          destinationTypeId: 2,
          relationTypeId: 3,
          inverse: false,
          refId: 4,
        },
      ],
    })
    const result = await getSuggestedRelationshipApi(10)
    expect(api.post).toHaveBeenCalledWith(
      '/suggested-relationship/get-all-relation/10',
      expect.any(Object)
    )
    expect(result[0]).toEqual({
      id: 1,
      destinationTypeId: 2,
      sourceTypeId: 10,
      relationTypeId: 3,
      inverse: false,
      refId: 4,
    })
  })

  it('builds qualifications from filters', async () => {
    api.post.mockResolvedValue({ objectList: [] })
    await getSuggestedRelationshipApi(10, {
      relationTypeId: 5,
      relationshipType: 'inverse',
    })
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails).toHaveLength(2)
  })
})

describe('createSuggestedRelaionshipApi', () => {
  it('calls POST with transformed data', async () => {
    api.post.mockResolvedValue({ id: 1 })
    await createSuggestedRelaionshipApi({ sourceId: 1, destId: 2 })
    expect(api.post).toHaveBeenCalledWith(
      '/suggested-relationship',
      expect.objectContaining({ suggestedServerTransformed: true }),
      expect.any(Object)
    )
  })
})

describe('updateSuggestedRelaionshipApi', () => {
  it('calls PATCH with transformed data', async () => {
    api.patch.mockResolvedValue({ id: 1 })
    await updateSuggestedRelaionshipApi(5, { sourceId: 1 })
    expect(api.patch).toHaveBeenCalledWith(
      '/suggested-relationship/5',
      expect.objectContaining({ suggestedServerTransformed: true }),
      expect.any(Object)
    )
  })
})

describe('deleteSuggestedRelaionshipApi', () => {
  it('calls DELETE with correct URL', async () => {
    await deleteSuggestedRelaionshipApi(5)
    expect(api.delete).toHaveBeenCalledWith('/suggested-relationship/5', expect.any(Object))
  })
})

// ===========================================================================
// Warranty APIs
// ===========================================================================
describe('syncWarrantyApi', () => {
  it('calls POST with correct URL', async () => {
    await syncWarrantyApi(10, 5)
    expect(api.post).toHaveBeenCalledWith('/warrantysync/execute/10/5', {}, expect.any(Object))
  })
})

describe('bulkSyncWarrantyApi', () => {
  it('calls POST with objectIds', async () => {
    api.post.mockResolvedValue({ successIds: [1], failerIds: {} })
    await bulkSyncWarrantyApi(10, [1, 2])
    expect(api.post).toHaveBeenCalledWith('/warrantysync/execute/10', {
      objectIds: [1, 2],
    })
  })

  it('shows success toast when successIds present', async () => {
    api.post.mockResolvedValue({ successIds: [1], failerIds: {} })
    await bulkSyncWarrantyApi(10, [1])
    expect(successToast).toHaveBeenCalled()
  })

  it('returns failed items', async () => {
    api.post.mockResolvedValue({
      successIds: [],
      failerIds: { 2: { userMessage: 'Sync failed' } },
    })
    const result = await bulkSyncWarrantyApi(10, [2])
    expect(result.failed).toEqual([{ id: 2, message: 'Sync failed' }])
  })
})

// ===========================================================================
// EOSL APIs
// ===========================================================================
describe('updateEoslDataApi', () => {
  it('calls GET with correct URL', async () => {
    await updateEoslDataApi(5)
    expect(api.get).toHaveBeenCalledWith('/asset_software/5/updateEoslData', {})
  })
})

describe('bulkUpdateEoslDataApi', () => {
  it('calls POST with objectIds', async () => {
    await bulkUpdateEoslDataApi([1, 2])
    expect(api.post).toHaveBeenCalledWith('/asset_software/bulk/updateEoslData', {
      objectIds: [1, 2],
    })
  })
})

// ===========================================================================
// EDGE CASE & BRANCH COVERAGE TESTS
// ===========================================================================

describe('searchAssetsApi — edge cases', () => {
  it('handles size=0 explicitly', async () => {
    await searchAssetsApi('asset_hardware', null, 0, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Object),
      expect.objectContaining({
        params: expect.objectContaining({ size: 0 }),
      })
    )
  })

  it('does not include sort_by when sortedColumn is falsy', async () => {
    await searchAssetsApi('asset_hardware', null, 10, 0, null)
    const params = api.post.mock.calls[0][2].params
    expect(params).not.toHaveProperty('sort_by')
  })

  it('does not spread null additionalUrlParams', async () => {
    await searchAssetsApi('asset_hardware', null, 10, 0, null, null)
    // Should not throw
    expect(api.post).toHaveBeenCalled()
  })
})

describe('searchNutanixAssetsApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await searchNutanixAssetsApi('asset_hardware', null, 5, 10, 0)
    expect(result.items).toEqual([])
  })

  it('includes qualifications in body when provided', async () => {
    const quals = { field: 'test' }
    await searchNutanixAssetsApi('asset_hardware', quals, 5, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: quals },
      expect.any(Object)
    )
  })

  it('handles additionalUrlParams', async () => {
    await searchNutanixAssetsApi('asset_hardware', null, 5, 10, 0, 'name', { extra: true })
    const params = api.post.mock.calls[0][2].params
    expect(params).toHaveProperty('extra', true)
    expect(params).toHaveProperty('sort_by', 'name')
  })
})

describe('searchComputerAssetsApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await searchComputerAssetsApi('asset_hardware', null, 10, 0)
    expect(result.items).toEqual([])
  })

  it('includes qualifications when provided', async () => {
    await searchComputerAssetsApi('asset_hardware', { f: 1 }, 10, 0, 'name')
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: { f: 1 } },
      expect.objectContaining({
        params: expect.objectContaining({ sort_by: 'name' }),
      })
    )
  })
})

describe('getApi — CMDB edge cases', () => {
  it('passes notify=true by default', async () => {
    api.get.mockResolvedValue({ id: 1 })
    await getApi('asset_hardware', 42)
    expect(api.get).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ notify: true })
    )
  })
})

describe('myAssetsUserByIdApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.get.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await myAssetsUserByIdApi('asset', 10)
    expect(result.items).toEqual([])
  })

  it('defaults moduleName to asset', async () => {
    api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
    await myAssetsUserByIdApi(undefined, 10)
    expect(api.get).toHaveBeenCalledWith('/myasset/user/10', { params: {} })
  })
})

describe('updateApi — CMDB path', () => {
  it('uses cmdb/ci URL for CMDB module', async () => {
    api.patch.mockResolvedValue({ id: 1 })
    await updateApi('cmdb', { id: 5, name: 'CI' })
    expect(api.patch).toHaveBeenCalledWith('/cmdb/ci/5', expect.any(Object), expect.any(Object))
  })

  it('uses updated_successfully message by default', async () => {
    api.patch.mockResolvedValue({ id: 1 })
    await updateApi('asset_hardware', { id: 1 })
    expect(api.patch).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Object),
      expect.objectContaining({
        message: expect.stringContaining('updated_successfully'),
      })
    )
  })
})

describe('bulkUpdateApi — edge cases', () => {
  it('does not show toast when no successIds', async () => {
    api.patch.mockResolvedValue({ successIds: [], failerIds: {} })
    await bulkUpdateApi('asset_hardware', [1], {})
    expect(successToast).not.toHaveBeenCalled()
  })

  it('uses added_successfully message for add action', async () => {
    api.patch.mockResolvedValue({ successIds: [1], failerIds: {} })
    await bulkUpdateApi('asset_hardware', [1], {}, 'asset', 'add')
    expect(successToast).toHaveBeenCalledWith(expect.stringContaining('added_successfully'))
  })

  it('uses plural message for multiple successIds', async () => {
    api.patch.mockResolvedValue({ successIds: [1, 2], failerIds: {} })
    await bulkUpdateApi('asset_hardware', [1, 2], {})
    expect(successToast).toHaveBeenCalledWith(
      expect.stringContaining('updated_successfully_multiple')
    )
  })

  it('uses added_successfully_multiple for add action with multiple', async () => {
    api.patch.mockResolvedValue({ successIds: [1, 2], failerIds: {} })
    await bulkUpdateApi('asset_hardware', [1, 2], {}, 'asset', 'add')
    expect(successToast).toHaveBeenCalledWith(
      expect.stringContaining('added_successfully_multiple')
    )
  })

  it('handles multiple failure IDs', async () => {
    api.patch.mockResolvedValue({
      successIds: [],
      failerIds: {
        5: { userMessage: 'Error A' },
        6: { userMessage: 'Error B' },
      },
    })
    const result = await bulkUpdateApi('asset_hardware', [5, 6], {})
    expect(result.failed).toHaveLength(2)
    expect(result.failed[0].id).toBe(5)
    expect(result.failed[1].id).toBe(6)
  })

  it('uses custom message when provided', async () => {
    api.patch.mockResolvedValue({ successIds: [1], failerIds: {} })
    await bulkUpdateApi('asset_hardware', [1], {}, null, null, 'Custom msg')
    expect(successToast).toHaveBeenCalledWith('Custom msg')
  })
})

describe('bulkDeleteApi — CMDB path', () => {
  it('uses cmdb/ci prefix for CMDB module', async () => {
    api.delete.mockResolvedValue({ successIds: [], failerIds: {} })
    await bulkDeleteApi('cmdb', [1])
    expect(api.delete).toHaveBeenCalledWith('/cmdb/ci/cmdb/bulk/delete', expect.any(Object))
  })

  it('does not show toast when no successIds', async () => {
    api.delete.mockResolvedValue({ successIds: [], failerIds: {} })
    await bulkDeleteApi('asset_hardware', [1])
    expect(successToast).not.toHaveBeenCalled()
  })
})

describe('bulkPermanentDeleteApi — CMDB path', () => {
  it('uses cmdb/ci URL for CMDB module', async () => {
    await bulkPermanentDeleteApi('cmdb', [1])
    expect(api.delete).toHaveBeenCalledWith(
      '/cmdb/ci/cmdb/bulk/permanentdelete',
      expect.any(Object)
    )
  })
})

describe('bulkUnarchiveApi — CMDB path', () => {
  it('uses cmdb/ci URL for CMDB module', async () => {
    api.post.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
    await bulkUnarchiveApi('cmdb', [1])
    expect(api.post).toHaveBeenCalledWith('/cmdb/ci/cmdb/bulk/restore', { objectIds: [1] })
  })
})

describe('generateAssociateBarcodeApi — response', () => {
  it('transforms items with transformAssetForList', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }] })
    const result = await generateAssociateBarcodeApi('asset_hardware', [1])
    expect(result.items[0]).toHaveProperty('listTransformed', true)
  })

  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null })
    const result = await generateAssociateBarcodeApi('asset_hardware', [1])
    expect(result.items).toEqual([])
  })
})

describe('searchAssetPropertiesApi — CMDB', () => {
  it('uses cmdb/ci URL for CMDB module', async () => {
    api.get.mockResolvedValue({ id: 1 })
    await searchAssetPropertiesApi('cmdb', 5, 'network')
    expect(api.get).toHaveBeenCalledWith(
      '/cmdb/ci/5/assetPropertyGroup/network',
      expect.any(Object)
    )
  })
})

describe('updatePropertyGroupApi — CMDB', () => {
  it('uses cmdb/ci URL for CMDB module', async () => {
    await updatePropertyGroupApi('cmdb', { id: 10, model: 'test' })
    expect(api.patch).toHaveBeenCalledWith(
      '/cmdb/ci/assetPropertyGroup/10',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('uses custom message when provided', async () => {
    await updatePropertyGroupApi('asset_hardware', { id: 10, model: 'test' }, 'Custom update msg')
    expect(api.patch).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Object),
      expect.objectContaining({ message: 'Custom update msg' })
    )
  })
})

describe('searchAssetComponentsApi — CMDB', () => {
  it('uses cmdb/ci URL for CMDB module', async () => {
    api.post.mockResolvedValue({
      discoveryComponentRestList: [],
      totalCount: 0,
    })
    await searchAssetComponentsApi('cmdb', [], 5, 'bios', 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/cmdb/ci/5/discoveryComponent/bios',
      expect.any(Object),
      expect.any(Object)
    )
  })
})

describe('getMyAssetApi — edge cases', () => {
  it('defaults to asset when no moduleName', async () => {
    await getMyAssetApi()
    expect(api.post).toHaveBeenCalledWith('/cportal/myasset/search/byqual', {}, expect.any(Object))
  })

  it('passes additionalUrlParams', async () => {
    await getMyAssetApi('asset', { size: 5 })
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      {},
      expect.objectContaining({ params: { size: 5 } })
    )
  })
})

describe('getMyAssetListApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await getMyAssetListApi('myasset', null, null, 10, 0)
    expect(result.items).toEqual([])
  })

  it('includes sortedColumn and additionalUrlParams', async () => {
    await getMyAssetListApi('myasset', 'hardware', null, 10, 0, 'displayName', { archived: true })
    const params = api.post.mock.calls[0][2].params
    expect(params).toHaveProperty('sort_by', 'displayName')
    expect(params).toHaveProperty('archived', true)
  })
})

describe('getAssetCiByUserIdApi — edge cases', () => {
  it('handles empty objectList', async () => {
    api.get.mockResolvedValue({ objectList: [] })
    const result = await getAssetCiByUserIdApi('asset', 7)
    expect(result.items).toEqual([])
  })
})

describe('getScanHistoryApi — CMDB path', () => {
  it('uses cmdb/ci URL for CMDB module', async () => {
    await getScanHistoryApi('cmdb', {}, 5, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/cmdb/ci/5/assetscanaudit/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('excludes discoveryMethod when value is "all"', async () => {
    await getScanHistoryApi(
      'asset_hardware',
      { startDate: 1000, endDate: 2000, discoveryMethod: 'all' },
      5,
      10,
      0
    )
    const callBody = api.post.mock.calls[0][1]
    expect(callBody.qualDetails).toHaveLength(1) // only date filter
  })
})

describe('getChangeLogApi — edge cases', () => {
  it('sends undefined qualDetails when no dates', async () => {
    await getChangeLogApi({}, 5, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: undefined },
      expect.any(Object)
    )
  })
})

describe('getWolHistoryApi — edge cases', () => {
  it('sends undefined qualDetails when no dates', async () => {
    await getWolHistoryApi({}, 5, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: undefined },
      expect.any(Object)
    )
  })
})

describe('searchAssetInstallationApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await searchAssetInstallationApi(5, null, 10, 0)
    expect(result.items).toEqual([])
  })
})

describe('searchSoftwareComponentApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await searchSoftwareComponentApi(5, null, 10, 0)
    expect(result.items).toEqual([])
  })

  it('includes qualifications when provided', async () => {
    await searchSoftwareComponentApi(5, { f: 1 }, 10, 0, 'name')
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: { f: 1 } },
      expect.objectContaining({
        params: expect.objectContaining({ sort_by: 'name' }),
      })
    )
  })
})

describe('getVmDetailsApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.get.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await getVmDetailsApi(5, 10, 0, 'asset_hardware')
    expect(result.items).toEqual([])
  })
})

describe('getSnmpPropertyValueApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.get.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await getSnmpPropertyValueApi(5, 'scalar')
    expect(result.items).toEqual([])
  })
})

describe('scanBarcodeApi — edge case', () => {
  it('returns item with detailTransformed when data has content', async () => {
    api.post.mockResolvedValue({ id: 42, name: 'Test' })
    const result = await scanBarcodeApi('BC999')
    expect(result.item.id).toBe(42)
    expect(result.item.detailTransformed).toBe(true)
  })
})

describe('searchSoftwareAssetsWithoutOSApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await searchSoftwareAssetsWithoutOSApi(null, 10, 0)
    expect(result.items).toEqual([])
  })

  it('includes qualifications when provided', async () => {
    await searchSoftwareAssetsWithoutOSApi({ f: 1 }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: { f: 1 } },
      expect.any(Object)
    )
  })
})

describe('searchSoftwareAssetsSoftwareLicenseApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await searchSoftwareAssetsSoftwareLicenseApi(null, 10, 0)
    expect(result.items).toEqual([])
  })
})

describe('establishRDPSessionApi — edge cases', () => {
  it('defaults data to empty object', async () => {
    api.post.mockResolvedValue({ rdpToken: 'tok' })
    await establishRDPSessionApi(5)
    expect(api.post).toHaveBeenCalledWith('/rdp/obtaintoken/5', {})
  })
})

describe('getRDPRecordingApi — edge cases', () => {
  it('returns empty array when data is empty', async () => {
    api.get.mockResolvedValue([])
    const result = await getRDPRecordingApi('asset-1')
    expect(result).toEqual([])
  })
})

describe('getAssetRelationshipsApi — icon handling', () => {
  it('generates icon name from non-numeric assetIconName', async () => {
    api.get.mockResolvedValue({
      assetLinkNodeRest: [
        {
          relationshipId: 1,
          destinationId: 2,
          destinationModel: 'asset',
          destinationName: 'Test',
          assetDisplayName: 'Display',
          assetType: 3,
          assetIconName: 'Server Rack',
          relationshipName: 'rel',
          towardsAsked: false,
          sourceId: 1,
          sourceModel: 'asset',
          colourCode: '#fff',
          mainNodeModel: 'asset',
          mainNodeId: 1,
        },
      ],
    })
    const result = await getAssetRelationshipsApi('asset_hardware', 5, 'asset', {})
    expect(result[0].assetIconName).toBe('serverrackIcon')
  })

  it('handles empty assetIconName', async () => {
    api.get.mockResolvedValue({
      assetLinkNodeRest: [
        {
          relationshipId: 1,
          destinationId: 2,
          destinationModel: 'asset',
          destinationName: 'Test',
          assetDisplayName: 'Display',
          assetType: 3,
          assetIconName: '',
          relationshipName: 'rel',
          towardsAsked: false,
          sourceId: 1,
          sourceModel: 'asset',
          colourCode: '#fff',
          mainNodeModel: 'asset',
          mainNodeId: 1,
        },
      ],
    })
    const result = await getAssetRelationshipsApi('asset_hardware', 5, 'asset', {})
    expect(result[0].assetIconName).toBe('Icon')
  })

  it('handles null assetIconName', async () => {
    api.get.mockResolvedValue({
      assetLinkNodeRest: [
        {
          relationshipId: 1,
          destinationId: 2,
          destinationModel: 'asset',
          destinationName: 'Test',
          assetDisplayName: 'Display',
          assetType: 3,
          assetIconName: null,
          relationshipName: 'rel',
          towardsAsked: false,
          sourceId: 1,
          sourceModel: 'asset',
          colourCode: '#fff',
          mainNodeModel: 'asset',
          mainNodeId: 1,
        },
      ],
    })
    const result = await getAssetRelationshipsApi('asset_hardware', 5, 'asset', {})
    expect(result[0].assetIconName).toBe('Icon')
  })

  it('returns empty array when assetLinkNodeRest is empty', async () => {
    api.get.mockResolvedValue({ assetLinkNodeRest: [] })
    const result = await getAssetRelationshipsApi('asset_hardware', 5, 'asset', {})
    expect(result).toEqual([])
  })
})

describe('createAssetRelationshipApi — CMDB messages', () => {
  it('uses ci prefix in message for CMDB module', async () => {
    await createAssetRelationshipApi(
      {
        sourceId: 1,
        destinationId: 2,
        sourceModel: 'cmdb',
        destinationModel: 'cmdb',
        relationId: 5,
        relationshipType: 'forward',
      },
      'cmdb'
    )
    expect(api.post).toHaveBeenCalledWith(
      '/cmdb/assetrelationship',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('maps requester to user', async () => {
    await createAssetRelationshipApi(
      {
        sourceId: 1,
        destinationId: 2,
        sourceModel: 'asset',
        destinationModel: 'requester',
        relationId: 5,
        relationshipType: 'forward',
      },
      'asset'
    )
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ destinationModel: 'user' }),
      expect.any(Object)
    )
  })
})

describe('deleteAssetRelationshipApi — CMDB', () => {
  it('uses cmdb prefix in URL for CMDB module', async () => {
    await deleteAssetRelationshipApi(10, 'cmdb')
    expect(api.delete).toHaveBeenCalledWith('/cmdb/assetrelationship/10', expect.any(Object))
  })
})

describe('getSummaryBaselineApi — edge cases', () => {
  it('wraps empty data in array', async () => {
    api.get.mockResolvedValue({ totalCount: 0 })
    const result = await getSummaryBaselineApi(5)
    expect(result.items).toHaveLength(1)
    expect(result.items[0]).toHaveProperty('baselineTransformed', true)
  })
})

describe('getSummaryVariancesApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await getSummaryVariancesApi(5, null, 10, 0)
    expect(result.items).toEqual([])
  })

  it('passes qualifications when provided', async () => {
    await getSummaryVariancesApi(5, { qualDetails: 'test' }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/assetvariance/5',
      { qualDetails: 'test' },
      expect.any(Object)
    )
  })
})

describe('getBaselineHistoryApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await getBaselineHistoryApi(null, 10, 0)
    expect(result.items).toEqual([])
  })

  it('passes qualifications when provided', async () => {
    await getBaselineHistoryApi({ qualDetails: 'test' }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/assetbaseline/search/byqual',
      { qualDetails: 'test' },
      expect.any(Object)
    )
  })
})

describe('compareBaselienApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.get.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await compareBaselienApi(1, 2)
    expect(result.items).toEqual([])
  })
})

describe('searchFinancialCostApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await searchFinancialCostApi('asset_hardware', 5, 10, 0)
    expect(result.items).toEqual([])
  })
})

describe('getAssetMovementAndRepairHistoryApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await getAssetMovementAndRepairHistoryApi(
      {},
      'asset_hardware',
      5,
      'history',
      10,
      0
    )
    expect(result.items).toEqual([])
  })

  it('uses movementDate for between query when type is history', async () => {
    await getAssetMovementAndRepairHistoryApi(
      { startDate: 1000, endDate: 2000 },
      'asset_hardware',
      5,
      'history',
      10,
      0
    )
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails[0].field).toBe('movementDate')
  })

  it('uses createdTime for between query when type is repair', async () => {
    await getAssetMovementAndRepairHistoryApi(
      { startDate: 1000, endDate: 2000 },
      'asset_hardware',
      5,
      'repair',
      10,
      0
    )
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails[0].field).toBe('createdTime')
  })
})

describe('getRdpHistoryApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await getRdpHistoryApi(10, 0)
    expect(result.items).toEqual([])
  })

  it('defaults additionalParams to empty object', async () => {
    await getRdpHistoryApi(10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      {},
      expect.objectContaining({
        params: expect.objectContaining({ sort_by: 'startTime' }),
      })
    )
  })
})

describe('getUsedByOrLocationApi — all filter branches', () => {
  it('builds quals for approvalStatus filter', async () => {
    await getUsedByOrLocationApi({ approvalStatus: 'pending' }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ qualDetails: expect.any(Array) }),
      expect.any(Object)
    )
  })

  it('sends undefined qualDetails when only moduleNames (not in condition)', async () => {
    // moduleNames alone does not trigger qualification building
    // (only type, moduleName, ids, or approvalStatus do)
    await getUsedByOrLocationApi({ moduleNames: ['asset', 'cmdb'] }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: undefined },
      expect.any(Object)
    )
  })

  it('builds quals for moduleName (singular) filter', async () => {
    await getUsedByOrLocationApi({ moduleName: 'asset' }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ qualDetails: expect.any(Array) }),
      expect.any(Object)
    )
  })
})

describe('getHardwareAssetTypeApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await getHardwareAssetTypeApi('asset_hardware', null, 10, 0)
    expect(result.items).toEqual([])
  })
})

describe('searchAssetSystemActionApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await searchAssetSystemActionApi(5, 10, 0)
    expect(result.items).toEqual([])
  })
})

describe('getgetAssetUtilizationHistoryApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await getgetAssetUtilizationHistoryApi({}, 5, 10, 0)
    expect(result.items).toEqual([])
  })

  it('sends undefined qualDetails when no dates', async () => {
    await getgetAssetUtilizationHistoryApi({}, 5, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: undefined },
      expect.any(Object)
    )
  })
})

describe('getSuggestedRelationshipApi — edge cases', () => {
  it('returns empty array when objectList is empty', async () => {
    api.post.mockResolvedValue({ objectList: [] })
    const result = await getSuggestedRelationshipApi(10)
    expect(result).toEqual([])
  })

  it('handles no qualifications', async () => {
    api.post.mockResolvedValue({ objectList: [] })
    await getSuggestedRelationshipApi(10, null)
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails).toEqual([])
  })

  it('builds only relationTypeId qual when no relationshipType', async () => {
    api.post.mockResolvedValue({ objectList: [] })
    await getSuggestedRelationshipApi(10, { relationTypeId: 5 })
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails).toHaveLength(1)
    expect(body.qualDetails[0].field).toBe('relationTypeId')
  })
})

describe('bulkSyncWarrantyApi — edge cases', () => {
  it('does not show toast when no successIds', async () => {
    api.post.mockResolvedValue({ successIds: [], failerIds: {} })
    await bulkSyncWarrantyApi(10, [1])
    expect(successToast).not.toHaveBeenCalled()
  })

  it('handles empty failerIds', async () => {
    api.post.mockResolvedValue({ successIds: [1] })
    const result = await bulkSyncWarrantyApi(10, [1])
    expect(result.failed).toEqual([])
  })
})

describe('getGeolocationHistory — edge cases', () => {
  it('sends undefined qualDetails when no dates', async () => {
    await getGeolocationHistory(5, {}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: undefined },
      expect.any(Object)
    )
  })
})

describe('getGeolocationCoordinatesApi — edge cases', () => {
  it('sends undefined qualDetails when no ids filter', async () => {
    api.post.mockResolvedValue([])
    await getGeolocationCoordinatesApi({}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: undefined },
      expect.any(Object)
    )
  })
})

describe('updateGeolocationNameApi', () => {
  it('PATCHes the resolved location name on the geohistory record (silently)', async () => {
    await updateGeolocationNameApi(7, 'New York, USA')
    expect(api.patch).toHaveBeenCalledWith(
      '/asset/geohistory/7',
      { locationName: 'New York, USA' },
      { notify: false }
    )
  })
})

describe('getGeolocationNameApi', () => {
  it('GETs the reverse-geocode endpoint with lat/lon params', async () => {
    api.get.mockResolvedValue({ displayName: 'London, UK' })
    await getGeolocationNameApi(51.5, -0.1)
    expect(api.get).toHaveBeenCalledWith('/asset/geohistory/reverse', {
      params: { lat: 51.5, lon: -0.1 },
      notify: false,
    })
  })

  it('returns the displayName from the response', async () => {
    api.get.mockResolvedValue({ displayName: 'London, UK' })
    const result = await getGeolocationNameApi(51.5, -0.1)
    expect(result).toBe('London, UK')
  })

  it('returns undefined when the response has no displayName', async () => {
    api.get.mockResolvedValue({})
    const result = await getGeolocationNameApi(0, 0)
    expect(result).toBeUndefined()
  })
})

describe('fetchSoftwareUninstallTaskApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await fetchSoftwareUninstallTaskApi(5, {}, 10, 0)
    expect(result.items).toEqual([])
  })

  it('handles null searchCriterias', async () => {
    await fetchSoftwareUninstallTaskApi(5, null, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      { qualDetails: undefined },
      expect.any(Object)
    )
  })
})

describe('getVarianceHistoryApi — edge cases', () => {
  it('returns empty items when objectList is null', async () => {
    api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
    const result = await getVarianceHistoryApi(5, {}, 10, 0)
    expect(result.items).toEqual([])
  })
})
