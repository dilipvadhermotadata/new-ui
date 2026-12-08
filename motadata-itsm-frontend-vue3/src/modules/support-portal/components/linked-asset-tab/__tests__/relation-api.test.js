import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET: 'asset',
  },
}))

vi.mock('@data/ticket', () => ({
  transformLinkAssetIdsForServer: vi.fn((data) => data),
  transformLinkCiIdsForServer: vi.fn((data) => data),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key, params) => `${key}${params ? JSON.stringify(params) : ''}`,
  getRootPluaralTranslator: () => (key, count) => `${key}${count || ''}`,
}))

import api from '@api'
import { transformLinkAssetIdsForServer, transformLinkCiIdsForServer } from '@data/ticket'
import {
  bulkAddRelationApi,
  getRelationsApi,
  deleteRelationApi,
} from '../relation-api'

describe('relation-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('bulkAddRelationApi', () => {
    it('posts to correct endpoint', async () => {
      api.post.mockResolvedValue({})
      await bulkAddRelationApi('request', 42, [1, 2], 'asset')
      expect(api.post).toHaveBeenCalledWith(
        'cportal/request/42/relation/bulk/create',
        expect.objectContaining({ type: 'related' }),
        expect.any(Object)
      )
    })

    it('uses linkAssetIds for non-CMDB modules', async () => {
      api.post.mockResolvedValue({})
      await bulkAddRelationApi('request', 42, [1, 2], 'asset')
      expect(transformLinkAssetIdsForServer).toHaveBeenCalledWith({
        linkAssetIds: [1, 2],
      })
      expect(transformLinkCiIdsForServer).not.toHaveBeenCalled()
    })

    it('uses linkCiIds for CMDB module', async () => {
      api.post.mockResolvedValue({})
      await bulkAddRelationApi('request', 42, [1, 2], 'cmdb')
      expect(transformLinkCiIdsForServer).toHaveBeenCalledWith({
        linkCiIds: [1, 2],
      })
      expect(transformLinkAssetIdsForServer).not.toHaveBeenCalled()
    })
  })

  describe('getRelationsApi', () => {
    it('calls correct endpoint', async () => {
      api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRelationsApi('request', 42, 'asset', 'related', 10, 0)
      expect(api.get).toHaveBeenCalledWith(
        'cportal/request/42/relation/get/asset',
        expect.objectContaining({
          params: expect.objectContaining({
            type: 'related',
            offset: 0,
            size: 10,
          }),
        })
      )
    })

    it('uses default size and offset', async () => {
      api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRelationsApi('request', 42, 'asset', undefined, undefined, undefined)
      expect(api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          params: expect.objectContaining({
            offset: 0,
            size: 1000,
          }),
        })
      )
    })

    it('includes additionalUrlParams', async () => {
      api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRelationsApi('request', 42, 'asset', 'related', 10, 0, {
        serviceCatalogId: 5,
      })
      expect(api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          params: expect.objectContaining({ serviceCatalogId: 5 }),
        })
      )
    })

    it('transforms response items correctly', async () => {
      const rawRelations = [
        {
          id: 100,
          type: 'related',
          obj: { id: 1, name: 'Asset 1' },
        },
        {
          id: 101,
          type: 'child',
          obj: { id: 2, name: 'Asset 2' },
        },
      ]
      api.get.mockResolvedValue({ objectList: rawRelations, totalCount: 2 })
      const result = await getRelationsApi('request', 42, 'asset')
      expect(result.items).toHaveLength(2)
      expect(result.items[0]).toEqual({
        id: 1,
        name: 'Asset 1',
        relationId: 100,
        relationType: 'related',
      })
      expect(result.items[1]).toEqual({
        id: 2,
        name: 'Asset 2',
        relationId: 101,
        relationType: 'child',
      })
      expect(result.total).toBe(2)
    })

    it('handles null objectList', async () => {
      api.get.mockResolvedValue({ objectList: null, totalCount: 0 })
      const result = await getRelationsApi('request', 42, 'asset')
      expect(result.items).toEqual([])
    })
  })

  describe('deleteRelationApi', () => {
    it('calls delete with correct endpoint', async () => {
      api.delete.mockResolvedValue({})
      await deleteRelationApi(100)
      expect(api.delete).toHaveBeenCalledWith('cportal/relation/100', expect.any(Object))
    })
  })
})
