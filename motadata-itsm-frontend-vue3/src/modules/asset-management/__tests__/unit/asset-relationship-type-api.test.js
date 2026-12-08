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
  transformBinaryQualForServer: vi.fn((a, b, op) => ({ binary: true, a, b, op })),
}))

// asset-relationship-type-api.js uses 'import api from @/api' → use @api mock
import api from '@api'
import {
  getRelationshipTypesApi,
  createRelationshipTypeApi,
  deleteRelationshipTypeApi,
  updateRelationshipTypeApi,
} from '../../api/asset-relationship-type-api'

describe('asset-relationship-type-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getRelationshipTypesApi', () => {
    it('posts to /assetrelationtype/search/byqual', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, directName: 'Parent of' }],
        totalCount: 1,
      })
      const result = await getRelationshipTypesApi(null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/assetrelationtype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('builds qualDetails when searchTerm is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRelationshipTypesApi('Parent', 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1]).toHaveProperty('qualDetails')
      expect(callArgs[1].qualDetails.binary).toBe(true)
    })

    it('does not include qualDetails when searchTerm is not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRelationshipTypesApi(null, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1].qualDetails).toBeUndefined()
    })

    it('maps items with correct shape (id, directName, inverseName, canEdit, canDelete)', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [
          {
            id: 1,
            directName: 'Parent of',
            inverseName: 'Child of',
            description: 'Hierarchy',
            updatebleOob: true,
            deleteableOob: false,
          },
        ],
        totalCount: 1,
      })
      const result = await getRelationshipTypesApi(null, 10, 0)
      expect(result.items[0]).toEqual({
        id: 1,
        directName: 'Parent of',
        inverseName: 'Child of',
        description: 'Hierarchy',
        canEdit: true,
        canDelete: false,
      })
    })

    it('includes sort_by param when sortedColumn provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRelationshipTypesApi(null, 10, 0, 'directName:asc')
      expect(api.post).toHaveBeenCalledWith(
        '/assetrelationtype/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'directName:asc' }),
        })
      )
    })

    it('uses defaults when limit/offset not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRelationshipTypesApi(null)
      expect(api.post).toHaveBeenCalledWith(
        '/assetrelationtype/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })
  })

  describe('createRelationshipTypeApi', () => {
    it('posts to /assetrelationtype', async () => {
      api.post.mockResolvedValueOnce({ id: 1, directName: 'Uses', inverseName: 'Used by' })
      await createRelationshipTypeApi({
        directName: 'Uses',
        inverseName: 'Used by',
        description: '',
      })
      expect(api.post).toHaveBeenCalledWith(
        '/assetrelationtype',
        expect.objectContaining({ directName: 'Uses', inverseName: 'Used by' }),
        expect.any(Object)
      )
    })

    it('returns transformed item with correct shape', async () => {
      api.post.mockResolvedValueOnce({
        id: 1,
        directName: 'Uses',
        inverseName: 'Used by',
        description: 'desc',
        updatebleOob: true,
        deleteableOob: true,
      })
      const result = await createRelationshipTypeApi({ directName: 'Uses', inverseName: 'Used by' })
      expect(result).toHaveProperty('canEdit', true)
      expect(result).toHaveProperty('canDelete', true)
    })
  })

  describe('deleteRelationshipTypeApi', () => {
    it('deletes to /assetrelationtype/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteRelationshipTypeApi(5)
      expect(api.delete).toHaveBeenCalledWith('/assetrelationtype/5', expect.any(Object))
    })
  })

  describe('updateRelationshipTypeApi', () => {
    it('patches to /assetrelationtype/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 2, directName: 'Owns', inverseName: 'Owned by' })
      await updateRelationshipTypeApi({
        id: 2,
        directName: 'Owns',
        inverseName: 'Owned by',
        description: '',
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/assetrelationtype/2',
        expect.objectContaining({ directName: 'Owns', inverseName: 'Owned by' }),
        expect.any(Object)
      )
    })

    it('returns transformed item with correct shape', async () => {
      api.patch.mockResolvedValueOnce({
        id: 2,
        directName: 'Owns',
        inverseName: 'Owned by',
        description: '',
        updatebleOob: false,
        deleteableOob: true,
      })
      const result = await updateRelationshipTypeApi({ id: 2 })
      expect(result).toHaveProperty('canEdit', false)
      expect(result).toHaveProperty('canDelete', true)
    })
  })
})
