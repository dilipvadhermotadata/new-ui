import { describe, it, expect, vi, beforeEach } from 'vitest'

const { api, errorToast, portal } = vi.hoisted(() => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  errorToast: vi.fn(),
  portal: { value: false },
}))

vi.mock('@api', () => ({ default: api }))
vi.mock('@utils/auth', () => ({ isPortalLogin: () => portal.value }))
vi.mock('@utils/public-id-codec', () => ({ encodePublicId: (id) => `enc(${id})` }))
vi.mock('@utils/get-module-translator', () => {
  const tc = (k, n) => (n ? `${k}#${n}` : k)
  return {
    getRootTranslator: () => (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    getRootPluaralTranslator: () => tc,
    getModuleTranslator: () => (k) => k,
    getModulePluaralTranslator: () => tc,
  }
})
vi.mock('@motadata/ui', async (importOriginal) => ({
  ...(await importOriginal()),
  successToast: vi.fn(),
  errorToast,
  successNotification: vi.fn(),
}))
// Tag every transformer so assertions can tell a row was mapped without re-testing the transformer itself.
vi.mock('@data/asset', async (importOriginal) => {
  const actual = await importOriginal()
  return Object.fromEntries(
    Object.entries(actual).map(([k, v]) =>
      typeof v === 'function' ? [k, vi.fn((d) => ({ ...d, via: k }))] : [k, v]
    )
  )
})

import Constants from '@constants'
import * as A from '../asset-api'

const SORT = 'name'
const EXTRA = { x: 1 }

beforeEach(() => {
  vi.clearAllMocks()
  portal.value = false
  Object.values(api).forEach((fn) => fn.mockResolvedValue({}))
})

const lastCall = (method) => {
  const c = api[method].mock.calls.at(-1)
  const hasBody = method === 'post' || method === 'patch'
  return { url: c[0], body: hasBody ? c[1] : undefined, cfg: hasBody ? c[2] : c[1] }
}

// [name, invoke(limit, offset), method, url] — all paginate with `size: limit ?? 1000`
const limitPaged = [
  [
    'searchAssetsApi',
    (l, o) => A.searchAssetsApi('asset_hardware', null, l, o, SORT),
    'post',
    '/asset/asset_hardware/search/byqual',
  ],
  [
    'searchAssetsApi (cmdb)',
    (l, o) => A.searchAssetsApi(Constants.CMDB, null, l, o),
    'post',
    `/cmdb/ci/${Constants.CMDB}/search/byqual`,
  ],
  [
    'searchNutanixAssetsApi',
    (l, o) => A.searchNutanixAssetsApi('asset_hardware', null, 7, l, o, SORT, null),
    'post',
    '/asset/7/nutanix',
  ],
  [
    'searchNutanixAssetsApi (cmdb)',
    (l, o) => A.searchNutanixAssetsApi(Constants.CMDB, null, 7, l, o),
    'post',
    '/cmdb/ci/7/nutanix',
  ],
  [
    'searchComputerAssetsApi',
    (l, o) => A.searchComputerAssetsApi('asset_hardware', null, l, o, SORT),
    'post',
    '/asset/asset_hardware/Computer/search/byqual',
  ],
  [
    'getMyAssetListApi',
    (l, o) => A.getMyAssetListApi('asset', 'asset_hardware', null, l, o, SORT, EXTRA),
    'post',
    '/cportal/asset/asset_hardware/search/byqual',
  ],
  [
    'getMyAssetListApi (no model)',
    (l, o) => A.getMyAssetListApi('asset', undefined, null, l, o),
    'post',
    '/cportal/asset/search/byqual',
  ],
  [
    'searchAssetInstallationApi',
    (l, o) => A.searchAssetInstallationApi(4, null, l, o, SORT),
    'post',
    '/software_asset/4/installation/search/byqual',
  ],
  [
    'fetchSoftwareUninstallTaskApi',
    (l, o) => A.fetchSoftwareUninstallTaskApi(4, null, l, o),
    'post',
    '/asset_software/4/uninstalltionTask/search/byqual',
  ],
  [
    'searchSoftwareComponentApi',
    (l, o) => A.searchSoftwareComponentApi(4, null, l, o, SORT),
    'post',
    '/hardware_asset/4/getSoftwareAsset/search/byqual',
  ],
  ['getVmDetailsApi', (l, o) => A.getVmDetailsApi(4, l, o, 'asset'), 'get', '/asset/4/vmdetails'],
  [
    'searchSoftwareAssetsWithoutOSApi',
    (l, o) => A.searchSoftwareAssetsWithoutOSApi(null, l, o),
    'post',
    '/asset_software/withoutOS/search/byqual',
  ],
  [
    'searchSoftwareAssetsSoftwareLicenseApi',
    (l, o) => A.searchSoftwareAssetsSoftwareLicenseApi(null, l, o),
    'post',
    '/asset_software/softwarelicense/search/byqual',
  ],
  [
    'searchAssetComponentsApi',
    (l, o) => A.searchAssetComponentsApi('asset', undefined, 4, 'cpu', l, o),
    'post',
    '/asset/4/discoveryComponent/cpu',
  ],
  [
    'getSummaryVariancesApi',
    (l, o) => A.getSummaryVariancesApi(4, null, l, o),
    'post',
    '/assetvariance/4',
  ],
  [
    'getBaselineHistoryApi',
    (l, o) => A.getBaselineHistoryApi(null, l, o),
    'post',
    '/assetbaseline/search/byqual',
  ],
  [
    'getVarianceHistoryApi',
    (l, o) => A.getVarianceHistoryApi(4, {}, l, o),
    'post',
    '/assetvariance/4',
  ],
  [
    'searchFinancialCostApi',
    (l, o) => A.searchFinancialCostApi('asset_hardware', 4, l, o),
    'post',
    '/asset/asset_hardware/4/assetcost/search/byqual',
  ],
  [
    'getAssetMovementAndRepairHistoryApi',
    (l, o) => A.getAssetMovementAndRepairHistoryApi({}, 'asset_hardware', 4, 'repair', l, o),
    'post',
    '/asset/movement/repair/asset_hardware/4',
  ],
  [
    'getRdpHistoryApi',
    (l, o) => A.getRdpHistoryApi(l, o),
    'post',
    '/rdp/sessiondetails/search/byqual',
  ],
  [
    'getUsedByOrLocationApi',
    (l, o) => A.getUsedByOrLocationApi({}, l, o),
    'post',
    '/assetFieldTransitionHistory/search/byqual',
  ],
  [
    'getHardwareAssetTypeApi',
    (l, o) => A.getHardwareAssetTypeApi('asset_hardware', null, l, o),
    'post',
    'asset/parentVmHost/search/byqual',
  ],
  [
    'searchAssetSystemActionApi',
    (l, o) => A.searchAssetSystemActionApi(4, l, o),
    'post',
    '/asset/asset_hardware/4/systemaction/search/byqual',
  ],
  [
    'getgetAssetUtilizationHistoryApi',
    (l, o) => A.getgetAssetUtilizationHistoryApi({}, 4, l, o),
    'post',
    'asset/4/assetusagedateails/search/byqual',
  ],
]

// Same idea, but these fall back with `pageSize || 1000`, so 0 also means "default".
const pageSized = [
  [
    'getScanHistoryApi',
    (p, o) => A.getScanHistoryApi('asset_hardware', {}, 4, p, o),
    'post',
    '/asset/4/assetscanaudit/search/byqual',
  ],
  [
    'getChangeLogApi',
    (p, o) => A.getChangeLogApi({}, 4, p, o),
    'post',
    '/4/changelog/search/byqual',
  ],
  [
    'getWolHistoryApi',
    (p, o) => A.getWolHistoryApi({}, 4, p, o),
    'post',
    '/asset/4/wolhistory/search/byqual',
  ],
  [
    'getGeolocationHistory',
    (p, o) => A.getGeolocationHistory(4, {}, p, o),
    'post',
    '/asset/geohistory/4/searchbyqual',
  ],
]

describe('asset-api pagination defaults', () => {
  it.each(limitPaged)(
    '%s: sends given limit/offset and the right url',
    async (_n, call, method, url) => {
      await call(25, 50)
      const { url: u, cfg } = lastCall(method)
      expect(u).toBe(url)
      expect(cfg.params).toMatchObject({ size: 25, offset: 50 })
    }
  )

  it.each(limitPaged)(
    '%s: defaults size to 1000 and offset to 0 when omitted',
    async (_n, call, method) => {
      await call(undefined, undefined)
      expect(lastCall(method).cfg.params).toMatchObject({ size: 1000, offset: 0 })
    }
  )

  it.each(limitPaged)(
    '%s: an explicit limit of 0 is honoured, not defaulted',
    async (_n, call, method) => {
      await call(0, 0)
      expect(lastCall(method).cfg.params.size).toBe(0)
    }
  )

  it.each(pageSized)(
    '%s: given page size and offset are forwarded',
    async (_n, call, method, url) => {
      await call(10, 30)
      const { url: u, cfg } = lastCall(method)
      expect(u).toBe(url)
      expect(cfg.params).toMatchObject({ size: 10, offset: 30 })
    }
  )

  it.each(pageSized)(
    '%s: falls back to 1000/0 for missing or zero values',
    async (_n, call, method) => {
      await call(0, undefined)
      expect(lastCall(method).cfg.params).toMatchObject({ size: 1000, offset: 0 })
    }
  )

  it('forwards sort column and extra params only when given', async () => {
    await A.searchNutanixAssetsApi('asset_hardware', null, 7, 10, 0, SORT, EXTRA)
    expect(lastCall('post').cfg.params).toMatchObject({ sort_by: SORT, x: 1 })
    await A.searchNutanixAssetsApi('asset_hardware', null, 7, 10, 0)
    expect(lastCall('post').cfg.params).not.toHaveProperty('sort_by')
    await A.getMyAssetListApi('asset', 'm', null, 10, 0, SORT, EXTRA)
    expect(lastCall('post').cfg.params).toMatchObject({ sort_by: SORT, x: 1 })
  })

  it.each([
    ['searchAssetsApi', (q) => A.searchAssetsApi('asset_hardware', q, 1, 0)],
    ['searchNutanixAssetsApi', (q) => A.searchNutanixAssetsApi('asset_hardware', q, 1, 1, 0)],
    ['searchComputerAssetsApi', (q) => A.searchComputerAssetsApi('asset_hardware', q, 1, 0)],
    ['getMyAssetListApi', (q) => A.getMyAssetListApi('asset', 'm', q, 1, 0)],
    ['searchAssetInstallationApi', (q) => A.searchAssetInstallationApi(1, q, 1, 0)],
    [
      'searchSoftwareAssetsSoftwareLicenseApi',
      (q) => A.searchSoftwareAssetsSoftwareLicenseApi(q, 1, 0),
    ],
    ['getHardwareAssetTypeApi', (q) => A.getHardwareAssetTypeApi('asset_hardware', q, 1, 0)],
  ])('%s sends qualDetails only when qualifications exist', async (_n, call) => {
    const quals = { condition: 'and' }
    await call(quals)
    expect(lastCall('post').body).toEqual({ qualDetails: quals })
    await call(null)
    expect(lastCall('post').body).toEqual({})
  })
})

describe('asset-api empty responses map to empty results', () => {
  it.each([
    ['searchAssetsApi', () => A.searchAssetsApi('asset', null, 1, 0), 'post'],
    ['searchNutanixAssetsApi', () => A.searchNutanixAssetsApi('asset', null, 1, 1, 0), 'post'],
    ['searchComputerAssetsApi', () => A.searchComputerAssetsApi('asset', null, 1, 0), 'post'],
    ['myAssetsUserByIdApi', () => A.myAssetsUserByIdApi('asset', 1), 'get'],
    ['generateAssociateBarcodeApi', () => A.generateAssociateBarcodeApi('asset', [1]), 'post'],
    ['searchAssetComponentsApi', () => A.searchAssetComponentsApi('asset', [], 1, 'cpu'), 'post'],
    ['getMyAssetListApi', () => A.getMyAssetListApi('asset', 'm', null, 1, 0), 'post'],
    ['getAssetCiByLogonEmailApi', () => A.getAssetCiByLogonEmailApi('asset', 'a@b.c'), 'get'],
    ['getScanHistoryApi', () => A.getScanHistoryApi('asset', {}, 1), 'post'],
    ['getChangeLogApi', () => A.getChangeLogApi({}, 1), 'post'],
    ['getWolHistoryApi', () => A.getWolHistoryApi({}, 1), 'post'],
    ['searchAssetInstallationApi', () => A.searchAssetInstallationApi(1, null, 1, 0), 'post'],
    [
      'fetchSoftwareUninstallTaskApi',
      () => A.fetchSoftwareUninstallTaskApi(1, undefined, 1, 0),
      'post',
    ],
    ['searchSoftwareComponentApi', () => A.searchSoftwareComponentApi(1, null, 1, 0), 'post'],
    ['getVmDetailsApi', () => A.getVmDetailsApi(1, 1, 0, 'asset'), 'get'],
    ['getSnmpPropertyValueApi', () => A.getSnmpPropertyValueApi(1, 'x'), 'get'],
    [
      'searchSoftwareAssetsWithoutOSApi',
      () => A.searchSoftwareAssetsWithoutOSApi(null, 1, 0),
      'post',
    ],
    [
      'searchSoftwareAssetsSoftwareLicenseApi',
      () => A.searchSoftwareAssetsSoftwareLicenseApi(null, 1, 0),
      'post',
    ],
    ['getSummaryBaselinesApi', () => A.getSummaryBaselinesApi(1, {}), 'post'],
    ['getSummaryVariancesApi', () => A.getSummaryVariancesApi(1, null, 1, 0), 'post'],
    ['VarianceApprovalApi', () => A.VarianceApprovalApi([1], 1, 'm', [2]), 'post'],
    ['getBaselineHistoryApi', () => A.getBaselineHistoryApi(null, 1, 0), 'post'],
    ['compareBaselienApi', () => A.compareBaselienApi(1, 2), 'get'],
    ['getVarianceHistoryApi', () => A.getVarianceHistoryApi(1, {}, 1, 0), 'post'],
    ['searchFinancialCostApi', () => A.searchFinancialCostApi('asset', 1, 1, 0), 'post'],
    [
      'getAssetMovementAndRepairHistoryApi',
      () => A.getAssetMovementAndRepairHistoryApi({}, 'asset', 1, 't'),
      'post',
    ],
    ['getRdpHistoryApi', () => A.getRdpHistoryApi(1, 0), 'post'],
    ['getUsedByOrLocationApi', () => A.getUsedByOrLocationApi({}, 1, 0), 'post'],
    ['getHardwareAssetTypeApi', () => A.getHardwareAssetTypeApi('asset', null, 1, 0), 'post'],
    ['getGeolocationHistory', () => A.getGeolocationHistory(1, {}), 'post'],
    ['searchAssetSystemActionApi', () => A.searchAssetSystemActionApi(1, 1, 0), 'post'],
    [
      'getgetAssetUtilizationHistoryApi',
      () => A.getgetAssetUtilizationHistoryApi({}, 1, 1, 0),
      'post',
    ],
  ])('%s -> items: []', async (_n, call) => {
    const res = await call()
    expect(res.items).toEqual([])
  })

  it('searchAssetsApi maps rows and reports totalCount when present', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 9 })
    const res = await A.searchAssetsApi('asset', null, 1, 0)
    expect(res).toEqual({ items: [{ id: 1, via: 'transformAssetForList' }], total: 9 })
  })

  it('VarianceRejectApi returns no items for an empty body', async () => {
    const res = await A.VarianceRejectApi([1], 2, {})
    expect(res.items).toEqual([])
    expect(lastCall('post').url).toBe('/varinace/reject')
    expect(lastCall('post').body).toMatchObject({ varianceIds: [1], assetId: 2 })
  })

  it.each([
    ['generateBarcodeApi', () => A.generateBarcodeApi({ a: 1 }, 'asset_hardware'), []],
    ['getAssetRelationshipsApi', () => A.getAssetRelationshipsApi('m', 1, 'asset'), []],
    ['getSuggestedRelationshipApi', () => A.getSuggestedRelationshipApi(1), []],
  ])('%s -> []', async (_n, call, expected) => {
    api.post.mockResolvedValue({})
    api.get.mockResolvedValue({})
    expect(await call()).toEqual(expected)
  })

  it('getRDPRecordingApi tolerates a null body', async () => {
    api.get.mockResolvedValue(null)
    expect(await A.getRDPRecordingApi('pc1')).toEqual([])
    expect(lastCall('get').url).toBe('/rdp/recording/pc1')
  })

  it('assetDepreciationTableApi returns [] when no schedule is present', async () => {
    expect(await A.assetDepreciationTableApi('asset_hardware', 3, { a: 1 })).toEqual([])
    expect(lastCall('post').url).toBe('/asset/asset_hardware/3/assetdepreciation/table')
    expect(lastCall('post').cfg.params).toEqual({ a: 1 })
  })

  it('getGeolocationCoordinatesApi paginates with pageSize/offset fallbacks and maps the array body', async () => {
    api.post.mockResolvedValue([{ lat: 1 }])
    const res = await A.getGeolocationCoordinatesApi({}, 10, 30)
    expect(lastCall('post').url).toBe('/asset/locateonmap')
    expect(lastCall('post').cfg.params).toEqual({ size: 10, offset: 30 })
    expect(res.items).toHaveLength(1)
    await A.getGeolocationCoordinatesApi({}, 0)
    expect(lastCall('post').cfg.params).toEqual({ size: 1000, offset: 0 })
  })

  it('getGeolocationCoordinatesApi sends id qualification only when ids are given', async () => {
    api.post.mockResolvedValue([])
    await A.getGeolocationCoordinatesApi({ ids: [1, 2] })
    expect(lastCall('post').body.qualDetails).toBeDefined()
    await A.getGeolocationCoordinatesApi({})
    expect(lastCall('post').body.qualDetails).toBeUndefined()
  })
})

describe('asset-api single-purpose branches', () => {
  it.each([
    ['asset', '/myasset/user/enc(5)'],
    ['cmdb', '/myci/user/enc(5)'],
  ])(
    'myAssetsUserByIdApi(%s) -> %s and flags rows with a placeholder relation id',
    async (mod, url) => {
      api.get.mockResolvedValue({ objectList: [{ id: 1 }] })
      const res = await A.myAssetsUserByIdApi(mod, 5)
      expect(lastCall('get').url).toBe(url)
      expect(res.items[0]).toMatchObject({ id: 1, relationId: 'fake_id' })
    }
  )

  it('myAssetsUserByIdApi defaults to the asset module', async () => {
    await A.myAssetsUserByIdApi(undefined, 5)
    expect(lastCall('get').url).toBe('/myasset/user/enc(5)')
  })

  it.each([
    ['bulkDeleteApi', () => A.bulkDeleteApi('asset_hardware', [1, 2]), 'delete'],
    ['bulkUnarchiveApi', () => A.bulkUnarchiveApi('asset_hardware', [1, 2]), 'post'],
  ])('%s turns failerIds into a failed list and defaults to empty', async (_n, call, method) => {
    api[method].mockResolvedValue({
      failerIds: { 3: { userMessage: 'nope' }, 4: { userMessage: 'bad' } },
    })
    expect((await call()).failed).toEqual([
      { id: 3, message: 'nope' },
      { id: 4, message: 'bad' },
    ])
    api[method].mockResolvedValue({})
    expect((await call()).failed).toEqual([])
  })

  it('generateBarcodeApi returns the object list as-is', async () => {
    api.post.mockResolvedValue({ objectList: [{ b: 1 }] })
    expect(await A.generateBarcodeApi({}, 'asset_hardware')).toEqual([{ b: 1 }])
  })

  it('searchAssetPropertiesApi wraps one body and handles an empty body', async () => {
    api.get.mockResolvedValue({ g: 1 })
    expect(await A.searchAssetPropertiesApi('asset_hardware', 5, 'cpu')).toEqual({
      items: [{ g: 1, via: 'transformAssetProperties' }],
      total: 1,
    })
    expect(lastCall('get').url).toBe('/asset/5/assetPropertyGroup/cpu')
    api.get.mockResolvedValue(null)
    expect(await A.searchAssetPropertiesApi('cmdb', 5, 'cpu')).toEqual({ items: [], total: 1 })
    expect(lastCall('get').url).toBe('/cmdb/ci/5/assetPropertyGroup/cpu')
  })

  it('searchAssetComponentsApi maps discoveryComponentRestList', async () => {
    api.post.mockResolvedValue({ discoveryComponentRestList: [{ id: 1 }], totalCount: 1 })
    const res = await A.searchAssetComponentsApi('asset', [], 4, 'cpu')
    expect(res).toEqual({ items: [{ id: 1, via: 'transformAssetComponent' }], total: 1 })
  })

  it('getAssetCiByLogonEmailApi encodes the address and marks rows with a fake relation id', async () => {
    api.get.mockResolvedValue({ objectList: [{ id: 1 }] })
    const res = await A.getAssetCiByLogonEmailApi('asset', 'a+b@c.d', { p: 1 })
    expect(lastCall('get').url).toBe('/cportal/asset/byemail/a%2Bb%40c.d')
    expect(lastCall('get').cfg.params).toEqual({ p: 1 })
    expect(res.items[0].relationId).toBe('fake_id')
  })

  it('fetchSoftwareUninstallTaskApi builds qualifications only when quals exist', async () => {
    await A.fetchSoftwareUninstallTaskApi(4, { quals: [] }, 1, 0)
    expect(lastCall('post').body.qualDetails).toBeUndefined()
    await A.fetchSoftwareUninstallTaskApi(
      4,
      { quals: [{ operand: 'x', operator: 'equal', value: 1, type: 'long', qualType: 'db' }] },
      1,
      0
    )
    expect(lastCall('post').body.qualDetails).toBeDefined()
  })

  it('getSummaryBaselineApi falls back to a zero total', async () => {
    api.get.mockResolvedValue({})
    const res = await A.getSummaryBaselineApi(5)
    expect(lastCall('get').url).toBe('/baseline/byasset/5')
    expect(res.total).toBe(0)
    expect(res.items).toHaveLength(1)
  })

  it('compareBaselienApi sends both ids and defaults the total', async () => {
    const res = await A.compareBaselienApi(1, 2)
    expect(lastCall('get').cfg.params).toEqual({ baseline1: 1, baseline2: 2 })
    expect(res.total).toBe(0)
  })

  it('getVarianceHistoryApi adds a date range qualification only when both ends are set', async () => {
    await A.getVarianceHistoryApi(4, { fromValue: 1 }, 1, 0)
    expect(lastCall('post').body.qualDetails).toBeUndefined()
    await A.getVarianceHistoryApi(4, { fromValue: 1, toValue: 2 }, 1, 0)
    expect(lastCall('post').body.qualDetails).toBeDefined()
  })

  it('getUsedByOrLocationApi builds qualifications for each filter key', async () => {
    await A.getUsedByOrLocationApi({}, 1, 0)
    expect(lastCall('post').body.qualDetails).toBeUndefined()
    await A.getUsedByOrLocationApi({ type: 't', ids: [1], moduleName: 'm' }, 1, 0)
    const quals = lastCall('post').body.qualDetails
    expect(JSON.stringify(quals)).toContain('fieldType')
    expect(JSON.stringify(quals)).toContain('refId')
    expect(JSON.stringify(quals)).toContain('refModel')
    await A.getUsedByOrLocationApi(
      { moduleNames: ['a'], approvalStatus: 'pending', type: 't' },
      1,
      0
    )
    expect(JSON.stringify(lastCall('post').body.qualDetails)).toContain('approvalStatus')
  })

  it('getRdpHistoryApi lets additional params override and sorts by startTime', async () => {
    await A.getRdpHistoryApi(5, 0, { sort_by: 'x', q: 1 })
    expect(lastCall('post').cfg.params).toMatchObject({ sort_by: 'x', q: 1 })
  })

  it('getSuggestedRelationshipApi maps rows and builds one qualification per filter', async () => {
    api.post.mockResolvedValue({
      objectList: [{ id: 1, destinationTypeId: 2, relationTypeId: 3, inverse: true, refId: 4 }],
    })
    const res = await A.getSuggestedRelationshipApi(9, {
      relationTypeId: 3,
      relationshipType: 'inverse',
    })
    expect(res).toEqual([
      { id: 1, destinationTypeId: 2, sourceTypeId: 9, relationTypeId: 3, inverse: true, refId: 4 },
    ])
    const sent = JSON.stringify(lastCall('post').body)
    expect(sent).toContain('relationTypeId')
    expect(sent).toContain('inverse')
    expect(lastCall('post').url).toBe('/suggested-relationship/get-all-relation/9')
  })

  it('getSuggestedRelationshipApi without a filter object still posts', async () => {
    await A.getSuggestedRelationshipApi(9, null)
    expect(lastCall('post').url).toBe('/suggested-relationship/get-all-relation/9')
  })
})

describe('asset-api history qualification helpers', () => {
  it('getGeolocationCoordinatesApi builds an id-in qualification', async () => {
    api.post.mockResolvedValue([])
    await A.getGeolocationCoordinatesApi({ ids: [7] })
    expect(JSON.stringify(lastCall('post').body.qualDetails)).toContain('7')
  })

  it.each([['getUsedByOrLocationApi', (f) => A.getUsedByOrLocationApi(f, 1, 0)]])(
    '%s omits qualifiers that are not set',
    async (_n, call) => {
      await call({ type: 't' })
      const s = JSON.stringify(lastCall('post').body.qualDetails)
      expect(s).toContain('fieldType')
      expect(s).not.toContain('refId')
      expect(s).not.toContain('refModel')
      expect(s).not.toContain('approvalStatus')
    }
  )
})

describe('asset-api relationships', () => {
  const rel = {
    relationshipId: 1,
    destinationId: 2,
    destinationModel: 'asset_hardware',
    destinationName: 'n',
    assetDisplayName: 'd',
    assetType: 3,
    assetIconName: 'My Icon',
    relationshipName: 'runs',
    towardsAsked: true,
    sourceId: 9,
    sourceModel: 'ci',
  }

  it('getAssetRelationshipsApi maps rows and derives icon names', async () => {
    api.get.mockResolvedValue({ assetLinkNodeRest: [rel, { ...rel, assetIconName: undefined }] })
    const res = await A.getAssetRelationshipsApi('asset_hardware', 5, 'asset', { treeview: false })
    expect(lastCall('get').url).toBe('/asset/assetrelationship/asset_hardware/5')
    expect(lastCall('get').cfg.params).toEqual({ treeview: false })
    expect(res[0]).toMatchObject({
      id: 1,
      resourceId: 2,
      relation: 'runs',
      assetIconName: 'myiconIcon',
    })
    expect(res[1].assetIconName).toBe('Icon')
  })

  it('getAssetRelationshipsAsTreeApi returns an empty tree and the source envelope', async () => {
    api.get.mockResolvedValue({ colourCode: 'red' })
    const res = await A.getAssetRelationshipsAsTreeApi('asset_hardware', 5, 'asset')
    expect(lastCall('get').cfg.params).toEqual({ treeview: true })
    expect(res.relationData).toEqual([])
    expect(res.sourceData).toEqual({ colourCode: 'red' })
  })

  describe('getAssetRelationshipsAsLevelApi', () => {
    it.each([
      ['single id', 5, [5]],
      ['id list', [5, 6], [5, 6]],
    ])('%s is posted as objectIds', async (_n, ids, expected) => {
      await A.getAssetRelationshipsAsLevelApi('asset_hardware', ids, 'asset', { p: 1 })
      expect(lastCall('post').url).toBe('/asset/bulk/assetrelationship/asset_hardware')
      expect(lastCall('post').body).toEqual({ objectIds: expected })
      expect(lastCall('post').cfg).toEqual({ params: { p: 1 } })
    })

    it('splits answered ids from ones the server skipped', async () => {
      api.post.mockResolvedValue({
        5: { colourCode: 'red', mainNodeId: 5, assetLinkNodeRest: [rel] },
        6: { colourCode: 'blue' },
      })
      const res = await A.getAssetRelationshipsAsLevelApi('m', [5, 6, 7], 'asset')
      expect(res.missing).toEqual([7])
      expect(res.relationsById[5]).toHaveLength(1)
      expect(res.relationsById[6]).toEqual([])
      expect(res.sourceDataById[5]).toEqual({ colourCode: 'red', mainNodeId: 5 })
    })

    it('treats a null body as every id missing instead of an empty leaf', async () => {
      api.post.mockResolvedValue(null)
      const res = await A.getAssetRelationshipsAsLevelApi('m', [1, 2], 'asset')
      expect(res).toEqual({ relationsById: {}, sourceDataById: {}, missing: [1, 2] })
    })
  })

  it.each([
    ['technician', 'user'],
    ['requester', 'user'],
    ['asset_hardware', 'asset_hardware'],
  ])('createAssetRelationshipBulkApi maps %s destination to %s', async (dest, expected) => {
    await A.createAssetRelationshipBulkApi(
      {
        sourceId: 1,
        destinationId: [2, 3],
        sourceModel: 'asset_hardware',
        destinationModel: dest,
        relationId: 8,
        relationshipType: 'inverse',
      },
      'asset'
    )
    const { url, body } = lastCall('post')
    expect(url).toBe('/asset/assetrelationship/bulk')
    expect(body).toEqual([
      {
        sourceId: 1,
        destinationId: 2,
        sourceModel: 'asset_hardware',
        destinationModel: expected,
        relationTypeId: 8,
        inverse: true,
      },
      {
        sourceId: 1,
        destinationId: 3,
        sourceModel: 'asset_hardware',
        destinationModel: expected,
        relationTypeId: 8,
        inverse: true,
      },
    ])
  })

  it.each([
    [Constants.CMDB, 'ci relationship'],
    ['asset', 'asset relationship'],
  ])('create/delete relationship message names %s as "%s"', async (moduleName, resource) => {
    await A.createAssetRelationshipBulkApi(
      {
        sourceId: 1,
        destinationId: [2],
        sourceModel: 'a',
        destinationModel: 'b',
        relationId: 1,
        relationshipType: 'direct',
      },
      moduleName
    )
    expect(lastCall('post').body[0].inverse).toBe(false)
    expect(lastCall('post').cfg.message).toContain(resource)
    await A.deleteAssetRelationshipApi(4, moduleName)
    expect(lastCall('delete').url).toBe(`/${moduleName}/assetrelationship/4`)
    expect(lastCall('delete').cfg.message).toContain(resource)
  })
})

describe('asset-api qr code and portal handling', () => {
  it.each([
    [{ id: 1 }, { id: 1, via: 'transformAssetForDetail' }],
    [null, null],
  ])('scanQrCodeApi(%j) -> item %j', async (body, item) => {
    api.post.mockResolvedValue(body)
    expect(await A.scanQrCodeApi('QR1')).toEqual({ item })
    expect(lastCall('post').url).toBe('/asset/scanqrcode')
    expect(lastCall('post').body).toEqual({ assetId: 'QR1' })
  })

  it.each([
    [false, '/asset/asset_hardware/associate/qrcode'],
    [true, '/cportal/asset/asset_hardware/associate/qrcode'],
  ])('generateQrCodeApi portal=%s -> %s', async (isPortal, url) => {
    portal.value = isPortal
    api.post.mockResolvedValue({ ok: 1 })
    expect(await A.generateQrCodeApi('asset_hardware', [1, 2], 9)).toEqual({ ok: 1 })
    expect(lastCall('post').url).toBe(url)
    expect(lastCall('post').body).toEqual({ objectIds: [1, 2] })
    expect(lastCall('post').cfg.params).toEqual({ templateId: 9 })
  })

  it.each([
    [{ response: { data: { userMessage: 'server said no' } } }, 'server said no'],
    [{ response: {} }, undefined],
    [{}, undefined],
  ])('generateQrCodeApi toasts the server message on failure (%j)', async (err, message) => {
    api.post.mockRejectedValue(err)
    expect(await A.generateQrCodeApi('asset_hardware', [1])).toBeUndefined()
    expect(errorToast).toHaveBeenCalledWith(message)
  })
})
