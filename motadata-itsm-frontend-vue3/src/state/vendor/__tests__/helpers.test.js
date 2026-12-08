import { describe, it, expect, vi, beforeEach } from 'vitest'

const store = vi.hoisted(() => ({
  loadPage: vi.fn(),
  resolveIds: vi.fn(),
  search: vi.fn(),
  refresh: vi.fn(),
  invalidate: vi.fn(),
}))

vi.mock('../vendorStore', () => ({
  useVendorStore: vi.fn(() => store),
}))

import { useVendorMethods, useVendorStore } from '../helpers.js'

describe('vendor0 helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('useVendorMethods', () => {
    it.each([
      ['loadVendorPage', 'loadPage'],
      ['resolveVendors', 'resolveIds'],
      ['searchVendors', 'search'],
      ['refreshVendors', 'refresh'],
      ['invalidateVendors', 'invalidate'],
    ])('%s delegates to store.%s', (method, storeFn) => {
      const methods = useVendorMethods()
      expect(methods[method]).toBe(store[storeFn])
    })

    it('exposes only the five lookup methods', () => {
      expect(Object.keys(useVendorMethods())).toHaveLength(5)
    })

    it('forwards arguments and return value to the store', () => {
      store.search.mockReturnValue('result')
      expect(useVendorMethods().searchVendors('abc')).toBe('result')
      expect(store.search).toHaveBeenCalledWith('abc')
    })
  })

  describe('useVendorStore re-export', () => {
    it('is the store hook', () => {
      expect(useVendorStore()).toBe(store)
    })
  })
})
