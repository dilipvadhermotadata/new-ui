import { useManufacturerStore } from './manufacturerStore'

export const useManufacturerMethods = () => {
  const store = useManufacturerStore()
  return {
    loadManufacturerPage: store.loadPage,
    resolveManufacturers: store.resolveIds,
    searchManufacturers: store.search,
    refreshManufacturers: store.refresh,
    invalidateManufacturers: store.invalidate,
  }
}

export { useManufacturerStore }
