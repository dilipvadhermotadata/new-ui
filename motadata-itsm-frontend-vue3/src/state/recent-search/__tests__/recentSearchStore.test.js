import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useRecentSearchStore } from '../recentSearchStore'
import { MAX_RECENT_SEARCHES } from '../api'

const KEY = 'admin.recentSearches'
const stored = () => JSON.parse(window.localStorage.getItem(KEY))

describe('recentSearchStore', () => {
  let store

  beforeEach(() => {
    setActivePinia(createPinia())
    window.localStorage.clear()
    store = useRecentSearchStore()
  })

  describe('initial state', () => {
    it('starts with no history', () => {
      expect(store.recentSearches).toEqual([])
      expect(store.hasRecentSearches).toBe(false)
    })

    it('reports having history once something is recorded', async () => {
      await store.addRecentSearch('nginx')
      expect(store.hasRecentSearches).toBe(true)
    })
  })

  describe('loading the history', () => {
    it('reads what was persisted', async () => {
      window.localStorage.setItem(KEY, JSON.stringify([{ term: 'nginx', navKey: 'n' }]))
      await store.fetch()
      expect(store.recentSearches).toEqual([{ term: 'nginx', navKey: 'n' }])
    })

    it('reads legacy string entries as termed entries', async () => {
      window.localStorage.setItem(KEY, JSON.stringify(['nginx']))
      await store.fetch()
      expect(store.recentSearches).toEqual([{ term: 'nginx' }])
    })

    it('hands the loaded history back to the caller', async () => {
      window.localStorage.setItem(KEY, JSON.stringify([{ term: 'nginx' }]))
      await expect(store.fetch()).resolves.toEqual([{ term: 'nginx' }])
    })

    it('leaves the history empty when nothing was persisted', async () => {
      await store.fetch()
      expect(store.recentSearches).toEqual([])
    })
  })

  describe('recording a search', () => {
    it('puts the newest search at the front', async () => {
      await store.addRecentSearch('nginx')
      await store.addRecentSearch('apache')
      expect(store.recentSearches.map((e) => e.term)).toEqual(['apache', 'nginx'])
    })

    it('trims the term before recording it', async () => {
      await store.addRecentSearch('  nginx  ')
      expect(store.recentSearches[0].term).toBe('nginx')
    })

    it('ignores a blank search', async () => {
      await store.addRecentSearch('   ')
      expect(store.recentSearches).toEqual([])
    })

    it('ignores an absent term', async () => {
      await store.addRecentSearch(undefined)
      await store.addRecentSearch(null)
      await store.addRecentSearch('')
      expect(store.recentSearches).toEqual([])
    })

    it('persists the history as it grows', async () => {
      await store.addRecentSearch('nginx', 'n')
      expect(stored()).toEqual([{ term: 'nginx', navKey: 'n' }])
    })

    it('caps the history, dropping the oldest entry', async () => {
      for (let i = 1; i <= MAX_RECENT_SEARCHES + 2; i++) await store.addRecentSearch(`term-${i}`)
      expect(store.recentSearches).toHaveLength(MAX_RECENT_SEARCHES)
      expect(store.recentSearches[0].term).toBe(`term-${MAX_RECENT_SEARCHES + 2}`)
      expect(store.recentSearches.map((e) => e.term)).not.toContain('term-1')
    })
  })

  describe('deduping', () => {
    it('dedupes keyless entries on the term, ignoring case', async () => {
      await store.addRecentSearch('asset movement')
      await store.addRecentSearch('Asset Movement')
      expect(store.recentSearches).toHaveLength(1)
      expect(store.recentSearches[0].term).toBe('Asset Movement')
    })

    it('moves a repeated search back to the front rather than duplicating it', async () => {
      await store.addRecentSearch('nginx')
      await store.addRecentSearch('apache')
      await store.addRecentSearch('nginx')
      expect(store.recentSearches.map((e) => e.term)).toEqual(['nginx', 'apache'])
    })

    // Two menus can share a title (Asset Movement vs Print Template > Asset Movement);
    // deduping on the term alone collapsed them into one wrong destination.
    it('keeps same-titled entries apart when their nav keys differ', async () => {
      await store.addRecentSearch('Asset Movement', 'asset-movement')
      await store.addRecentSearch('Asset Movement', 'print-template-asset_movement')
      expect(store.recentSearches.map((e) => e.navKey)).toEqual([
        'print-template-asset_movement',
        'asset-movement',
      ])
    })

    it('dedupes on the nav key, so re-opening the same node does not duplicate it', async () => {
      await store.addRecentSearch('Asset Movement', 'asset-movement')
      await store.addRecentSearch('Asset Movement', 'asset-movement')
      expect(store.recentSearches).toHaveLength(1)
    })

    it('replaces a keyed entry when the same node is reached under a new title', async () => {
      await store.addRecentSearch('Asset Movement', 'asset-movement')
      await store.addRecentSearch('Movement of Assets', 'asset-movement')
      expect(store.recentSearches).toEqual([
        { term: 'Movement of Assets', navKey: 'asset-movement' },
      ])
    })

    // A typed entry carries no navKey, so the comparison falls back to the term and the
    // keyed entry it matches is replaced.
    it('lets a typed search replace the keyed entry with the same term', async () => {
      await store.addRecentSearch('Asset Movement', 'asset-movement')
      await store.addRecentSearch('Asset Movement')
      expect(store.recentSearches).toEqual([{ term: 'Asset Movement', navKey: undefined }])
    })

    it('lets a keyed search replace a typed entry with the same term', async () => {
      await store.addRecentSearch('Asset Movement')
      await store.addRecentSearch('Asset Movement', 'asset-movement')
      expect(store.recentSearches).toEqual([{ term: 'Asset Movement', navKey: 'asset-movement' }])
    })
  })

  describe('removing an entry', () => {
    beforeEach(async () => {
      await store.addRecentSearch('nginx', 'n')
      await store.addRecentSearch('apache')
    })

    it('drops the entry the caller names', async () => {
      await store.removeRecentSearch({ term: 'apache', navKey: undefined })
      expect(store.recentSearches.map((e) => e.term)).toEqual(['nginx'])
    })

    it('drops a keyed entry by term and key together', async () => {
      await store.removeRecentSearch({ term: 'nginx', navKey: 'n' })
      expect(store.recentSearches.map((e) => e.term)).toEqual(['apache'])
    })

    it('leaves a same-titled entry with a different key alone', async () => {
      await store.removeRecentSearch({ term: 'nginx', navKey: 'other' })
      expect(store.recentSearches).toHaveLength(2)
    })

    it('does nothing when the entry is not in the history', async () => {
      await store.removeRecentSearch({ term: 'unknown' })
      expect(store.recentSearches).toHaveLength(2)
    })

    it('persists the shortened history', async () => {
      await store.removeRecentSearch({ term: 'apache', navKey: undefined })
      expect(stored()).toEqual([{ term: 'nginx', navKey: 'n' }])
    })
  })

  describe('clearing the history', () => {
    it('empties the list and says so', async () => {
      await store.addRecentSearch('nginx')
      await store.clearRecentSearches()
      expect(store.recentSearches).toEqual([])
      expect(store.hasRecentSearches).toBe(false)
    })

    it('persists the empty history, so it stays gone after a reload', async () => {
      await store.addRecentSearch('nginx')
      await store.clearRecentSearches()
      expect(stored()).toEqual([])
    })

    it('is safe to call on an already-empty history', async () => {
      await expect(store.clearRecentSearches()).resolves.toBeUndefined()
    })
  })

  it('survives storage that refuses every write', async () => {
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    await store.addRecentSearch('nginx')
    expect(store.recentSearches.map((e) => e.term)).toEqual(['nginx'])
    vi.restoreAllMocks()
  })
})
