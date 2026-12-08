import { describe, it, expect, vi, beforeEach } from 'vitest'

const store = vi.hoisted(() => ({
  loadPage: vi.fn(),
  resolveIds: vi.fn(),
  search: vi.fn(),
  refresh: vi.fn(),
  invalidate: vi.fn(),
}))

vi.mock('../contractStore', () => ({
  useContractStore: vi.fn(() => store),
}))

import { useContractMethods, useContractStore } from '../helpers.js'

describe('contract0 helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('useContractMethods', () => {
    it.each([
      ['loadContractPage', 'loadPage'],
      ['resolveContracts', 'resolveIds'],
      ['searchContracts', 'search'],
      ['refreshContracts', 'refresh'],
      ['invalidateContracts', 'invalidate'],
    ])('%s delegates to store.%s', (method, storeFn) => {
      const methods = useContractMethods()
      expect(methods[method]).toBe(store[storeFn])
    })

    it('exposes only the five lookup methods', () => {
      expect(Object.keys(useContractMethods())).toHaveLength(5)
    })

    it('forwards arguments and return value to the store', () => {
      store.search.mockReturnValue('result')
      expect(useContractMethods().searchContracts('abc')).toBe('result')
      expect(store.search).toHaveBeenCalledWith('abc')
    })
  })

  describe('useContractStore re-export', () => {
    it('is the store hook', () => {
      expect(useContractStore()).toBe(store)
    })
  })
})
