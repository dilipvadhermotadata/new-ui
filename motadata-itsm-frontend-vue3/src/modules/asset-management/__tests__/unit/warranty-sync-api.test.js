import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
}))
vi.mock('@/data/warranty-sync', () => ({
  transformWarrantySync: vi.fn((d) => ({ ...d, transformed: true })),
  transformWarrantySyncForServer: vi.fn((d) => ({ ...d, server: true })),
  transformWarrantySyncHistory: vi.fn((d) => ({ ...d, history: true })),
  transformWarrantySyncFailedDevices: vi.fn((d) => ({ ...d, failed: true })),
}))
vi.mock('@/data/workflow', () => ({
  transformSupportData: vi.fn((d) => d),
}))
vi.mock('@ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

import Api from '@api'
import {
  getWarrantySyncSearchApi,
  getWarrantySyncApi,
  createWarrantySyncApi,
  updateWarrantySyncApi,
  toggleEnableApi,
  deleteWarrantySyncApi,
  getSupportDataApi,
  getWarrantySyncHistoryApi,
  getWarrantySyncFailedDevicesApi,
  testWarrantySyncConnectionApi,
} from '../../api/warranty-sync-api'

describe('warranty-sync API', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('getWarrantySyncSearchApi posts to /warrantysync/search/byqual', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getWarrantySyncSearchApi({}, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      '/warrantysync/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
    expect(result).toHaveProperty('items')
    expect(result).toHaveProperty('total', 1)
  })

  it('getWarrantySyncApi calls GET warrantysync/:id', async () => {
    Api.get.mockResolvedValueOnce({ id: 3 })
    await getWarrantySyncApi(3)
    expect(Api.get).toHaveBeenCalledWith('warrantysync/3')
  })

  it('createWarrantySyncApi posts to /warrantysync', async () => {
    Api.post.mockResolvedValueOnce({ id: 1 })
    await createWarrantySyncApi({ name: 'Dell Warranty' })
    expect(Api.post).toHaveBeenCalledWith('/warrantysync', expect.any(Object), expect.any(Object))
  })

  it('updateWarrantySyncApi patches /warrantysync/:id', async () => {
    Api.patch.mockResolvedValueOnce({ id: 4 })
    await updateWarrantySyncApi({ id: 4, name: 'Updated' })
    expect(Api.patch).toHaveBeenCalledWith('/warrantysync/4', expect.any(Object), expect.any(Object))
  })

  it('toggleEnableApi patches /warrantysync/:id', async () => {
    Api.patch.mockResolvedValueOnce({ id: 5 })
    await toggleEnableApi(5, { disabled: true })
    expect(Api.patch).toHaveBeenCalledWith('/warrantysync/5', { disabled: true }, expect.any(Object))
  })

  it('deleteWarrantySyncApi deletes /warrantysync/:id', async () => {
    Api.delete.mockResolvedValueOnce({})
    await deleteWarrantySyncApi({ id: 6 })
    expect(Api.delete).toHaveBeenCalledWith('/warrantysync/6', expect.any(Object))
  })

  it('getSupportDataApi calls GET supportedData', async () => {
    Api.get.mockResolvedValueOnce({})
    await getSupportDataApi('asset')
    expect(Api.get).toHaveBeenCalledWith('asset/warrantysync/supportedData')
  })

  it('getWarrantySyncHistoryApi posts to /warrantysync/history/search/byqual', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const result = await getWarrantySyncHistoryApi(7, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      '/warrantysync/history/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
    expect(result).toHaveProperty('items')
  })

  it('getWarrantySyncFailedDevicesApi posts to /warrantysync/faileddetails/search/byqual', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const result = await getWarrantySyncFailedDevicesApi(8, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      '/warrantysync/faileddetails/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
    expect(result).toHaveProperty('items')
  })

  it('testWarrantySyncConnectionApi posts to /warrantysync/testConnection', async () => {
    Api.post.mockResolvedValueOnce({ connected: true })
    await testWarrantySyncConnectionApi({ apiVendor: 'dell', clientId: 'id', clientSecret: 'secret' })
    expect(Api.post).toHaveBeenCalledWith(
      '/warrantysync/testConnection',
      { apiVendor: 'dell', clientId: 'id', clientSecret: 'secret' }
    )
  })
})
