import { useModulesStore } from '@/state/modulesStore'
import config from '@/modules/reports/config'

export function useInitReportsModule() {
  const modulesStore = useModulesStore()

  return async function initReportsModule(setCurrentModule = true) {
    // Set current module to reports
    if (setCurrentModule) {
      modulesStore.setCurrentModule(config.routeNamePrefix)
    }
  }
}
