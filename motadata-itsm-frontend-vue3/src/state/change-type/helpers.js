import { storeToRefs } from 'pinia'
import { useChangeTypeStore } from './changeTypeStore'

/**
 * Composable for accessing change type state and getters.
 * This ensures reactivity is maintained.
 *
 * @returns {object} Reactive state and getters
 */
export const useChangeTypeComputed = () => {
  const store = useChangeTypeStore()
  const { changeTypes, isChangeTypeLoaded, changeTypeOptions, changeTypeColorsMap } =
    storeToRefs(store)

  return {
    changeTypes,
    isChangeTypeLoaded,
    changeTypeOptions,
    changeTypeColorsMap,
  }
}

/**
 * Composable for accessing change type actions.
 *
 * @returns {object} Store actions
 */
export const useChangeTypeMethods = () => {
  const store = useChangeTypeStore()

  return {
    initChangeTypes: store.init,
    fetchChangeTypes: store.fetch,
    destroyChangeTypes: store.destroy,
  }
}

// For backward compatibility if needed
export { useChangeTypeStore }
