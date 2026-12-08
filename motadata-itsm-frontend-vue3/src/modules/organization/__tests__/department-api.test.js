import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((f, op, val) => ({ f, op, val })),
  buildFlatQualificationStructure: vi.fn((q) => ({ quals: q })),
}))

vi.mock('@data/department', () => ({
  transformDepartment: vi.fn((d) => ({ ...d, _t: 'dept' })),
  transformDepartmentForServer: vi.fn((d) => ({ ...d, _s: true })),
}))

vi.mock('@utils/auth', () => ({ isLoggedIn: vi.fn(() => true) }))

import api from '@api'
import {
  getAllDepartmentsApi,
  getDepartmentApi,
  createDepartmentApi,
  removeDepartmentApi,
  updateDepartmentApi,
  updateDepartmentsApi,
} from '../department-api'

describe('department-api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getAllDepartmentsApi', () => {
    it('posts to /department/search/byqual when logged in', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAllDepartmentsApi({}, undefined, 0)
      expect(api.post).toHaveBeenCalledWith('/department/search/byqual', expect.any(Object), expect.any(Object))
      expect(result.items).toHaveLength(1)
    })

    it('posts to /public/department/search/byqual when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAllDepartmentsApi({})
      expect(api.post).toHaveBeenCalledWith('/public/department/search/byqual', expect.any(Object), expect.any(Object))
    })

    it('passes name filter as qualifications', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAllDepartmentsApi({ name: 'IT' })
      expect(api.post).toHaveBeenCalled()
    })

    it('uses default size 1000', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAllDepartmentsApi({})
      expect(api.post).toHaveBeenCalledWith(expect.any(String), expect.any(Object), expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) }))
    })
  })

  describe('getDepartmentApi', () => {
    it('gets /department/{id} and transforms', async () => {
      api.get.mockResolvedValueOnce({ id: 5, name: 'HR' })
      const result = await getDepartmentApi(5)
      expect(api.get).toHaveBeenCalledWith('/department/5')
      expect(result).toHaveProperty('_t', 'dept')
    })
  })

  describe('createDepartmentApi', () => {
    it('posts to department and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 10 })
      const result = await createDepartmentApi({ name: 'Finance' })
      expect(api.post).toHaveBeenCalledWith('department', expect.any(Object), expect.any(Object))
      expect(result).toHaveProperty('_t', 'dept')
    })
  })

  describe('removeDepartmentApi', () => {
    it('deletes department/{id}', async () => {
      api.delete.mockResolvedValueOnce({})
      await removeDepartmentApi({ id: 3 })
      expect(api.delete).toHaveBeenCalledWith('department/3', expect.any(Object))
    })
  })

  describe('updateDepartmentApi', () => {
    it('patches department/{id} and transforms', async () => {
      api.patch.mockResolvedValueOnce({ id: 4, name: 'Updated' })
      const result = await updateDepartmentApi({ id: 4, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith('department/4', expect.any(Object), expect.any(Object))
      expect(result).toHaveProperty('_t', 'dept')
    })
  })

  describe('updateDepartmentsApi', () => {
    it('bulk patches with objOrder for each item', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateDepartmentsApi([{ id: 1, name: 'A' }, { id: 2, name: 'B' }])
      expect(api.patch).toHaveBeenCalledWith('department/bulk/update', { 1: { name: 'A', objOrder: 1 }, 2: { name: 'B', objOrder: 2 } }, expect.any(Object))
    })
  })
})
