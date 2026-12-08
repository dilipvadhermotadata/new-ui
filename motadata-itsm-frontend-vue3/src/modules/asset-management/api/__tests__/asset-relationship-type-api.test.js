import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({ field, op, val })),
  transformBinaryQualForServer: vi.fn((q1, q2, op) => ({ type: 'binary', q1, q2, op })),
}))

import api from '@api'
import {
  getRelationshipTypesApi,
  createRelationshipTypeApi,
  deleteRelationshipTypeApi,
  updateRelationshipTypeApi,
} from '../asset-relationship-type-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('asset-relationship-type-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getRelationshipTypesApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRelationshipTypesApi(null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/assetrelationtype/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('returns items with correct shape', async () => {
      api.post.mockResolvedValue({
        objectList: [
          {
            id: 1,
            directName: 'uses',
            inverseName: 'used by',
            updatebleOob: true,
            deleteableOob: false,
          },
        ],
        totalCount: 1,
      })
      const result = await getRelationshipTypesApi(null, 10, 0)
      expect(result.total).toBe(1)
      expect(result.items[0].directName).toBe('uses')
      expect(result.items[0].inverseName).toBe('used by')
      expect(result.items[0].canEdit).toBe(true)
      expect(result.items[0].canDelete).toBe(false)
    })

    it('uses default size 1000 when limit is undefined', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRelationshipTypesApi(null, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/assetrelationtype/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('passes sortedColumn as sort_by param', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRelationshipTypesApi(null, 10, 0, 'directName')
      expect(api.post).toHaveBeenCalledWith(
        '/assetrelationtype/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ sort_by: 'directName' }) })
      )
    })

    it('builds qualifications when searchTerm is provided', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRelationshipTypesApi('connected', 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('leaves qualDetails undefined when no searchTerm', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRelationshipTypesApi(null, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('handles empty objectList gracefully', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getRelationshipTypesApi(null, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('createRelationshipTypeApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ id: 1, directName: 'uses', inverseName: 'used by' })
      await createRelationshipTypeApi({ directName: 'uses', inverseName: 'used by' })
      expect(api.post).toHaveBeenCalledWith(
        '/assetrelationtype',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends only allowed server fields', async () => {
      api.post.mockResolvedValue({ id: 1, directName: 'uses', inverseName: 'used by' })
      await createRelationshipTypeApi({
        id: 1,
        directName: 'uses',
        inverseName: 'used by',
        canEdit: true,
      })
      const [, body] = api.post.mock.calls[0]
      expect(body.canEdit).toBeUndefined()
      expect(body.directName).toBe('uses')
    })

    it('transforms the response - maps updatebleOob to canEdit', async () => {
      api.post.mockResolvedValue({
        id: 1,
        directName: 'uses',
        inverseName: 'used by',
        updatebleOob: true,
      })
      const result = await createRelationshipTypeApi({ directName: 'uses', inverseName: 'used by' })
      expect(result.canEdit).toBe(true)
    })
  })

  describe('deleteRelationshipTypeApi', () => {
    it('calls api.delete with correct URL', async () => {
      api.delete.mockResolvedValue({})
      await deleteRelationshipTypeApi(3)
      expect(api.delete).toHaveBeenCalledWith('/assetrelationtype/3', expect.any(Object))
    })
  })

  describe('updateRelationshipTypeApi', () => {
    it('calls api.patch with correct URL including id', async () => {
      api.patch.mockResolvedValue({ id: 7, directName: 'links', inverseName: 'linked by' })
      await updateRelationshipTypeApi({ id: 7, directName: 'links', inverseName: 'linked by' })
      expect(api.patch).toHaveBeenCalledWith(
        '/assetrelationtype/7',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms the response - maps updatebleOob to canEdit', async () => {
      api.patch.mockResolvedValue({
        id: 7,
        directName: 'links',
        inverseName: 'linked by',
        updatebleOob: false,
        deleteableOob: true,
      })
      const result = await updateRelationshipTypeApi({
        id: 7,
        directName: 'links',
        inverseName: 'linked by',
      })
      expect(result.canEdit).toBe(false)
      expect(result.canDelete).toBe(true)
    })
  })
})
