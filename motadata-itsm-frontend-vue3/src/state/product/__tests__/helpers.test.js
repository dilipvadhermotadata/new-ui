import { describe, it, expect, vi, beforeEach } from 'vitest'

const store = vi.hoisted(() => ({
  loadPage: vi.fn(),
  resolveIds: vi.fn(),
  search: vi.fn(),
  refresh: vi.fn(),
  invalidate: vi.fn(),
}))

vi.mock('../productStore', () => ({
  useProductStore: vi.fn(() => store),
}))

import { useProductMethods, useProductStore } from '../helpers.js'

describe('product0 helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('useProductMethods', () => {
    it.each([
      ['loadProductPage', 'loadPage'],
      ['resolveProducts', 'resolveIds'],
      ['searchProducts', 'search'],
      ['refreshProducts', 'refresh'],
      ['invalidateProducts', 'invalidate'],
    ])('%s delegates to store.%s', (method, storeFn) => {
      const methods = useProductMethods()
      expect(methods[method]).toBe(store[storeFn])
    })

    it('exposes only the five lookup methods', () => {
      expect(Object.keys(useProductMethods())).toHaveLength(5)
    })

    it('forwards arguments and return value to the store', () => {
      store.search.mockReturnValue('result')
      expect(useProductMethods().searchProducts('abc')).toBe('result')
      expect(store.search).toHaveBeenCalledWith('abc')
    })
  })

  describe('useProductStore re-export', () => {
    it('is the store hook', () => {
      expect(useProductStore()).toBe(store)
    })
  })
})
