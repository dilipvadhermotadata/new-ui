// Data source for admin recent searches.
//
// Today this is backed by localStorage so the feature works with no backend.
// When a real API is available, swap the bodies of these two functions for HTTP
// calls (e.g. via `@/api/client`) — the store and components consume them as
// promises already, so nothing else has to change.

const STORAGE_KEY = 'admin.recentSearches'

// Maximum number of recent searches to retain (most-recent-first).
export const MAX_RECENT_SEARCHES = 6

export function getRecentSearchesApi() {
  // TODO: replace with `getApi('/admin/recent-searches')` when backend is ready.
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const list = raw ? JSON.parse(raw) : []
    if (!Array.isArray(list)) return Promise.resolve([])
    // Entries used to be bare term strings; anything already stored that way keeps
    // working, just without a pinned destination.
    return Promise.resolve(
      list.map((entry) => (typeof entry === 'string' ? { term: entry } : entry)).filter(Boolean)
    )
  } catch (error) {
    return Promise.resolve([])
  }
}

export function saveRecentSearchesApi(list) {
  // TODO: replace with `postApi('/admin/recent-searches', list)` when backend is ready.
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch (error) {
    // Storage may be unavailable (private mode / quota) — fail silently.
  }
  return Promise.resolve(list)
}
