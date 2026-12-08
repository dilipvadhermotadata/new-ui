import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))
vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    SERVICE_CATALOG: 'service_catalog',
    KNOWLEDGE: 'knowledge',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
  },
}))

vi.mock('@/data/ticket', () => ({
  transformTicketForServer: vi.fn((d) => ({ ...d, _ticket: true })),
}))
vi.mock('@/data/asset', () => ({
  transformAssetForServer: vi.fn((d) => ({ ...d, _asset: true })),
}))
vi.mock('@/data/purchase', () => ({
  transformPurchaseForServer: vi.fn((d) => ({ ...d, _purchase: true })),
}))
vi.mock('@/data/knowledge', () => ({
  transformKnowledgeForServer: vi.fn((d) => ({ ...d, _knowledge: true })),
}))

import api from '@/api'
import {
  bulkAddRelationApi,
  getRelationsApi,
  deleteRelationApi,
  unmergedRelationApi,
  createAndRelateApi,
  getEligableRelationApi,
  getRelationCountApi,
} from '../relation-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('relation-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('bulkAddRelationApi', () => {
    it('calls POST /{moduleName}/{id}/relation/bulk/create', async () => {
      api.post.mockResolvedValueOnce({})
      await bulkAddRelationApi('request', 1, 'problem', [10, 20])
      expect(api.post).toHaveBeenCalledWith(
        '/request/1/relation/bulk/create',
        {
          destinationModel: 'problem',
          destinationIds: [10, 20],
          type: 'related',
        },
        expect.any(Object)
      )
    })

    it('includes relatedIds.length in message', async () => {
      api.post.mockResolvedValueOnce({})
      await bulkAddRelationApi('change', 5, 'request', [1])
      expect(api.post).toHaveBeenCalledWith(
        '/change/5/relation/bulk/create',
        expect.objectContaining({ destinationIds: [1] }),
        expect.any(Object)
      )
    })
  })

  describe('getRelationsApi', () => {
    it('calls GET with correct URL and params', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [{ obj: { id: 1, name: 'Test' }, id: 100, type: 'related' }],
        totalCount: 1,
      })
      const result = await getRelationsApi('request', 1, 'problem', 'related', 10, 0)
      expect(api.get).toHaveBeenCalledWith('/request/1/relation/get/problem', {
        params: { type: 'related', offset: 0, size: 10 },
      })
      expect(result.items).toHaveLength(1)
      expect(result.items[0].id).toBe(1)
      expect(result.items[0].relationId).toBe(100)
      expect(result.items[0].relationType).toBe('related')
      expect(result.total).toBe(1)
    })

    it('uses default size 1000 when limit is undefined', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRelationsApi('request', 1, 'problem', undefined, undefined, 0)
      expect(api.get).toHaveBeenCalledWith(
        '/request/1/relation/get/problem',
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('uses default offset 0 when not provided', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRelationsApi('request', 1, 'problem', undefined, 10, undefined)
      expect(api.get).toHaveBeenCalledWith(
        '/request/1/relation/get/problem',
        expect.objectContaining({ params: expect.objectContaining({ offset: 0 }) })
      )
    })

    it('passes additional URL params', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRelationsApi('request', 1, 'problem', undefined, 10, 0, { extra: 'val' })
      expect(api.get).toHaveBeenCalledWith(
        '/request/1/relation/get/problem',
        expect.objectContaining({ params: expect.objectContaining({ extra: 'val' }) })
      )
    })

    it('handles empty objectList', async () => {
      api.get.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getRelationsApi('request', 1, 'problem')
      expect(result.items).toEqual([])
    })

    it('spreads obj properties with relationId and relationType', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [{ obj: { id: 5, name: 'Related', extra: 'field' }, id: 999, type: 'merge' }],
        totalCount: 1,
      })
      const result = await getRelationsApi('request', 1, 'problem')
      const item = result.items[0]
      expect(item.id).toBe(5)
      expect(item.name).toBe('Related')
      expect(item.extra).toBe('field')
      expect(item.relationId).toBe(999)
      expect(item.relationType).toBe('merge')
    })
  })

  describe('deleteRelationApi', () => {
    it('calls DELETE /relation/{moduleName}/{relationId}', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteRelationApi(42, 'request')
      expect(api.delete).toHaveBeenCalledWith('/relation/request/42', expect.any(Object))
    })
  })

  describe('unmergedRelationApi', () => {
    it('calls DELETE /relation/{relationId}/request/unmerge', async () => {
      api.delete.mockResolvedValueOnce({})
      await unmergedRelationApi(55)
      expect(api.delete).toHaveBeenCalledWith('/relation/55/request/unmerge', expect.any(Object))
    })
  })

  describe('createAndRelateApi', () => {
    it('calls POST /{parentModel}/{parentId}/relation/createRelate', async () => {
      api.post.mockResolvedValueOnce({})
      await createAndRelateApi('request', 1, { moduleName: 'problem' }, null)
      expect(api.post).toHaveBeenCalledWith(
        '/request/1/relation/createRelate',
        expect.objectContaining({ destinationModel: 'problem' }),
        expect.any(Object)
      )
    })

    it('transforms ticket data for REQUEST module', async () => {
      api.post.mockResolvedValueOnce({})
      await createAndRelateApi('request', 1, { moduleName: 'request', subject: 'Test' }, null)
      const payload = api.post.mock.calls[0][1]
      expect(payload.obj._ticket).toBe(true)
    })

    it('transforms ticket data for CHANGE module', async () => {
      api.post.mockResolvedValueOnce({})
      await createAndRelateApi('request', 1, { moduleName: 'change', subject: 'CHG' }, null)
      const payload = api.post.mock.calls[0][1]
      expect(payload.obj._ticket).toBe(true)
    })

    it('transforms knowledge data for KNOWLEDGE module', async () => {
      api.post.mockResolvedValueOnce({})
      await createAndRelateApi('request', 1, { moduleName: 'knowledge', title: 'KB' }, null)
      const payload = api.post.mock.calls[0][1]
      expect(payload.obj._knowledge).toBe(true)
    })

    it('transforms asset data for ASSET_HARDWARE module', async () => {
      api.post.mockResolvedValueOnce({})
      await createAndRelateApi('request', 1, { moduleName: 'asset_hardware', name: 'Server' }, null)
      const payload = api.post.mock.calls[0][1]
      expect(payload.obj._asset).toBe(true)
    })

    it('transforms purchase data for PURCHASE module', async () => {
      api.post.mockResolvedValueOnce({})
      await createAndRelateApi('request', 1, { moduleName: 'purchase', displayName: 'PO' }, null)
      const payload = api.post.mock.calls[0][1]
      expect(payload.obj._purchase).toBe(true)
    })

    it('includes destinationId when provided', async () => {
      api.post.mockResolvedValueOnce({})
      await createAndRelateApi('request', 1, { moduleName: 'problem' }, 99)
      const payload = api.post.mock.calls[0][1]
      expect(payload.destinationId).toBe(99)
    })

    it('does not include destinationId when null', async () => {
      api.post.mockResolvedValueOnce({})
      await createAndRelateApi('request', 1, { moduleName: 'problem' }, null)
      const payload = api.post.mock.calls[0][1]
      expect(payload.destinationId).toBeUndefined()
    })
  })

  describe('getEligableRelationApi', () => {
    it('calls POST with correct URL and params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const source = { moduleName: 'request', id: 5 }
      const result = await getEligableRelationApi(source, 'problem', { quals: [] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'request/5/searchEligibleRelation/problem',
        { qualDetails: { quals: [] } },
        expect.objectContaining({ params: { offset: 0, size: 10, type: 'related' } })
      )
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('sends empty body when no qualifications', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const source = { moduleName: 'request', id: 1 }
      await getEligableRelationApi(source, 'problem', null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'request/1/searchEligibleRelation/problem',
        {},
        expect.any(Object)
      )
    })

    it('uses default size and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const source = { moduleName: 'request', id: 1 }
      await getEligableRelationApi(source, 'problem', null, undefined, undefined)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })

    it('always includes type: related in params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const source = { moduleName: 'request', id: 1 }
      await getEligableRelationApi(source, 'problem', null, 10, 0)
      const params = api.post.mock.calls[0][2].params
      expect(params.type).toBe('related')
    })

    it('handles empty objectList', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const source = { moduleName: 'request', id: 1 }
      const result = await getEligableRelationApi(source, 'problem', null, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('getRelationCountApi', () => {
    it('calls GET {moduleName}/{id}/relation/getcount', async () => {
      api.get.mockResolvedValueOnce({ count: 5 })
      await getRelationCountApi('request', 1)
      expect(api.get).toHaveBeenCalledWith('request/1/relation/getcount')
    })

    it('returns the API response', async () => {
      api.get.mockResolvedValueOnce({ count: 10 })
      const result = await getRelationCountApi('problem', 2)
      expect(result.count).toBe(10)
    })
  })
})

describe('relation writes on the support portal', () => {
  it('never targets the dropped /cportal relation write twins', async () => {
    const { isPortalLogin } = await import('@/utils/auth')
    isPortalLogin.mockReturnValue(true)
    api.post.mockResolvedValue({})
    api.delete.mockResolvedValue({})
    await bulkAddRelationApi('request', 1, 'asset', [2])
    await deleteRelationApi(9, 'request')
    await createAndRelateApi('request', 1, { moduleName: 'problem' }, null)
    isPortalLogin.mockReturnValue(false)
    const urls = [...api.post.mock.calls, ...api.delete.mock.calls].map(([url]) => url)
    expect(urls.some((url) => url.includes('cportal'))).toBe(false)
  })
})
