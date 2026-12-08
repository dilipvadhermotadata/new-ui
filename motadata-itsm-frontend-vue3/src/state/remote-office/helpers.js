import { useRemoteOfficeStore } from './remoteOfficeStore'

export const useRemoteOfficeMethods = () => {
  const store = useRemoteOfficeStore()
  return {
    loadRemoteOfficePage: store.loadPage,
    resolveRemoteOffices: store.resolveIds,
    searchRemoteOffices: store.search,
    refreshRemoteOffices: store.refresh,
    invalidateRemoteOffices: store.invalidate,
  }
}

export { useRemoteOfficeStore }
