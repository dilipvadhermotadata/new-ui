import { defineStore } from 'pinia'
import { ref, computed, markRaw } from 'vue'
import BaseModule from '@/modules/baseModules'
import modulesList from '@/modules/available-modules'

export const useModulesStore = defineStore('modules', () => {
  // Initialize with modules from available-modules.js
  const availableModules = ref(modulesList.map((m) => markRaw(m)))
  const currentModule = ref(null)

  // Initialize current module
  if (availableModules.value.length > 0) {
    currentModule.value = availableModules.value[0]
  }

  const setModules = (modules) => {
    availableModules.value = modules.map((mod) => {
      // Check if module is already a BaseModule instance
      if (mod instanceof BaseModule) {
        return markRaw(mod)
      }
      return markRaw(new BaseModule(mod.name, mod.config))
    })
    if (availableModules.value.length > 0) {
      currentModule.value = availableModules.value[0]
    }
  }

  const setCurrentModule = (moduleName) => {
    currentModule.value = availableModules.value.find((mod) => mod.getName() === moduleName) || null
  }

  const getModule = (moduleName) =>
    availableModules.value.find((mod) => mod.getName() === moduleName)

  const getModuleRoute = (moduleName, routeName, routeArgs = {}) => {
    const module = getModule(moduleName) || currentModule.value
    if (!module) return {}
    return {
      name: `${module.getRouteNamePrefix()}${routeName ? `.${routeName}` : ''}`,
      ...routeArgs,
    }
  }

  const getRoute = (routeName, routeArgs = {}) => {
    const module = currentModule.value
    if (!module) return {}
    return {
      name: `${module.getRouteNamePrefix()}${routeName ? `.${routeName}` : ''}`,
      ...routeArgs,
    }
  }

  // Add navigation helper methods to match Vue 2 functionality
  const navigate = (router, moduleName, path, args) => {
    router.push(getModuleRoute(moduleName, path, args))
  }

  const replace = (router, moduleName, path, args) => {
    router.replace(getModuleRoute(moduleName, path, args))
  }

  return {
    availableModules,
    currentModule,
    setModules,
    setCurrentModule,
    getModule,
    getModuleRoute,
    getRoute,
    navigate,
    replace,
  }
})
