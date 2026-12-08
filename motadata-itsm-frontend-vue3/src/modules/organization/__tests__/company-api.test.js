import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

vi.mock('@/data/msp', () => ({
  transformCompaniesForList: vi.fn((d) => ({ ...d, _t: 'list' })),
  transformCompaniesForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((f, op, val) => ({ f, op, val })),
  buildFlatQualificationStructure: vi.fn((q) => ({ qualDetails: q })),
}))

import api from '@/api'
import {
  getCompaniesApi,
  createCompanyApi,
  updateCompanyApi,
  deleteCompanyApi,
  autoDetectCompanyApi,
} from '../company-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('company-api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getCompaniesApi', () => {
    it('posts to /company/search/byqual with defaults', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getCompaniesApi({}, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/company/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('passes companyIds exclusion filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCompaniesApi({ companyIds: [1, 2] })
      expect(api.post).toHaveBeenCalled()
    })

    it('passes ids inclusion filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCompaniesApi({ ids: [3, 4] })
      expect(api.post).toHaveBeenCalled()
    })

    it('uses provided limit and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCompaniesApi({}, 25, 50)
      expect(api.post).toHaveBeenCalledWith(
        '/company/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 25, offset: 50 }) })
      )
    })

    it('handles empty objectList gracefully', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getCompaniesApi({})
      expect(result.items).toEqual([])
    })
  })

  describe('createCompanyApi', () => {
    it('posts to /company and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 10, name: 'Acme' })
      const result = await createCompanyApi({ name: 'Acme' })
      expect(api.post).toHaveBeenCalledWith('/company', expect.any(Object), expect.any(Object))
      expect(result).toHaveProperty('_t', 'list')
    })
  })

  describe('updateCompanyApi', () => {
    it('patches /company/{id} and transforms response', async () => {
      api.patch.mockResolvedValueOnce({ id: 5, name: 'Updated' })
      const result = await updateCompanyApi({ id: 5, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith('/company/5', expect.any(Object), expect.any(Object))
      expect(result).toHaveProperty('_t', 'list')
    })
  })

  describe('deleteCompanyApi', () => {
    it('deletes /company/{id}', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteCompanyApi(7)
      expect(api.delete).toHaveBeenCalledWith('/company/7', expect.any(Object))
    })
  })

  describe('autoDetectCompanyApi', () => {
    it('gets /company/autodetect with encoded email and returns companyId', async () => {
      api.get.mockResolvedValueOnce({ id: 99 })
      const result = await autoDetectCompanyApi('user@example.com')
      expect(api.get).toHaveBeenCalledWith('/company/autodetect?email=user%40example.com')
      expect(result).toEqual({ companyId: 99 })
    })
  })
})
