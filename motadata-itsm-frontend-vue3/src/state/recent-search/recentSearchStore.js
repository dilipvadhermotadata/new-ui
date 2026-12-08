import { defineStore } from 'pinia'
import {
  getRecentSearchesApi,
  saveRecentSearchesApi,
  MAX_RECENT_SEARCHES,
} from './api'

// Recent admin searches. Kept most-recent-first and capped at MAX_RECENT_SEARCHES.
// All persistence flows through ./api so the storage backend (localStorage today,
// REST tomorrow) can be swapped without touching the store or its consumers.
export const useRecentSearchStore = defineStore('recentSearch', {
  state: () => ({
    recentSearches: [],
  }),
  getters: {
    hasRecentSearches: (state) => state.recentSearches.length > 0,
  },
  actions: {
    async fetch() {
      this.recentSearches = await getRecentSearchesApi()
      return this.recentSearches
    },

    // Record a search: dedupe, move it to the front, cap length. `navKey` pins the
    // entry to the exact nav node that was opened, so two menus sharing a title
    // (e.g. Asset Movement vs Print Template › Asset Movement) stay distinct — the
    // term alone can't tell them apart. Entries committed by typing carry no navKey
    // and dedupe on the term instead.
    async addRecentSearch(term, navKey) {
      const value = (term || '').trim()
      if (!value) return
      const deduped = this.recentSearches.filter((existing) =>
        existing.navKey && navKey
          ? existing.navKey !== navKey
          : existing.term.toLowerCase() !== value.toLowerCase()
      )
      this.recentSearches = [{ term: value, navKey }, ...deduped].slice(0, MAX_RECENT_SEARCHES)
      await saveRecentSearchesApi(this.recentSearches)
    },

    async removeRecentSearch(entry) {
      this.recentSearches = this.recentSearches.filter(
        (existing) => existing.term !== entry.term || existing.navKey !== entry.navKey
      )
      await saveRecentSearchesApi(this.recentSearches)
    },

    async clearRecentSearches() {
      this.recentSearches = []
      await saveRecentSearchesApi(this.recentSearches)
    },
  },
})
