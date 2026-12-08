import { storeToRefs } from 'pinia'
import { useProductTypeStore } from './productTypeStore'

export const useProductTypeComputed = () => {
  const store = useProductTypeStore()
  const { productType, productTypeOptions, isProductTypeLoaded } = storeToRefs(store)
  return {
    productType,
    productTypeOptions,
    isProductTypeLoaded,
  }
}

export const useProductTypeMethods = () => {
  const store = useProductTypeStore()
  return {
    fetchProductTypes: store.fetch,
    destroyProductTypes: store.destroy,
  }
}

export { useProductTypeStore }
