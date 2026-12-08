import { describe, it, expect, vi, beforeEach } from 'vitest'

const store = vi.hoisted(() => ({
  loadPage: vi.fn(),
  resolveIds: vi.fn(),
  search: vi.fn(),
  refresh: vi.fn(),
  invalidate: vi.fn(),
}))

vi.mock('../assetGroupStore', () => ({
  useAssetGroupStore: vi.fn(() => store),
}))

import { useAssetGroupMethods, useAssetGroupStore } from '../helpers.js'

describe('asset-group0 helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('useAssetGroupMethods', () => {
    it.each([
      ['loadAssetGroupPage', 'loadPage'],
      ['resolveAssetGroups', 'resolveIds'],
      ['searchAssetGroups', 'search'],
      ['refreshAssetGroups', 'refresh'],
      ['invalidateAssetGroups', 'invalidate'],
    ])('%s delegates to store.%s', (method, storeFn) => {
      const methods = useAssetGroupMethods()
      expect(methods[method]).toBe(store[storeFn])
    })

    it('exposes only the five lookup methods', () => {
      expect(Object.keys(useAssetGroupMethods())).toHaveLength(5)
    })

    it('forwards arguments and return value to the store', () => {
      store.search.mockReturnValue('result')
      expect(useAssetGroupMethods().searchAssetGroups('abc')).toBe('result')
      expect(store.search).toHaveBeenCalledWith('abc')
    })
  })

  describe('useAssetGroupStore re-export', () => {
    it('is the store hook', () => {
      expect(useAssetGroupStore()).toBe(store)
    })
  })
})
