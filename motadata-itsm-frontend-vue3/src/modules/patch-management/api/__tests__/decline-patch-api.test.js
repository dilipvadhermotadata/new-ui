/**
 * @testType Unit
 * @covers src/modules/patch-management/api/decline-patch-api.js
 * @description Tests CRUD operations for declined patches, including fetching, creating,
 * updating, and deleting decline-patch records with qualification filters and data transformation.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(
    (field, op, val) => ({ field, op, val })
  ),
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
}))

vi.mock('@data/decline-patch', () => ({
  transformDeclinePatch: vi.fn((d) => ({ ...d, transformed: true })),
  transformDeclinePatchForServer: vi.fn((d) => ({ ...d, forServer: true })),
}))

import {
  getDeclinePatchApi,
  createDeclinePatchApi,
  updateDeclinePatchApi,
  deleteDeclinePatchApi,
} from '../decline-patch-api'

describe('decline-patch-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getDeclinePatchApi', () => {
    it('calls POST declinePatchConfig/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDeclinePatchApi({}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        'declinePatchConfig/search/byqual',
        expect.objectContaining({ qualDetails: undefined }),
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
    })

    it('builds qualifications when filter.name is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDeclinePatchApi({ name: 'test' }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        'declinePatchConfig/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('returns transformed items', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getDeclinePatchApi({}, 10, 0)
      expect(result.items[0]).toHaveProperty('transformed', true)
      expect(result.total).toBe(1)
    })
  })

  describe('createDeclinePatchApi', () => {
    it('calls POST /declinePatchConfig with transformed data', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createDeclinePatchApi({ name: 'test' })
      expect(Api.post).toHaveBeenCalledWith(
        '/declinePatchConfig',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('updateDeclinePatchApi', () => {
    it('calls PATCH /declinePatchConfig/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      await updateDeclinePatchApi({ id: 5, name: 'updated' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/declinePatchConfig/5',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('deleteDeclinePatchApi', () => {
    it('calls DELETE /declinePatchConfig/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteDeclinePatchApi(5)
      expect(Api.delete).toHaveBeenCalledWith(
        '/declinePatchConfig/5',
        expect.any(Object)
      )
    })
  })
})
