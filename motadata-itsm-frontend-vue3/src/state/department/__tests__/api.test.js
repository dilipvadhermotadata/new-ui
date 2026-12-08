import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/department', () => ({
  transformDepartment: vi.fn((d) => d),
  transformDepartmentRecursive: vi.fn((d) => d),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => q),
  buildNameFilterQuery: vi.fn((name) => ({ field: 'name', value: name })),
}))

import { fetchDepartmentsApi, getDepartmentsApi } from '../api.js'

describe('Department API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchDepartmentsApi', () => {
    it('calls GET to /department when logged in', async () => {
      Api.get.mockResolvedValueOnce([])
      await fetchDepartmentsApi()
      expect(Api.get).toHaveBeenCalledWith('/department', expect.any(Object))
    })

    it('calls GET to /public/department when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.get.mockResolvedValueOnce([])
      await fetchDepartmentsApi()
      expect(Api.get).toHaveBeenCalledWith('/public/department', expect.any(Object))
    })

    it('calls with notify false', async () => {
      Api.get.mockResolvedValueOnce([])
      await fetchDepartmentsApi()
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ notify: false })
      )
    })

    it('does not include archived param by default', async () => {
      Api.get.mockResolvedValueOnce([])
      await fetchDepartmentsApi()
      const callArgs = Api.get.mock.calls[0][1]
      expect(callArgs.params).not.toHaveProperty('archived')
    })

    it('includes archived param when archived is true', async () => {
      Api.get.mockResolvedValueOnce([])
      await fetchDepartmentsApi(true)
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: expect.objectContaining({ archived: true }) })
      )
    })

    it('passes through transformDepartmentRecursive', async () => {
      const { transformDepartmentRecursive } = await import('@data/department')
      Api.get.mockResolvedValueOnce([{ node: { objOrder: 1 } }])
      await fetchDepartmentsApi()
      expect(transformDepartmentRecursive).toHaveBeenCalled()
    })
  })

  describe('getDepartmentsApi', () => {
    it('calls POST to /department/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDepartmentsApi({})
      expect(Api.post).toHaveBeenCalledWith(
        '/department/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('calls POST to /public/department/search/byqual when isPublic is true', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDepartmentsApi({ isPublic: true })
      expect(Api.post).toHaveBeenCalledWith(
        '/public/department/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDepartmentsApi({})
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('uses provided limit and offset', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDepartmentsApi({}, 20, 10)
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 20, offset: 10 }),
        })
      )
    })

    it('returns items and total', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'Engineering', objOrder: 1 }],
        totalCount: 1,
      })
      const result = await getDepartmentsApi({})
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('includes name in qualifications when name is provided', async () => {
      const { buildNameFilterQuery } = await import('@data/qualification')
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDepartmentsApi({ name: 'Engineering' })
      expect(buildNameFilterQuery).toHaveBeenCalledWith('Engineering')
    })

    it('handles missing objectList', async () => {
      Api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getDepartmentsApi({})
      expect(result.items).toEqual([])
    })
  })
})
