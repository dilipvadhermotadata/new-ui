import { usePageMethods } from '@state/page/helpers'
import { useStatusMethods } from '@state/status/helpers'
import { usePreferenceMethods } from '@state/preference/helpers'
import Constants from '@/constants'
import { useTechnicianMethods } from '@/state/technician'
import { useDeploymentPolicyStore } from '@/state/deployment-policy/deploymentPolicyStore'
import { useModulesStore } from '@/state/modulesStore'

const SHORT_TO_CONSTANT = {
  patch: Constants.PATCH_REMOTE_DEPLOYMENT,
  packages: Constants.PACKAGES_REMOTE_DEPLOYMENT,
  registry: Constants.REGISTRY_REMOTE_DEPLOYMENT,
  asset_configuration: Constants.ASSET_CONFIGURATION,
}

const resolveRemoteDeploymentModuleName = (raw) => SHORT_TO_CONSTANT[raw] || raw

// The store fetches every remote-deployment view needs, keyed by an explicit
// moduleName. Shared by the route-driven init below and the panel one.
function fetchModuleStores(moduleName) {
  const pageMethods = usePageMethods()
  const statusMethods = useStatusMethods()
  const preferenceMethods = usePreferenceMethods()
  const technicianMethods = useTechnicianMethods()
  const deploymentPolicyStore = useDeploymentPolicyStore()

  return Promise.all([
    pageMethods.fetchPage(moduleName),
    preferenceMethods.initPreference(),
    statusMethods.fetch(moduleName),
    technicianMethods.fetchTechnicians(),
    deploymentPolicyStore.fetch(),
  ])
}

// configType is passed in rather than read via useRoute(): this also runs from main.vue's
// route-param watcher, and useRoute() is inject()-based, so it returns undefined outside
// of setup/lifecycle context.
export async function useInitRemoteDeploymentModule(configType) {
  const modulesStore = useModulesStore()
  const moduleName = resolveRemoteDeploymentModuleName(configType)
  if (!moduleName) return

  modulesStore.setCurrentModule('remote-deployment')

  await fetchModuleStores(moduleName)
}

/**
 * Panel-shaped init for the split-view (see panel-modules-registry.js).
 *
 * A panel is not necessarily mounted under this module's own route, so it can't
 * read `configType` from `useRoute()`, and it must never call
 * `setCurrentModule` — that would steal the global current module from the list
 * page behind it. Takes the moduleName explicitly instead.
 */
export function initRemoteDeploymentModuleForPanel(moduleName) {
  return fetchModuleStores(resolveRemoteDeploymentModuleName(moduleName))
}
