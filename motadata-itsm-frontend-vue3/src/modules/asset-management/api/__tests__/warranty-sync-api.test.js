import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/warranty-sync', () => ({
  transformWarrantySync: vi.fn((d) => ({ ...d, _transformed: true })),
  transformWarrantySyncForServer: vi.fn((d) => ({ ...d, _server: true })),
  transformWarrantySyncHistory: vi.fn((d) => ({ ...d, _history: true })),
  transformWarrantySyncFailedDevices: vi.fn((d) => ({ ...d, _failed: true })),
}))
vi.mock('@/data/workflow', () => ({
  transformSupportData: vi.fn((d) => ({ ...d, _support: true })),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({ field, op, val })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'flat', quals })),
}))
vi.mock('@ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

import api from '@api'
import { successToast, errorToast } from '@ui'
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
} from '../warranty-sync-api'

describe('warranty-sync-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getWarrantySyncSearchApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getWarrantySyncSearchApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/warrantysync/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('returns transformed items and total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await getWarrantySyncSearchApi({}, 10, 0)
      expect(result.total).toBe(3)
      expect(result.items[0]._transformed).toBe(true)
    })

    it('uses default size 1000 when limit is undefined', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getWarrantySyncSearchApi({}, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/warrantysync/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })
  })

  describe('getWarrantySyncApi', () => {
    it('calls api.get with correct URL', async () => {
      api.get.mockResolvedValue({ id: 5 })
      await getWarrantySyncApi(5)
      expect(api.get).toHaveBeenCalledWith('warrantysync/5')
    })

    it('transforms the response', async () => {
      api.get.mockResolvedValue({ id: 5 })
      const result = await getWarrantySyncApi(5)
      expect(result._transformed).toBe(true)
    })
  })

  describe('createWarrantySyncApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await createWarrantySyncApi({ name: 'Sync A' })
      expect(api.post).toHaveBeenCalledWith(
        '/warrantysync',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 1 })
      const result = await createWarrantySyncApi({ name: 'Sync A' })
      expect(result._transformed).toBe(true)
    })
  })

  describe('updateWarrantySyncApi', () => {
    it('calls api.patch with correct URL including id', async () => {
      api.patch.mockResolvedValue({ id: 2 })
      await updateWarrantySyncApi({ id: 2, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/warrantysync/2',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 2 })
      const result = await updateWarrantySyncApi({ id: 2 })
      expect(result._transformed).toBe(true)
    })
  })

  describe('toggleEnableApi', () => {
    it('calls api.patch with correct URL', async () => {
      api.patch.mockResolvedValue({ id: 3, disabled: false })
      await toggleEnableApi(3, { disabled: false })
      expect(api.patch).toHaveBeenCalledWith(
        '/warrantysync/3',
        { disabled: false },
        expect.any(Object)
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 3 })
      const result = await toggleEnableApi(3, {})
      expect(result._transformed).toBe(true)
    })
  })

  describe('deleteWarrantySyncApi', () => {
    it('calls api.delete with correct URL', async () => {
      api.delete.mockResolvedValue({})
      await deleteWarrantySyncApi({ id: 8 })
      expect(api.delete).toHaveBeenCalledWith('/warrantysync/8', expect.any(Object))
    })
  })

  describe('getSupportDataApi', () => {
    it('calls api.get with correct URL using selectedModule', async () => {
      api.get.mockResolvedValue({ modules: [] })
      await getSupportDataApi('asset')
      expect(api.get).toHaveBeenCalledWith('asset/warrantysync/supportedData')
    })

    it('transforms the response', async () => {
      api.get.mockResolvedValue({ modules: [] })
      const result = await getSupportDataApi('asset')
      expect(result._support).toBe(true)
    })
  })

  describe('getWarrantySyncHistoryApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getWarrantySyncHistoryApi(10, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/warrantysync/history/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ sort_by: 'syncDate' }) })
      )
    })

    it('returns history items transformed', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getWarrantySyncHistoryApi(10, 20, 0)
      expect(result.items[0]._history).toBe(true)
    })
  })

  describe('getWarrantySyncFailedDevicesApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getWarrantySyncFailedDevicesApi(10, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/warrantysync/faileddetails/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ sort_by: 'createdTime' }) })
      )
    })

    it('returns failed device items transformed', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getWarrantySyncFailedDevicesApi(10, 20, 0)
      expect(result.items[0]._failed).toBe(true)
    })
  })

  describe('testWarrantySyncConnectionApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ connected: true })
      await testWarrantySyncConnectionApi({ apiVendor: 'dell', clientId: 'c1', clientSecret: 's1' })
      expect(api.post).toHaveBeenCalledWith('/warrantysync/testConnection', {
        apiVendor: 'dell',
        clientId: 'c1',
        clientSecret: 's1',
      })
    })

    it('calls successToast when connected is true', async () => {
      api.post.mockResolvedValue({ connected: true })
      await testWarrantySyncConnectionApi({ apiVendor: 'dell', clientId: 'c1', clientSecret: 's1' })
      expect(successToast).toHaveBeenCalled()
    })

    it('calls errorToast when not connected', async () => {
      api.post.mockResolvedValue({ connected: false, errorMessage: 'Auth failed' })
      await testWarrantySyncConnectionApi({ apiVendor: 'dell', clientId: 'c1', clientSecret: 's1' })
      expect(errorToast).toHaveBeenCalledWith('Auth failed')
    })

    it('calls errorToast on exception and re-throws', async () => {
      const err = new Error('Network error')
      api.post.mockRejectedValue(err)
      await expect(
        testWarrantySyncConnectionApi({ apiVendor: 'dell', clientId: 'c1', clientSecret: 's1' })
      ).rejects.toThrow('Network error')
      expect(errorToast).toHaveBeenCalled()
    })
  })
})
