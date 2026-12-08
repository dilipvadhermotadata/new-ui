import { useAccessScopeStore } from './accessScopeStore'

export const useAccessScopeMethods = () => {
  const store = useAccessScopeStore()

  // For a list naming a whole page as it arrives: resolveIds waits out a 50ms batch window,
  // which the page's row render blocks (~550ms for 25 technicians), so ask for the missing now.
  const resolveAccessScopesNow = (ids) => {
    const missing = ids.filter((id) => !(id in store.records))
    const read = missing.length
      ? store.search({ ids: missing }, missing.length).then(() =>
          // Remember the misses too, as resolveIds does, so a deleted scope is not asked again.
          missing.forEach((id) => {
            if (!(id in store.records)) store.records[id] = null
          })
        )
      : Promise.resolve()
    return read.then(() => ids.map((id) => store.records[id]).filter(Boolean))
  }

  return {
    loadAccessScopePage: store.loadPage,
    resolveAccessScopes: store.resolveIds,
    resolveAccessScopesNow,
    searchAccessScopes: store.search,
    refreshAccessScopes: store.refresh,
    invalidateAccessScopes: store.invalidate,
  }
}

export { useAccessScopeStore }
