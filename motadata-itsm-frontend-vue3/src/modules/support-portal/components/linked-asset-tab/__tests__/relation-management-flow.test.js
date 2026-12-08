import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Integration test: Relation Management Flow
 *
 * Tests the complete relation management flow:
 * 1. Fetching relations for a request
 * 2. Adding relations via bulk API
 * 3. Removing relations
 * 4. Error handling for all operations
 */

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    CMDB: 'cmdb',
    ASSET: 'asset',
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key, params) => `${key}${params ? '_' + JSON.stringify(params) : ''}`,
  getRootPluaralTranslator: () => (key, count) => `${key}${count ? '_' + count : ''}`,
  getModuleTranslator: () => (key) => key,
}))

vi.mock('@data/ticket', () => ({
  transformLinkAssetIdsForServer: vi.fn(({ linkAssetIds }) =>
    linkAssetIds.map((id) => ({ id, type: 'asset' }))
  ),
  transformLinkCiIdsForServer: vi.fn(({ linkCiIds }) =>
    linkCiIds.map((id) => ({ id, type: 'ci' }))
  ),
}))

import api from '@api'
import {
  bulkAddRelationApi,
  getRelationsApi,
  deleteRelationApi,
} from '../relation-api'

describe('Integration: Relation Management Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Fetching relations', () => {
    it('calls correct API with module and id params', async () => {
      api.get.mockResolvedValue({
        objectList: [
          { id: 101, type: 'related', obj: { id: 1, name: 'Asset 1' } },
          { id: 102, type: 'related', obj: { id: 2, name: 'Asset 2' } },
        ],
        totalCount: 2,
      })

      const result = await getRelationsApi(
        'request',
        42,
        'asset',
        'relation',
        10,
        0
      )

      expect(api.get).toHaveBeenCalledWith(
        'cportal/request/42/relation/get/asset',
        {
          params: {
            type: 'relation',
            offset: 0,
            size: 10,
          },
        }
      )
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(2)
    })

    it('transforms relation objects with relationId and relationType', async () => {
      api.get.mockResolvedValue({
        objectList: [
          { id: 101, type: 'related', obj: { id: 1, name: 'Server A' } },
        ],
        totalCount: 1,
      })

      const result = await getRelationsApi('request', 42, 'asset', 'relation', 10, 0)

      expect(result.items[0]).toEqual({
        id: 1,
        name: 'Server A',
        relationId: 101,
        relationType: 'related',
      })
    })

    it('returns empty items when objectList is missing', async () => {
      api.get.mockResolvedValue({
        totalCount: 0,
      })

      const result = await getRelationsApi('request', 42, 'asset', 'relation', 10, 0)
      expect(result.items).toHaveLength(0)
    })

    it('passes additional URL params like serviceCatalogId', async () => {
      api.get.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getRelationsApi('request', 42, 'asset', 'relation', 10, 0, {
        serviceCatalogId: 99,
      })

      expect(api.get).toHaveBeenCalledWith(
        'cportal/request/42/relation/get/asset',
        {
          params: {
            type: 'relation',
            offset: 0,
            size: 10,
            serviceCatalogId: 99,
          },
        }
      )
    })

    it('uses default size of 1000 when limit is undefined', async () => {
      api.get.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getRelationsApi('request', 42, 'asset', 'relation', undefined, 0)

      expect(api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000 }),
        })
      )
    })
  })

  describe('Adding relations', () => {
    it('calls bulk add API for asset relations', async () => {
      api.post.mockResolvedValue({ success: true })

      await bulkAddRelationApi('request', 42, [1, 2, 3], 'asset')

      expect(api.post).toHaveBeenCalledWith(
        'cportal/request/42/relation/bulk/create',
        expect.objectContaining({
          linkAssetIds: expect.any(Array),
          type: 'related',
        }),
        expect.any(Object)
      )
    })

    it('calls bulk add API for CMDB relations', async () => {
      api.post.mockResolvedValue({ success: true })

      await bulkAddRelationApi('request', 42, [10, 20], 'cmdb')

      expect(api.post).toHaveBeenCalledWith(
        'cportal/request/42/relation/bulk/create',
        expect.objectContaining({
          linkCiIds: expect.any(Array),
          type: 'related',
        }),
        expect.any(Object)
      )
    })

    it('handles bulk add failure', async () => {
      api.post.mockRejectedValue(new Error('Bulk add failed'))

      await expect(
        bulkAddRelationApi('request', 42, [1], 'asset')
      ).rejects.toThrow('Bulk add failed')
    })
  })

  describe('Removing relations', () => {
    it('calls delete API with correct relation ID', async () => {
      api.delete.mockResolvedValue({ success: true })

      await deleteRelationApi(101)

      expect(api.delete).toHaveBeenCalledWith(
        'cportal/relation/101',
        expect.any(Object)
      )
    })

    it('handles delete failure', async () => {
      api.delete.mockRejectedValue(new Error('Delete failed'))

      await expect(deleteRelationApi(101)).rejects.toThrow('Delete failed')
    })
  })

  describe('Full flow: fetch -> add -> verify -> remove -> verify', () => {
    it('completes the entire relation management cycle', async () => {
      // Step 1: Fetch existing relations (empty)
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const initialRelations = await getRelationsApi(
        'request', 42, 'asset', 'relation', 10, 0
      )
      expect(initialRelations.items).toHaveLength(0)

      // Step 2: Add new relations
      api.post.mockResolvedValueOnce({ success: true })
      await bulkAddRelationApi('request', 42, [1, 2], 'asset')
      expect(api.post).toHaveBeenCalled()

      // Step 3: Verify relations appear after add
      api.get.mockResolvedValueOnce({
        objectList: [
          { id: 201, type: 'related', obj: { id: 1, name: 'Asset 1' } },
          { id: 202, type: 'related', obj: { id: 2, name: 'Asset 2' } },
        ],
        totalCount: 2,
      })
      const afterAdd = await getRelationsApi(
        'request', 42, 'asset', 'relation', 10, 0
      )
      expect(afterAdd.items).toHaveLength(2)

      // Step 4: Remove a relation
      api.delete.mockResolvedValueOnce({ success: true })
      await deleteRelationApi(201)
      expect(api.delete).toHaveBeenCalledWith(
        'cportal/relation/201',
        expect.any(Object)
      )

      // Step 5: Verify relation removed
      api.get.mockResolvedValueOnce({
        objectList: [
          { id: 202, type: 'related', obj: { id: 2, name: 'Asset 2' } },
        ],
        totalCount: 1,
      })
      const afterRemove = await getRelationsApi(
        'request', 42, 'asset', 'relation', 10, 0
      )
      expect(afterRemove.items).toHaveLength(1)
      expect(afterRemove.items[0].relationId).toBe(202)
    })
  })
})
