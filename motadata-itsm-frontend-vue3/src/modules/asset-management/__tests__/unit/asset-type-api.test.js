import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
  transformAvailableQualification: vi.fn((d) => d),
  transformBatchQualForServer: vi.fn((q, op) => ({ batch: q, op })),
}))

vi.mock('@/data/asset-type', () => ({
  transformAssetType: vi.fn((d) => ({ ...d, transformed: true })),
  transformAssetTypeForServer: vi.fn((d) => ({ ...d, server: true })),
}))

// asset-type-api.js uses 'import api from @/api' → use @api mock
import api from '@api'
import {
  searchAssetTypesApi,
  createAssetTypeApi,
  createAssetTypesApi,
  removeAssetTypeApi,
  updateAssetTypeApi,
  updateAssetTypesApi,
  getAssetTypeApi,
  getAssetTypeConfigInfoApi,
} from '../../api/asset-type-api'

describe('asset-type-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('searchAssetTypesApi', () => {
    it('posts to /:moduleName/:type/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1, objOrder: 1 }], totalCount: 1 })
      const result = await searchAssetTypesApi('asset', 'assettype', {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/assettype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('uses moduleName and type in URL', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchAssetTypesApi('computer', 'citype', {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/computer/citype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns items sorted by objOrder and transformed', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [
          { id: 2, objOrder: 2 },
          { id: 1, objOrder: 1 },
        ],
        totalCount: 2,
      })
      const result = await searchAssetTypesApi('asset', 'assettype', {}, 10, 0)
      expect(result.items[0].id).toBe(1)
      result.items.forEach((item) => expect(item.transformed).toBe(true))
    })

    it('builds qualDetails when name is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchAssetTypesApi('asset', 'assettype', { name: 'Server' }, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1]).toHaveProperty('qualDetails')
    })

    it('uses defaults for limit/offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchAssetTypesApi('asset', 'assettype', {})
      expect(api.post).toHaveBeenCalledWith(
        '/asset/assettype/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })
  })

  describe('createAssetTypeApi', () => {
    it('posts to /:moduleName/:type', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createAssetTypeApi('asset', 'assettype', { name: 'Server' })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/assettype',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createAssetTypeApi('asset', 'assettype', { name: 'Server' })
      expect(result.transformed).toBe(true)
    })
  })

  describe('createAssetTypesApi', () => {
    it('posts to /:moduleName/:type/bulk/create', async () => {
      api.post.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      await createAssetTypesApi('asset', 'assettype', [{ name: 'A' }, { name: 'B' }])
      expect(api.post).toHaveBeenCalledWith(
        '/asset/assettype/bulk/create',
        expect.any(Array),
        expect.any(Object)
      )
    })

    it('maps response through transformAssetType', async () => {
      api.post.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const result = await createAssetTypesApi('asset', 'assettype', [{ name: 'A' }])
      result.forEach((item) => expect(item.transformed).toBe(true))
    })
  })

  describe('removeAssetTypeApi', () => {
    it('deletes to /:moduleName/:type/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await removeAssetTypeApi('asset', 'assettype', { id: 5 })
      expect(api.delete).toHaveBeenCalledWith('/asset/assettype/5', expect.any(Object))
    })
  })

  describe('updateAssetTypeApi', () => {
    it('patches to /:moduleName/:type/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updateAssetTypeApi('asset', 'assettype', { id: 3, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/assettype/3',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await updateAssetTypeApi('asset', 'assettype', { id: 3 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateAssetTypesApi', () => {
    it('patches to /:moduleName/:type/bulk/update with mapped payload', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateAssetTypesApi('asset', 'assettype', [
        { id: 1, name: 'A' },
        { id: 2, name: 'B' },
      ])
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/assettype/bulk/update',
        expect.objectContaining({
          1: { name: 'A', objOrder: 1 },
          2: { name: 'B', objOrder: 2 },
        }),
        expect.any(Object)
      )
    })
  })

  describe('getAssetTypeApi', () => {
    it('gets /:moduleName/:type/:id', async () => {
      api.get.mockResolvedValueOnce({ id: 7 })
      await getAssetTypeApi('asset', 'assettype', 7)
      expect(api.get).toHaveBeenCalledWith('/asset/assettype/7')
    })

    it('returns transformed result', async () => {
      api.get.mockResolvedValueOnce({ id: 7 })
      const result = await getAssetTypeApi('asset', 'assettype', 7)
      expect(result.transformed).toBe(true)
    })
  })

  describe('getAssetTypeConfigInfoApi', () => {
    it('gets /:moduleName/:type/:id/configinfo', async () => {
      api.get.mockResolvedValueOnce({ config: {} })
      await getAssetTypeConfigInfoApi('asset', 'assettype', 8)
      expect(api.get).toHaveBeenCalledWith('/asset/assettype/8/configinfo')
    })

    it('returns raw response', async () => {
      api.get.mockResolvedValueOnce({ config: { maxFields: 10 } })
      const result = await getAssetTypeConfigInfoApi('asset', 'assettype', 8)
      expect(result).toEqual({ config: { maxFields: 10 } })
    })
  })
})
