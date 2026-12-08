import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { isRef } from 'vue'

import { useRecentSearchComputed, useRecentSearchMethods, useRecentSearchStore } from '../helpers'

describe('state/recent-search/helpers', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    window.localStorage.clear()
  })

  describe('useRecentSearchComputed', () => {
    it('exposes the history and the has-any flag as refs', () => {
      const { recentSearches, hasRecentSearches } = useRecentSearchComputed()
      expect(isRef(recentSearches)).toBe(true)
      expect(isRef(hasRecentSearches)).toBe(true)
    })

    it('reads the store state through them', () => {
      const { recentSearches, hasRecentSearches } = useRecentSearchComputed()
      expect(recentSearches.value).toEqual([])
      expect(hasRecentSearches.value).toBe(false)
    })

    it('keeps them live as the store changes', async () => {
      const { recentSearches, hasRecentSearches } = useRecentSearchComputed()
      await useRecentSearchStore().addRecentSearch('nginx')
      expect(recentSearches.value.map((e) => e.term)).toEqual(['nginx'])
      expect(hasRecentSearches.value).toBe(true)
    })

    it('exposes nothing else', () => {
      expect(Object.keys(useRecentSearchComputed())).toEqual([
        'recentSearches',
        'hasRecentSearches',
      ])
    })

    it('hands every caller the same underlying store', async () => {
      const first = useRecentSearchComputed()
      const second = useRecentSearchComputed()
      await useRecentSearchStore().addRecentSearch('nginx')
      expect(first.recentSearches.value).toEqual(second.recentSearches.value)
    })
  })

  describe('useRecentSearchMethods', () => {
    it('exposes the four actions under their component-facing names', () => {
      expect(Object.keys(useRecentSearchMethods())).toEqual([
        'fetchRecentSearches',
        'addRecentSearch',
        'removeRecentSearch',
        'clearRecentSearches',
      ])
    })

    it('binds fetch to the store action', () => {
      expect(useRecentSearchMethods().fetchRecentSearches).toBe(useRecentSearchStore().fetch)
    })

    it('drives the store through them', async () => {
      const { addRecentSearch, removeRecentSearch, clearRecentSearches } = useRecentSearchMethods()
      const store = useRecentSearchStore()

      await addRecentSearch('nginx', 'n')
      expect(store.recentSearches).toEqual([{ term: 'nginx', navKey: 'n' }])

      await removeRecentSearch({ term: 'nginx', navKey: 'n' })
      expect(store.recentSearches).toEqual([])

      await addRecentSearch('apache')
      await clearRecentSearches()
      expect(store.recentSearches).toEqual([])
    })

    it('loads the persisted history through fetch', async () => {
      window.localStorage.setItem('admin.recentSearches', JSON.stringify(['nginx']))
      const { fetchRecentSearches } = useRecentSearchMethods()
      await fetchRecentSearches()
      expect(useRecentSearchStore().recentSearches).toEqual([{ term: 'nginx' }])
    })
  })

  it('re-exports the store itself, for the rare caller that needs it whole', () => {
    expect(useRecentSearchStore).toBeTypeOf('function')
    expect(useRecentSearchStore().$id).toBe('recentSearch')
  })
})
