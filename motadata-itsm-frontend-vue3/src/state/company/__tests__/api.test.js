import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
import Api from '@api'

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => q),
  buildRelationalQualificationStructure: vi.fn((field, op, val, type, source) => ({
    field,
    op,
    val,
    type,
    source,
  })),
}))

vi.mock('@data/msp', () => ({
  transformCompaniesForList: vi.fn((c) => c),
}))

import { getCompaniesApi } from '../api.js'

describe('Company API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getCompaniesApi', () => {
    it('calls POST to /company/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCompaniesApi({})
      expect(Api.post).toHaveBeenCalledWith(
        '/company/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCompaniesApi({})
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('uses provided limit and offset', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCompaniesApi({}, 25, 50)
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 25, offset: 50 }),
        })
      )
    })

    it('returns items and total', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, displayName: 'Acme Corp' }],
        totalCount: 1,
      })
      const result = await getCompaniesApi({})
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('maps items through transformCompaniesForList', async () => {
      const { transformCompaniesForList } = await import('@data/msp')
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      await getCompaniesApi({})
      expect(transformCompaniesForList).toHaveBeenCalledTimes(2)
    })

    it('returns empty items array when objectList is missing', async () => {
      Api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getCompaniesApi({})
      expect(result.items).toEqual([])
    })

    it('builds not_in qualification when companyIds is in filters', async () => {
      const { buildRelationalQualificationStructure } = await import('@data/qualification')
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCompaniesApi({ companyIds: [1, 2, 3] })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'not_in',
        [1, 2, 3],
        'long',
        'db'
      )
    })

    it('builds in qualification when ids is in filters', async () => {
      const { buildRelationalQualificationStructure } = await import('@data/qualification')
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCompaniesApi({ ids: [4, 5] })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'in',
        [4, 5],
        'long',
        'db'
      )
    })

    it('handles no filters (empty object)', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await expect(getCompaniesApi({})).resolves.not.toThrow()
    })

    it('passes extra params to the API call', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCompaniesApi({}, undefined, undefined, { orderBy: 'name' })
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ orderBy: 'name' }) })
      )
    })
  })
})
