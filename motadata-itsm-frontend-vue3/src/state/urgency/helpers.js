import { storeToRefs } from 'pinia'
import { useUrgencyStore } from './urgencyStore'

/**
 * Composable for accessing urgency state and getters.
 * This ensures reactivity is maintained.
 *
 * @returns {object} Reactive state and getters
 */
export const useUrgencyComputed = () => {
  const store = useUrgencyStore()
  const { urgencies, urgencyOptions } = storeToRefs(store)

  return {
    urgencies,
    urgencyOptions,
  }
}

/**
 * Composable for accessing urgency actions.
 *
 * @returns {object} Store actions
 */
export const useUrgencyMethods = () => {
  const store = useUrgencyStore()

  return {
    initUrgencies: store.init,
    fetchUrgencies: store.fetch,
    destroyUrgencies: store.destroy,
  }
}

// For backward compatibility if needed.
export { useUrgencyStore }
