import { storeToRefs } from 'pinia'
import { useAssetTypeStore } from './assetTypeStore'

/**
 * Composable for accessing asset type state and getters.
 * This ensures reactivity is maintained.
 *
 * @returns {object} Reactive state and getters
 */
export const useAssetTypeComputed = () => {
  const store = useAssetTypeStore()
  const { assetTypes, assetTypeOptions } = storeToRefs(store)

  return {
    assetTypes,
    assetTypeOptions,
  }
}

/**
 * Composable for accessing asset type actions.
 *
 * @returns {object} Store actions
 */
export const useAssetTypeMethods = () => {
  const store = useAssetTypeStore()

  return {
    initAssetTypes: store.init,
    fetchAssetTypes: store.fetch,
    destroyAssetTypes: store.destroy,
  }
}

// For backward compatibility if needed, though direct composable use is preferred.
export { useAssetTypeStore }
