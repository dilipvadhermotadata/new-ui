import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'

import { getRecentSearchesApi, saveRecentSearchesApi, MAX_RECENT_SEARCHES } from '../api'

const KEY = 'admin.recentSearches'
const stored = () => JSON.parse(window.localStorage.getItem(KEY))

describe('state/recent-search/api', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('caps the retained history at six entries', () => {
    expect(MAX_RECENT_SEARCHES).toBe(6)
  })

  describe('reading the history', () => {
    it('returns what was stored', async () => {
      window.localStorage.setItem(KEY, JSON.stringify([{ term: 'nginx', navKey: 'n' }]))
      await expect(getRecentSearchesApi()).resolves.toEqual([{ term: 'nginx', navKey: 'n' }])
    })

    it('starts empty when nothing has been searched yet', async () => {
      await expect(getRecentSearchesApi()).resolves.toEqual([])
    })

    // Entries used to be bare strings; anything already on a user's machine has to keep
    // working, just without a pinned destination.
    it('upgrades a legacy bare-string entry to a termed one', async () => {
      window.localStorage.setItem(KEY, JSON.stringify(['nginx', 'apache']))
      await expect(getRecentSearchesApi()).resolves.toEqual([{ term: 'nginx' }, { term: 'apache' }])
    })

    it('handles a history that mixes both shapes', async () => {
      window.localStorage.setItem(KEY, JSON.stringify(['nginx', { term: 'apache', navKey: 'a' }]))
      await expect(getRecentSearchesApi()).resolves.toEqual([
        { term: 'nginx' },
        { term: 'apache', navKey: 'a' },
      ])
    })

    it('drops null entries rather than handing them to the store', async () => {
      window.localStorage.setItem(KEY, JSON.stringify([null, { term: 'apache' }]))
      await expect(getRecentSearchesApi()).resolves.toEqual([{ term: 'apache' }])
    })

    it('starts empty when the stored value is not a list', async () => {
      window.localStorage.setItem(KEY, JSON.stringify({ term: 'nginx' }))
      await expect(getRecentSearchesApi()).resolves.toEqual([])
    })

    it('starts empty rather than throwing on corrupt json', async () => {
      window.localStorage.setItem(KEY, 'not json at all')
      await expect(getRecentSearchesApi()).resolves.toEqual([])
    })

    it('starts empty when storage itself is unavailable', async () => {
      vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
        throw new Error('SecurityError')
      })
      await expect(getRecentSearchesApi()).resolves.toEqual([])
    })

    it('always resolves, so the store never has to catch', async () => {
      window.localStorage.setItem(KEY, '{{{')
      await expect(getRecentSearchesApi()).resolves.toBeInstanceOf(Array)
    })
  })

  describe('writing the history', () => {
    it('persists the list as given', async () => {
      await saveRecentSearchesApi([{ term: 'nginx', navKey: 'n' }])
      expect(stored()).toEqual([{ term: 'nginx', navKey: 'n' }])
    })

    it('hands the list back, so callers can chain on it', async () => {
      const list = [{ term: 'nginx' }]
      await expect(saveRecentSearchesApi(list)).resolves.toBe(list)
    })

    it('persists an empty list, which is how the history is cleared', async () => {
      window.localStorage.setItem(KEY, JSON.stringify([{ term: 'nginx' }]))
      await saveRecentSearchesApi([])
      expect(stored()).toEqual([])
    })

    it('replaces the previous history rather than appending to it', async () => {
      await saveRecentSearchesApi([{ term: 'nginx' }])
      await saveRecentSearchesApi([{ term: 'apache' }])
      expect(stored()).toEqual([{ term: 'apache' }])
    })

    // Private mode and quota exhaustion both throw on write; losing the history is
    // acceptable, breaking the search box is not.
    it('resolves anyway when storage refuses the write', async () => {
      vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
        throw new Error('QuotaExceededError')
      })
      const list = [{ term: 'nginx' }]
      await expect(saveRecentSearchesApi(list)).resolves.toBe(list)
    })
  })

  it('round-trips a saved history back through the reader', async () => {
    const list = [{ term: 'nginx', navKey: 'n' }, { term: 'apache' }]
    await saveRecentSearchesApi(list)
    await expect(getRecentSearchesApi()).resolves.toEqual(list)
  })
})
