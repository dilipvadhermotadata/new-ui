import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue([]),
  },
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/category', () => ({
  transformCategoryRecursive: vi.fn((items) => items),
}))

import api from '@api'
import { isLoggedIn } from '@utils/auth'
import { transformCategoryRecursive } from '@data/category'

describe('category/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    api.get.mockResolvedValue([])
    transformCategoryRecursive.mockImplementation((items) => items)
  })

  describe('getCategoriesApi', () => {
    it('calls correct URL for logged-in user', async () => {
      const { getCategoriesApi } = await import('../api.js')
      await getCategoriesApi('request')
      expect(api.get).toHaveBeenCalledWith(
        '/request/category',
        expect.objectContaining({ loader: false, notify: false })
      )
    })

    it('calls /public prefix when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      const { getCategoriesApi } = await import('../api.js')
      await getCategoriesApi('request')
      expect(api.get).toHaveBeenCalledWith('/public/request/category', expect.anything())
    })

    it('passes archived param when archived=true', async () => {
      const { getCategoriesApi } = await import('../api.js')
      await getCategoriesApi('request', true)
      expect(api.get).toHaveBeenCalledWith(
        '/request/category',
        expect.objectContaining({
          params: expect.objectContaining({ archived: true }),
        })
      )
    })

    it('does not pass archived param when archived=false', async () => {
      const { getCategoriesApi } = await import('../api.js')
      await getCategoriesApi('request', false)
      const callArgs = api.get.mock.calls[0][1]
      expect(callArgs.params).not.toHaveProperty('archived')
    })

    it('merges extra params into the request', async () => {
      const { getCategoriesApi } = await import('../api.js')
      await getCategoriesApi('problem', false, { page: 2 })
      expect(api.get).toHaveBeenCalledWith(
        '/problem/category',
        expect.objectContaining({
          params: expect.objectContaining({ page: 2 }),
        })
      )
    })

    it('sorts items by objOrder and passes to transformCategoryRecursive', async () => {
      const rawData = [
        { node: { id: 2, name: 'Category B', objOrder: 2 } },
        { node: { id: 1, name: 'Category A', objOrder: 1 } },
        { node: { id: 3, name: 'Category C', objOrder: 3 } },
      ]
      api.get.mockResolvedValueOnce(rawData)
      transformCategoryRecursive.mockImplementation((items) =>
        items.map((i) => ({ ...i, transformed: true }))
      )

      const { getCategoriesApi } = await import('../api.js')
      const result = await getCategoriesApi('request')

      // transformCategoryRecursive should have been called with sorted data
      expect(transformCategoryRecursive).toHaveBeenCalledOnce()
      const passedItems = transformCategoryRecursive.mock.calls[0][0]
      expect(passedItems[0].node.objOrder).toBe(1)
      expect(passedItems[1].node.objOrder).toBe(2)
      expect(passedItems[2].node.objOrder).toBe(3)

      // Result comes from transformCategoryRecursive
      expect(result[0].transformed).toBe(true)
    })

    it('calls transformCategoryRecursive on the sorted list', async () => {
      const rawData = [{ node: { id: 1, name: 'Root Category', objOrder: 1 } }]
      api.get.mockResolvedValueOnce(rawData)

      const { getCategoriesApi } = await import('../api.js')
      await getCategoriesApi('change')

      expect(transformCategoryRecursive).toHaveBeenCalledOnce()
    })

    it('handles empty category list', async () => {
      api.get.mockResolvedValueOnce([])
      const { getCategoriesApi } = await import('../api.js')
      const result = await getCategoriesApi('problem')
      expect(result).toEqual([])
    })

    it('uses different module names for different endpoints', async () => {
      const { getCategoriesApi } = await import('../api.js')
      await getCategoriesApi('change')
      expect(api.get).toHaveBeenCalledWith('/change/category', expect.anything())
    })
  })
})
