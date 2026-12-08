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

vi.mock('@/data/asset-group', () => ({
  transformAssetGroup: vi.fn((d, moduleName) => ({ ...d, transformed: true, moduleName })),
  transformAssetGroupForServer: vi.fn((d, moduleName) => ({ ...d, server: true, moduleName })),
}))

// asset-group-api.js uses 'import api from @/api' → use @api mock
import api from '@api'
import {
  getAssetGroupsApi,
  createAssetGroupApi,
  updateAssetGroupApi,
  deleteAssetGroupApi,
} from '../../api/asset-group-api'

describe('asset-group-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAssetGroupsApi', () => {
    it('posts to /:moduleName/group/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAssetGroupsApi('asset', {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/group/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('uses the given moduleName in URL', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetGroupsApi('computer', {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/computer/group/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns items mapped through transformAssetGroup', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAssetGroupsApi('asset', {}, 10, 0)
      result.items.forEach((item) => {
        expect(item.transformed).toBe(true)
        expect(item.moduleName).toBe('asset')
      })
    })

    it('passes additionParams to query params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetGroupsApi('asset', {}, 10, 0, { sort_by: 'name' })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/group/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'name' }),
        })
      )
    })

    it('builds qualifications when filter has name', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetGroupsApi('asset', { name: 'Group1' }, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1]).toHaveProperty('qualDetails')
    })

    it('does not build qualifications when filter is empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetGroupsApi('asset', {}, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1].qualDetails).toBeUndefined()
    })

    it('uses defaults for limit/offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetGroupsApi('asset', {})
      expect(api.post).toHaveBeenCalledWith(
        '/asset/group/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })
  })

  describe('createAssetGroupApi', () => {
    it('posts to /:moduleName/group', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createAssetGroupApi('asset', { name: 'Group A' }, 'asset')
      expect(api.post).toHaveBeenCalledWith('/asset/group', expect.any(Object), expect.any(Object))
    })

    it('returns transformed result with moduleName', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createAssetGroupApi('asset', { name: 'Group A' }, 'asset')
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateAssetGroupApi', () => {
    it('patches to /:moduleName/group/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 2 })
      await updateAssetGroupApi('asset', { id: 2, name: 'Updated' }, 'asset')
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/group/2',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 2 })
      const result = await updateAssetGroupApi('asset', { id: 2 }, 'asset')
      expect(result.transformed).toBe(true)
    })
  })

  describe('deleteAssetGroupApi', () => {
    it('deletes to /:moduleName/group/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteAssetGroupApi('asset', 7, 'asset')
      expect(api.delete).toHaveBeenCalledWith('/asset/group/7', expect.any(Object))
    })

    it('uses the correct moduleName in URL', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteAssetGroupApi('computer', 8, 'ci')
      expect(api.delete).toHaveBeenCalledWith('/computer/group/8', expect.any(Object))
    })
  })
})
