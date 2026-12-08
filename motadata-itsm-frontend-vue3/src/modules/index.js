import { useModulesStore } from '@state/modulesStore'

// Create a module manager instance
const moduleManager = {
  getModuleRoute: (moduleName, routeName, routeArgs = {}) => {
    const modulesStore = useModulesStore()
    return modulesStore.getModuleRoute(moduleName, routeName, routeArgs)
  },

  getModule: (moduleName) => {
    const modulesStore = useModulesStore()
    return modulesStore.getModule(moduleName)
  },

  getCurrentModule: () => {
    const modulesStore = useModulesStore()
    return modulesStore.currentModule
  },

  getAvailableModules: () => {
    const modulesStore = useModulesStore()
    return modulesStore.availableModules
  },
}

export default moduleManager
