import { useModulesStore } from '@state/modulesStore'

/**
 * Composable to provide access to modules functionality
 * Provides methods for module routing and management
 */
export function useModules() {
  const modulesStore = useModulesStore()

  return {
    /**
     * Get a route object for a specific module and route name
     * @param {string} moduleName - The name of the module
     * @param {string} routeName - The name of the route within the module
     * @param {Object} routeArgs - Additional route arguments (params, query, etc.)
     * @returns {Object} Route object with name and other properties
     */
    getModuleRoute: (moduleName, routeName, routeArgs = {}) => {
      return modulesStore.getModuleRoute(moduleName, routeName, routeArgs)
    },

    /**
     * Get a specific module by name
     * @param {string} moduleName - The name of the module
     * @returns {Object|null} Module instance or null if not found
     */
    getModule: (moduleName) => {
      return modulesStore.getModule(moduleName)
    },

    /**
     * Get the current active module
     * @returns {Object|null} Current module instance or null
     */
    getCurrentModule: () => {
      return modulesStore.currentModule
    },

    /**
     * Get all available modules
     * @returns {Array} Array of available module instances
     */
    getAvailableModules: () => {
      return modulesStore.availableModules
    },

    /**
     * Set the current active module
     * @param {string} moduleName - The name of the module to set as current
     */
    setCurrentModule: (moduleName) => {
      modulesStore.setCurrentModule(moduleName)
    },
  }
}
