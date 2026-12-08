import { storeToRefs } from 'pinia'
import { useCategoryStore, useCategoryConfigStore } from './categoryStore'

/**
 * Composable for the main category store.
 * Provides reactive state and actions.
 */
export const useCategoryComputed = () => {
  const store = useCategoryStore()
  const { categories, getCategoriesByModule } = storeToRefs(store)

  return {
    categories,
    getCategoriesByModule,
  }
}

export const useCategoryMethods = () => {
  const store = useCategoryStore()
  return {
    fetchCategories: (moduleName, params) => store.fetch(moduleName, params),
    destroyCategories: () => store.destroy(),
    setCategory: (moduleName, data) => store.setCategory(moduleName, data),
  }
}

/**
 * Composable for the category configuration store.
 * Provides reactive state, getters, and actions.
 */
export const useCategoryConfigComputed = () => {
  const store = useCategoryConfigStore()
  const {
    categoryConfig,
    allowedRequestLeafNode,
    allowedProblemLeafNode,
    allowedChangeLeafNode,
    allowedReleaseLeafNode,
    allowedAssetLeafNode,
    reportHierarchy,
    requestStartingNumber,
    requestNumberPadding,
    curruentRequestNumber,
    requestDefaultCategoryPrefix,
    companyWisePrefix,
  } = storeToRefs(store)

  return {
    categoryConfig,
    allowedRequestLeafNode,
    allowedProblemLeafNode,
    allowedChangeLeafNode,
    allowedReleaseLeafNode,
    allowedAssetLeafNode,
    reportHierarchy,
    requestStartingNumber,
    requestNumberPadding,
    curruentRequestNumber,
    requestDefaultCategoryPrefix,
    companyWisePrefix,
  }
}

export const useCategoryConfigMethods = () => {
  const store = useCategoryConfigStore()
  return {
    fetchCategoryConfig: store.fetchConfig,
    destroyCategoryConfig: store.destroy,
  }
}

// For backward compatibility if needed
export { useCategoryStore, useCategoryConfigStore }
