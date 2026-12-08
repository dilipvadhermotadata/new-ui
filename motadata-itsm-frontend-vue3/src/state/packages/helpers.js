import { usePackagesStore } from './packagesStore'

export const usePackagesMethods = () => {
  const store = usePackagesStore()
  return {
    loadPackagesPage: store.loadPage,
    resolvePackages: store.resolveIds,
    searchPackages: store.search,
    refreshPackages: store.refresh,
    invalidatePackages: store.invalidate,
  }
}

export { usePackagesStore }
