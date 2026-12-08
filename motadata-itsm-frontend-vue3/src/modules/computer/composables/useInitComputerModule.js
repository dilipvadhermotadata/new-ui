import Constants from '@constants'
import { usePageMethods } from '@state/page/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { usePreferenceMethods } from '@state/preference/helpers'
import config from '@/modules/computer/config'

export function useInitComputerModule() {
  const pageMethods = usePageMethods()
  const preferenceMethods = usePreferenceMethods()
  const modulesStore = useModulesStore()

  return async function initComputerModule(moduleName) {
    if (!moduleName) return

    modulesStore.setCurrentModule(config.routeNamePrefix)
    // Use helper methods for core operations
    await Promise.all([pageMethods.fetchPage(moduleName), preferenceMethods.initPreference()])
  }
}
