import { describe, it, expect, vi, beforeEach } from 'vitest'

const store = vi.hoisted(() => ({
  loadPage: vi.fn(),
  resolveIds: vi.fn(),
  search: vi.fn(),
  refresh: vi.fn(),
  invalidate: vi.fn(),
}))

vi.mock('../remoteOfficeStore', () => ({
  useRemoteOfficeStore: vi.fn(() => store),
}))

import { useRemoteOfficeMethods, useRemoteOfficeStore } from '../helpers.js'

describe('remote-office0 helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('useRemoteOfficeMethods', () => {
    it.each([
      ['loadRemoteOfficePage', 'loadPage'],
      ['resolveRemoteOffices', 'resolveIds'],
      ['searchRemoteOffices', 'search'],
      ['refreshRemoteOffices', 'refresh'],
      ['invalidateRemoteOffices', 'invalidate'],
    ])('%s delegates to store.%s', (method, storeFn) => {
      const methods = useRemoteOfficeMethods()
      expect(methods[method]).toBe(store[storeFn])
    })

    it('exposes only the five lookup methods', () => {
      expect(Object.keys(useRemoteOfficeMethods())).toHaveLength(5)
    })

    it('forwards arguments and return value to the store', () => {
      store.search.mockReturnValue('result')
      expect(useRemoteOfficeMethods().searchRemoteOffices('abc')).toBe('result')
      expect(store.search).toHaveBeenCalledWith('abc')
    })
  })

  describe('useRemoteOfficeStore re-export', () => {
    it('is the store hook', () => {
      expect(useRemoteOfficeStore()).toBe(store)
    })
  })
})
