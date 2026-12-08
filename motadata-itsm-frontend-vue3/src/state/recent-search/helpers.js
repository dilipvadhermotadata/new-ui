import { storeToRefs } from 'pinia'
import { useRecentSearchStore } from './recentSearchStore'

export const useRecentSearchComputed = () => {
  const store = useRecentSearchStore()
  const { recentSearches, hasRecentSearches } = storeToRefs(store)
  return {
    recentSearches,
    hasRecentSearches,
  }
}

export const useRecentSearchMethods = () => {
  const store = useRecentSearchStore()
  return {
    fetchRecentSearches: store.fetch,
    addRecentSearch: store.addRecentSearch,
    removeRecentSearch: store.removeRecentSearch,
    clearRecentSearches: store.clearRecentSearches,
  }
}

export { useRecentSearchStore }
