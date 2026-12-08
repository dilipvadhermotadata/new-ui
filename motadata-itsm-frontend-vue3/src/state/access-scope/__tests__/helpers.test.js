import { describe, it, expect, vi, beforeEach } from 'vitest'

const store = vi.hoisted(() => ({
  records: {},
  loadPage: vi.fn(),
  resolveIds: vi.fn(),
  search: vi.fn(),
  refresh: vi.fn(),
  invalidate: vi.fn(),
}))

vi.mock('../accessScopeStore', () => ({
  useAccessScopeStore: vi.fn(() => store),
}))

import { useAccessScopeMethods, useAccessScopeStore } from '../helpers.js'

describe('access-scope helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    store.records = {}
  })

  describe('useAccessScopeMethods', () => {
    it.each([
      ['loadAccessScopePage', 'loadPage'],
      ['resolveAccessScopes', 'resolveIds'],
      ['searchAccessScopes', 'search'],
      ['refreshAccessScopes', 'refresh'],
      ['invalidateAccessScopes', 'invalidate'],
    ])('%s delegates to store.%s', (method, storeFn) => {
      expect(useAccessScopeMethods()[method]).toBe(store[storeFn])
    })

    it('exposes the five lookup methods and the immediate resolve', () => {
      expect(Object.keys(useAccessScopeMethods())).toHaveLength(6)
    })
  })

  // Lists ask as the page arrives, so the read must not wait for a batch window.
  describe('resolveAccessScopesNow', () => {
    // Merges the answer into the records, as the store's search does.
    const answerWith = (items) =>
      store.search.mockImplementation(() => {
        items.forEach((item) => (store.records[item.id] = item))
        return Promise.resolve({ items })
      })

    it('asks at once, for the ids not cached, sized to them', () => {
      store.records = { 1: { id: 1, name: 'Ops' } }
      answerWith([])

      useAccessScopeMethods().resolveAccessScopesNow([1, 2, 3])

      // Called in the same tick: no timer stands between the page and the read.
      expect(store.search).toHaveBeenCalledWith({ ids: [2, 3] }, 2)
    })

    it('answers in the order asked, cached and read alike', async () => {
      store.records = { 1: { id: 1, name: 'Ops' } }
      answerWith([{ id: 2, name: 'IT' }])

      await expect(useAccessScopeMethods().resolveAccessScopesNow([2, 1])).resolves.toEqual([
        { id: 2, name: 'IT' },
        { id: 1, name: 'Ops' },
      ])
    })

    it('reads nothing when every id is cached', async () => {
      store.records = { 1: { id: 1, name: 'Ops' } }

      await expect(useAccessScopeMethods().resolveAccessScopesNow([1])).resolves.toEqual([
        { id: 1, name: 'Ops' },
      ])
      expect(store.search).not.toHaveBeenCalled()
    })

    // A deleted scope comes back missing; remembering that keeps it from being asked again.
    it('remembers an id the server does not have, and leaves it out', async () => {
      answerWith([])
      const { resolveAccessScopesNow } = useAccessScopeMethods()

      await expect(resolveAccessScopesNow([9])).resolves.toEqual([])
      await resolveAccessScopesNow([9])

      expect(store.records).toEqual({ 9: null })
      expect(store.search).toHaveBeenCalledTimes(1)
    })
  })

  describe('useAccessScopeStore re-export', () => {
    it('is the store hook', () => {
      expect(useAccessScopeStore()).toBe(store)
    })
  })
})
