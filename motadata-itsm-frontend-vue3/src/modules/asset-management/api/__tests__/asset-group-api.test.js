import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/asset-group', () => ({
  transformAssetGroup: vi.fn((d, moduleName) => ({
    ...d,
    _transformed: true,
    _module: moduleName,
  })),
  transformAssetGroupForServer: vi.fn((d, moduleName) => ({
    ...d,
    _server: true,
    _module: moduleName,
  })),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({ field, op, val })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'flat', quals })),
  buildNameFilterQuery: vi.fn((name, op) => ({ nameFilter: name, op })),
}))

import api from '@api'
import {
  getAssetGroupsApi,
  createAssetGroupApi,
  updateAssetGroupApi,
  deleteAssetGroupApi,
} from '../asset-group-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('asset-group-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAssetGroupsApi', () => {
    it('calls api.post with correct URL using moduleName', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetGroupsApi('asset', {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/group/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('returns transformed items with moduleName injected', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getAssetGroupsApi('asset', {}, 10, 0)
      expect(result.total).toBe(2)
      expect(result.items[0]._transformed).toBe(true)
      expect(result.items[0]._module).toBe('asset')
    })

    it('uses different module names in URL', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetGroupsApi('cmdb', {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/cmdb/group/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('uses default size 1000 when limit is undefined', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetGroupsApi('asset', {}, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/group/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('builds qualifications when name filter is provided', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetGroupsApi('asset', { name: 'Group A' }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('leaves qualDetails undefined when no filters', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetGroupsApi('asset', {}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('passes additionalParams to request', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetGroupsApi('asset', {}, 10, 0, { sort_by: 'name' })
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.sort_by).toBe('name')
    })

    it('handles empty objectList gracefully', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getAssetGroupsApi('asset', {}, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('createAssetGroupApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await createAssetGroupApi('asset', { name: 'Group A' }, 'asset')
      expect(api.post).toHaveBeenCalledWith('/asset/group', expect.any(Object), expect.any(Object))
    })

    it('transforms the response with moduleName', async () => {
      api.post.mockResolvedValue({ id: 1 })
      const result = await createAssetGroupApi('asset', { name: 'Group A' }, 'asset')
      expect(result._transformed).toBe(true)
      expect(result._module).toBe('asset')
    })
  })

  describe('updateAssetGroupApi', () => {
    it('calls api.patch with correct URL including id', async () => {
      api.patch.mockResolvedValue({ id: 5 })
      await updateAssetGroupApi('asset', { id: 5, name: 'Group B' }, 'asset')
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/group/5',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms the response with moduleName', async () => {
      api.patch.mockResolvedValue({ id: 5 })
      const result = await updateAssetGroupApi('asset', { id: 5 }, 'asset')
      expect(result._transformed).toBe(true)
      expect(result._module).toBe('asset')
    })
  })

  describe('deleteAssetGroupApi', () => {
    it('calls api.delete with correct URL', async () => {
      api.delete.mockResolvedValue({})
      await deleteAssetGroupApi('asset', 7, 'asset')
      expect(api.delete).toHaveBeenCalledWith('/asset/group/7', expect.any(Object))
    })
  })
})
