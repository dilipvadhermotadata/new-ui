import { storeToRefs } from 'pinia'
import { useBusinessServiceStore } from './businessServiceStore'

/**
 * Composable for accessing business service state and getters.
 * This ensures reactivity is maintained.
 *
 * @returns {object} Reactive state and getters
 */
export const useBusinessServiceComputed = () => {
  const store = useBusinessServiceStore()
  const { services, fetching, businessServiceOptions, isBusinessServiceLoaded } = storeToRefs(store)

  return {
    services,
    fetching,
    businessServiceOptions,
    isBusinessServiceLoaded,
  }
}

/**
 * Composable for accessing business service actions.
 *
 * @returns {object} Store actions
 */
export const useBusinessServiceMethods = () => {
  const store = useBusinessServiceStore()

  return {
    fetchBusinessServices: store.fetch,
    destroyBusinessServices: store.destroy,
  }
}

// For backward compatibility if needed, though direct composable use is preferred.
export { useBusinessServiceStore }
