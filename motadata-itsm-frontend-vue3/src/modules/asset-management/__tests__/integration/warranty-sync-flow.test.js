import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
}))
vi.mock('@/data/warranty-sync', () => ({
  transformWarrantySync: vi.fn((d) => ({ id: d.id, name: d.name, vendor: d.apiVendor })),
  transformWarrantySyncForServer: vi.fn((d) => ({ ...d })),
  transformWarrantySyncHistory: vi.fn((d) => ({ id: d.id, syncDate: d.syncDate })),
  transformWarrantySyncFailedDevices: vi.fn((d) => ({ id: d.id, serial: d.serial })),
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
  getWarrantySyncHistoryApi,
  getWarrantySyncFailedDevicesApi,
  getSupportDataApi,
} from '../../api/warranty-sync-api'

describe('Warranty Sync Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  describe('List flow', () => {
    it('fetches warranty sync configs', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'Dell Warranty', apiVendor: 'dell' }],
        totalCount: 1,
      })
      const result = await getWarrantySyncSearchApi({}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith('/warrantysync/search/byqual', expect.any(Object), expect.any(Object))
      expect(result.items).toHaveLength(1)
    })

    it('filters by vendor name', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWarrantySyncSearchApi({ name: 'Dell' }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/warrantysync/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })
  })

  describe('Create flow', () => {
    it('creates a new warranty sync config', async () => {
      Api.post.mockResolvedValueOnce({ id: 2, name: 'HP Warranty', apiVendor: 'hp' })
      const result = await createWarrantySyncApi({ name: 'HP Warranty', apiVendor: 'hp' })
      expect(Api.post).toHaveBeenCalledWith('/warrantysync', expect.any(Object), expect.any(Object))
      expect(result).toHaveProperty('id', 2)
    })
  })

  describe('Edit flow', () => {
    it('updates warranty sync config', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3, name: 'Updated Config', apiVendor: 'dell' })
      await updateWarrantySyncApi({ id: 3, name: 'Updated Config' })
      expect(Api.patch).toHaveBeenCalledWith('/warrantysync/3', expect.any(Object), expect.any(Object))
    })

    it('enables a disabled warranty sync', async () => {
      Api.patch.mockResolvedValueOnce({ id: 4, disabled: false })
      await toggleEnableApi(4, { disabled: false })
      expect(Api.patch).toHaveBeenCalledWith('/warrantysync/4', { disabled: false }, expect.any(Object))
    })
  })

  describe('Delete flow', () => {
    it('deletes a warranty sync config', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteWarrantySyncApi({ id: 6 })
      expect(Api.delete).toHaveBeenCalledWith('/warrantysync/6', expect.any(Object))
    })
  })

  describe('History flow', () => {
    it('fetches sync history for a config', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, syncDate: '2026-01-01' }],
        totalCount: 1,
      })
      const result = await getWarrantySyncHistoryApi(3, 10, 0)
      expect(Api.post).toHaveBeenCalledWith('/warrantysync/history/search/byqual', expect.any(Object), expect.any(Object))
      expect(result.items).toHaveLength(1)
    })

    it('fetches failed devices for a sync config', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 100, serial: 'SN123' }],
        totalCount: 1,
      })
      const result = await getWarrantySyncFailedDevicesApi(3, 10, 0)
      expect(Api.post).toHaveBeenCalledWith('/warrantysync/faileddetails/search/byqual', expect.any(Object), expect.any(Object))
      expect(result.items).toHaveLength(1)
    })
  })

  describe('Support data flow', () => {
    it('fetches supported vendors for warranty sync', async () => {
      Api.get.mockResolvedValueOnce({ vendors: ['dell', 'hp'] })
      await getSupportDataApi('asset')
      expect(Api.get).toHaveBeenCalledWith('asset/warrantysync/supportedData')
    })
  })
})
