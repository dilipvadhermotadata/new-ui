import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({ default: { get: vi.fn(), patch: vi.fn() } }))
vi.mock('@/utils/get-module-translator', () => ({ getRootTranslator: () => (k) => k, getRootPluaralTranslator: () => (k) => k }))
vi.mock('@constants', () => ({ default: { CMDB: 'cmdb' } }))
vi.mock('@src/state/keyword/api.js', () => ({ TransformKeyword: vi.fn((d) => ({ ...d, group: 'g' })) }))
vi.mock('@/data/tenant-prefrences', () => ({
  transformTenantPrefrences: vi.fn((d) => ({ ...d, _t: 'pref' })),
  transformTenantPrefrencesForServer: vi.fn((d) => ({ ...d, _s: true })),
}))

import api from '@/api'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
  assetQRSupportDataApi,
  assetBarcodeSupportDataApi,
  getAssetKeywordsApi,
} from '../tenant-prefrences-api'

describe('tenant-prefrences-api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('getTenantPrefrencesApi gets /tenantpreference and transforms', async () => {
    api.get.mockResolvedValueOnce({ theme: 'light' })
    const result = await getTenantPrefrencesApi()
    expect(api.get).toHaveBeenCalledWith('/tenantpreference')
    expect(result).toHaveProperty('_t', 'pref')
  })

  it('updateTenantPrefrencesApi patches /tenantpreference and transforms', async () => {
    api.patch.mockResolvedValueOnce({ theme: 'dark' })
    const result = await updateTenantPrefrencesApi({ theme: 'dark' }, 'theme')
    expect(api.patch).toHaveBeenCalledWith('/tenantpreference', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'pref')
  })

  it('assetQRSupportDataApi maps fields from /asset/qrcode/supportedData', async () => {
    api.get.mockResolvedValueOnce([{ key: 'id', name: 'ID', required: true, customField: false }])
    const result = await assetQRSupportDataApi()
    expect(api.get).toHaveBeenCalledWith('/asset/qrcode/supportedData')
    expect(result[0]).toEqual({ key: 'id', name: 'ID', required: true, customField: false })
  })

  it('assetBarcodeSupportDataApi maps fields from /barcodeformatconfig/supportedData', async () => {
    api.get.mockResolvedValueOnce([{ key: 'barcode', name: 'Barcode', required: false, customField: false }])
    const result = await assetBarcodeSupportDataApi()
    expect(api.get).toHaveBeenCalledWith('/barcodeformatconfig/supportedData')
    expect(result[0]).toHaveProperty('key', 'barcode')
  })

  it('getAssetKeywordsApi calls asset/{model}/nameformation/supporteddata and groups by group', async () => {
    api.get.mockResolvedValueOnce([{ key: 'name', name: 'Name' }])
    const result = await getAssetKeywordsApi('asset')
    expect(api.get).toHaveBeenCalledWith('asset/asset/nameformation/supporteddata')
    expect(result).toHaveProperty('g')
  })

  it('getAssetKeywordsApi uses cmdb label for CMDB model', async () => {
    api.get.mockResolvedValueOnce([{ key: 'ci_name', name: 'CI Name' }])
    await getAssetKeywordsApi('cmdb')
    expect(api.get).toHaveBeenCalledWith('asset/cmdb/nameformation/supporteddata')
  })
})
