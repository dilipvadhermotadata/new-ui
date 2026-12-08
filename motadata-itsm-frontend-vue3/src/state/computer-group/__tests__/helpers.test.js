import { describe, it, expect, vi, beforeEach } from 'vitest'

const store = vi.hoisted(() => ({
  loadPage: vi.fn(),
  resolveIds: vi.fn(),
  search: vi.fn(),
  refresh: vi.fn(),
  invalidate: vi.fn(),
}))

vi.mock('../computerGroupStore', () => ({
  useComputerGroupStore: vi.fn(() => store),
}))

import { useComputerGroupMethods, useComputerGroupStore } from '../helpers.js'

describe('computer-group0 helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('useComputerGroupMethods', () => {
    it.each([
      ['loadComputerGroupPage', 'loadPage'],
      ['resolveComputerGroups', 'resolveIds'],
      ['searchComputerGroups', 'search'],
      ['refreshComputerGroups', 'refresh'],
      ['invalidateComputerGroups', 'invalidate'],
    ])('%s delegates to store.%s', (method, storeFn) => {
      const methods = useComputerGroupMethods()
      expect(methods[method]).toBe(store[storeFn])
    })

    it('exposes only the five lookup methods', () => {
      expect(Object.keys(useComputerGroupMethods())).toHaveLength(5)
    })

    it('forwards arguments and return value to the store', () => {
      store.search.mockReturnValue('result')
      expect(useComputerGroupMethods().searchComputerGroups('abc')).toBe('result')
      expect(store.search).toHaveBeenCalledWith('abc')
    })
  })

  describe('useComputerGroupStore re-export', () => {
    it('is the store hook', () => {
      expect(useComputerGroupStore()).toBe(store)
    })
  })
})
