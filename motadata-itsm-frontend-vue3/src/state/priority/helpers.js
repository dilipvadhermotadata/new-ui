import { storeToRefs } from 'pinia'
import { usePriorityStore } from './priorityStore'

/**
 * Composable for accessing priority state and getters.
 * This ensures reactivity is maintained.
 *
 * @returns {object} Reactive state and getters
 */
export const usePriorityComputed = () => {
  const store = usePriorityStore()
  const { priorities, priorityOptions } = storeToRefs(store)

  return {
    priorities,
    priorityOptions,
  }
}

/**
 * Composable for accessing priority actions.
 *
 * @returns {object} Store actions
 */
export const usePriorityMethods = () => {
  const store = usePriorityStore()

  return {
    initPriorities: store.init,
    fetchPriorities: store.fetch,
    destroyPriorities: store.destroy,
  }
}

// For backward compatibility if needed.
export { usePriorityStore }
