import { useProductStore } from './productStore'

export const useProductMethods = () => {
  const store = useProductStore()
  return {
    loadProductPage: store.loadPage,
    resolveProducts: store.resolveIds,
    searchProducts: store.search,
    refreshProducts: store.refresh,
    invalidateProducts: store.invalidate,
  }
}

export { useProductStore }
