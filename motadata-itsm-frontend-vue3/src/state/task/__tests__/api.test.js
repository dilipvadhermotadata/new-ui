import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@api', () => ({
  default: {
    post: vi.fn(),
  },
}))

vi.mock('@data/task', () => ({
  transformTaskType: vi.fn((t) => t),
}))

import api from '@api'
import { transformTaskType } from '@data/task'

describe('task/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.post.mockResolvedValue({ objectList: [] })
  })

  describe('getTaskTypes', () => {
    it('calls POST /tasktype/search/byqual endpoint', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      const { getTaskTypes } = await import('../api.js')
      await getTaskTypes()
      expect(api.post).toHaveBeenCalledWith('/tasktype/search/byqual', {}, expect.any(Object))
    })

    it('passes default offset=0 and size=1000 params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      const { getTaskTypes } = await import('../api.js')
      await getTaskTypes()
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 1000 }),
        })
      )
    })

    it('merges extra params with defaults', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      const { getTaskTypes } = await import('../api.js')
      await getTaskTypes({ filter: 'active' })
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 1000, filter: 'active' }),
        })
      )
    })

    it('passes notify: false option', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      const { getTaskTypes } = await import('../api.js')
      await getTaskTypes()
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({ notify: false })
      )
    })

    it('transforms each item with transformTaskType', async () => {
      const rawTypes = [
        { id: 1, name: 'Bug', objOrder: 1 },
        { id: 2, name: 'Feature', objOrder: 2 },
      ]
      api.post.mockResolvedValueOnce({ objectList: rawTypes })
      transformTaskType.mockImplementation((t) => ({ ...t, transformed: true }))
      const { getTaskTypes } = await import('../api.js')
      const result = await getTaskTypes()
      expect(transformTaskType).toHaveBeenCalledTimes(2)
      expect(result[0].transformed).toBe(true)
    })

    it('sorts by objOrder before transforming', async () => {
      const rawTypes = [
        { id: 2, name: 'Feature', objOrder: 2 },
        { id: 1, name: 'Bug', objOrder: 1 },
      ]
      api.post.mockResolvedValueOnce({ objectList: rawTypes })
      transformTaskType.mockImplementation((t) => t)
      const { getTaskTypes } = await import('../api.js')
      const result = await getTaskTypes()
      expect(result[0].objOrder).toBe(1)
      expect(result[1].objOrder).toBe(2)
    })

    it('returns empty array when objectList is empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      const { getTaskTypes } = await import('../api.js')
      const result = await getTaskTypes()
      expect(result).toEqual([])
    })

    it('handles missing objectList gracefully', async () => {
      api.post.mockResolvedValueOnce({})
      const { getTaskTypes } = await import('../api.js')
      const result = await getTaskTypes()
      expect(result).toEqual([])
    })
  })
})
