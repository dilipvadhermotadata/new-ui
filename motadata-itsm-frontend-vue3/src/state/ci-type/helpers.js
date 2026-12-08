import { storeToRefs } from 'pinia'
import { useCiTypeStore } from './ciTypeStore'

/**
 * Composable for accessing CI type state and getters.
 * This ensures reactivity is maintained.
 *
 * @returns {object} Reactive state and getters
 */
export const useCiTypeComputed = () => {
  const store = useCiTypeStore()
  const { ciTypes } = storeToRefs(store)

  return {
    ciTypes,
  }
}

/**
 * Composable for accessing CI type actions.
 *
 * @returns {object} Store actions
 */
export const useCiTypeMethods = () => {
  const store = useCiTypeStore()

  return {
    initCiTypes: store.init,
    fetchCiTypes: store.fetch,
    destroyCiTypes: store.destroy,
  }
}

// For backward compatibility if needed
export { useCiTypeStore }
