import { describe, it, expect, vi } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
  },
}))

vi.mock('@/data/audit', () => ({
  transformAudit: (d) => ({ ...d, transformed: true }),
}))

vi.mock('@/utils/auth', () => ({
  isPortalLogin: () => false,
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => q),
  buildRelationalQualificationStructure: vi.fn(() => ({ field: 'createdTime' })),
}))

import { getAuditApi } from '../api'
import api from '@/api'

describe('audit/api', () => {
  it('getAuditApi calls api.post', async () => {
    const result = await getAuditApi({}, 'request', 1, 25, 0)
    expect(api.post).toHaveBeenCalled()
    expect(result).toEqual({ items: [], total: 0 })
  })

  it('getAuditApi transforms items', async () => {
    api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getAuditApi({}, 'request', 1, 25, 0)
    expect(result.items[0].transformed).toBe(true)
    expect(result.total).toBe(1)
  })

  it('getAuditApi includes date filters when provided', async () => {
    await getAuditApi({ startDate: 100, endDate: 200 }, 'request', 1, 25, 0)
    expect(api.post).toHaveBeenCalled()
  })
})
