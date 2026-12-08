import Constants from '@constants'
import { usePageMethods } from '@state/page/helpers'
import { useModulesStore } from '@/state/modulesStore'
import config from '@/modules/patch/config'

export function useInitPatchModule() {
  const pageMethods = usePageMethods()
  // Only modulesStore doesn't have a helper yet
  const modulesStore = useModulesStore()

  return async function initPatchModule(moduleName, setCurrentModule = true) {
    if (!moduleName) return

    if (setCurrentModule) {
      modulesStore.setCurrentModule(config.routeNamePrefix)
    }
    // Fetch page/search state once per module entry so it survives the
    // list <-> detail RouterView remount instead of resetting on every back-navigation.
    await pageMethods.fetchPage(moduleName)
  }
}
