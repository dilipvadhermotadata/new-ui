import { useVendorStore } from './vendorStore'

export const useVendorMethods = () => {
  const store = useVendorStore()
  return {
    loadVendorPage: store.loadPage,
    resolveVendors: store.resolveIds,
    searchVendors: store.search,
    refreshVendors: store.refresh,
    invalidateVendors: store.invalidate,
  }
}

export { useVendorStore }
