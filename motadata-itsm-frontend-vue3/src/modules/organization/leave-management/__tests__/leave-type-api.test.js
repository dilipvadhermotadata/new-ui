import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

vi.mock('@api', () => ({ default: { post: vi.fn(), delete: vi.fn(), patch: vi.fn() } }))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))
vi.mock('@data/leave-type', () => ({
  transformLeaveType: vi.fn((d) => ({ ...d, _t: 'leave' })),
  transformLeaveTypeForServer: vi.fn((d) => ({ ...d, _s: true })),
}))

import api from '@api'
import {
  getLeaveTypesApi,
  createLeaveTypeApi,
  removeLeaveTypeApi,
  updateLeaveTypeApi,
} from '../leave-type-api'

describe('leave-type-api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('getLeaveTypesApi posts to /leavetype/search/byqual with defaults', async () => {
    api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getLeaveTypesApi()
    expect(api.post).toHaveBeenCalledWith(
      '/leavetype/search/byqual',
      {},
      expect.objectContaining({ params: expect.objectContaining({ size: 1000, offset: 0 }) })
    )
    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)
  })

  it('getLeaveTypesApi passes custom pageSize and offset', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getLeaveTypesApi(50, 10)
    expect(api.post).toHaveBeenCalledWith(
      '/leavetype/search/byqual',
      {},
      expect.objectContaining({ params: expect.objectContaining({ size: 50, offset: 10 }) })
    )
  })

  it('createLeaveTypeApi posts to /leavetype and transforms', async () => {
    api.post.mockResolvedValueOnce({ id: 2 })
    const result = await createLeaveTypeApi({ name: 'Sick Leave' })
    expect(api.post).toHaveBeenCalledWith('/leavetype', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'leave')
  })

  it('removeLeaveTypeApi deletes /leavetype/{id}', async () => {
    api.delete.mockResolvedValueOnce({})
    await removeLeaveTypeApi({ id: 3 })
    expect(api.delete).toHaveBeenCalledWith('/leavetype/3', expect.any(Object))
  })

  it('updateLeaveTypeApi patches /leavetype/{id} and transforms', async () => {
    api.patch.mockResolvedValueOnce({ id: 4 })
    const result = await updateLeaveTypeApi({ id: 4, name: 'Annual Leave' })
    expect(api.patch).toHaveBeenCalledWith('/leavetype/4', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'leave')
  })
})

describe('getLeaveTypesApi on the support portal', () => {
  it('calls /cportal/leavetype/search/byqual', async () => {
    const { isPortalLogin } = await import('@utils/auth')
    isPortalLogin.mockReturnValueOnce(true)
    api.post.mockResolvedValueOnce({ objectList: [] })
    await getLeaveTypesApi()
    expect(api.post).toHaveBeenCalledWith(
      '/cportal/leavetype/search/byqual',
      expect.anything(),
      expect.anything()
    )
  })
})
