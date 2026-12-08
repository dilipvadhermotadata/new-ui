import { inject } from 'vue'

/**
 * Composable to provide access to current module functionality
 * Replaces the global $currentModule in Vue 2
 */
export function useCurrentModule() {
  const currentModule = inject('$currentModule')

  if (!currentModule) {
    console.warn('Current module not found. Using fallback current module.')
    return {
      getRoute: (action, options = {}) => {
        const { params = {} } = options
        if (params.id) {
          return `/ticket/view/${params.id}`
        }
        return '/ticket'
      },
    }
  }

  return currentModule
}
