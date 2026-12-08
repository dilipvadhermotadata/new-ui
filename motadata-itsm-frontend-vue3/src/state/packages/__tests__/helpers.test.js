import { describe, it, expect, vi, beforeEach } from 'vitest'

const store = vi.hoisted(() => ({
  loadPage: vi.fn(),
  resolveIds: vi.fn(),
  search: vi.fn(),
  refresh: vi.fn(),
  invalidate: vi.fn(),
}))

vi.mock('../packagesStore', () => ({
  usePackagesStore: vi.fn(() => store),
}))

import { usePackagesMethods, usePackagesStore } from '../helpers.js'

describe('packages0 helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('usePackagesMethods', () => {
    it.each([
      ['loadPackagesPage', 'loadPage'],
      ['resolvePackages', 'resolveIds'],
      ['searchPackages', 'search'],
      ['refreshPackages', 'refresh'],
      ['invalidatePackages', 'invalidate'],
    ])('%s delegates to store.%s', (method, storeFn) => {
      const methods = usePackagesMethods()
      expect(methods[method]).toBe(store[storeFn])
    })

    it('exposes only the five lookup methods', () => {
      expect(Object.keys(usePackagesMethods())).toHaveLength(5)
    })

    it('forwards arguments and return value to the store', () => {
      store.search.mockReturnValue('result')
      expect(usePackagesMethods().searchPackages('abc')).toBe('result')
      expect(store.search).toHaveBeenCalledWith('abc')
    })
  })

  describe('usePackagesStore re-export', () => {
    it('is the store hook', () => {
      expect(usePackagesStore()).toBe(store)
    })
  })
})
