import { describe, it, expect, vi } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
  },
}))

vi.mock('@/data/ticket', () => ({
  transformTicketForList: (d) => ({ ...d, listed: true }),
}))

import { getSimilaritiesApi, getSimilarTicketOnCreateApi } from '../similarity-api'
import api from '@/api'

describe('similarity-api', () => {
  it('getSimilaritiesApi calls api.post', async () => {
    const result = await getSimilaritiesApi('request', 1, 'problem', null, 25, 0)
    expect(api.post).toHaveBeenCalled()
    expect(result).toEqual({ items: [], total: 0 })
  })

  it('getSimilaritiesApi passes qualifications when provided', async () => {
    await getSimilaritiesApi('request', 1, 'problem', { field: 'val' }, 25, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ qualDetails: { field: 'val' } }),
      expect.any(Object)
    )
  })

  it('getSimilarTicketOnCreateApi transforms items', async () => {
    api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getSimilarTicketOnCreateApi('request', {}, 25, 0)
    expect(result.items[0].listed).toBe(true)
    expect(result.total).toBe(1)
  })
})
