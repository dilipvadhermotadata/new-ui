import { describe, it, expect, vi, beforeEach } from 'vitest'

const store = vi.hoisted(() => ({
  loadPage: vi.fn(),
  resolveIds: vi.fn(),
  search: vi.fn(),
  refresh: vi.fn(),
  invalidate: vi.fn(),
}))

vi.mock('../manufacturerStore', () => ({
  useManufacturerStore: vi.fn(() => store),
}))

import { useManufacturerMethods, useManufacturerStore } from '../helpers.js'

describe('manufacturer0 helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('useManufacturerMethods', () => {
    it.each([
      ['loadManufacturerPage', 'loadPage'],
      ['resolveManufacturers', 'resolveIds'],
      ['searchManufacturers', 'search'],
      ['refreshManufacturers', 'refresh'],
      ['invalidateManufacturers', 'invalidate'],
    ])('%s delegates to store.%s', (method, storeFn) => {
      const methods = useManufacturerMethods()
      expect(methods[method]).toBe(store[storeFn])
    })

    it('exposes only the five lookup methods', () => {
      expect(Object.keys(useManufacturerMethods())).toHaveLength(5)
    })

    it('forwards arguments and return value to the store', () => {
      store.search.mockReturnValue('result')
      expect(useManufacturerMethods().searchManufacturers('abc')).toBe('result')
      expect(store.search).toHaveBeenCalledWith('abc')
    })
  })

  describe('useManufacturerStore re-export', () => {
    it('is the store hook', () => {
      expect(useManufacturerStore()).toBe(store)
    })
  })
})
