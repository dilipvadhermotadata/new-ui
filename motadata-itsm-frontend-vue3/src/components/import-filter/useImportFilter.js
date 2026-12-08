import { ref } from 'vue'
import { createListLoadTracker, withImportFilter } from './import-filter-config'

/**
 * Import-filter state for a list whose fetches go through `trackFetch`.
 * `refreshList` reloads the list from the first page; `applyImportFilter` falls back to it.
 */
export function useImportFilter(refreshList) {
  const importFilter = ref(null)
  const loadTracker = createListLoadTracker()

  // Resolves once the list has fetched with the new filter, so Import/Clear keep their loader
  function applyImportFilter(filter, refresh = refreshList) {
    importFilter.value = filter
    const loaded = loadTracker.wait()
    refresh()
    return loaded
  }

  return {
    importFilter,
    applyImportFilter,
    trackFetch: loadTracker.track,
    withFilter: (criterias) => withImportFilter(criterias, importFilter.value),
  }
}
