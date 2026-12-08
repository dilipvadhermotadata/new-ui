import Constants from '@constants'

// Define ticket-related modules
export const TICKET_MODULES = [
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
]

// Define asset-related modules
export const ASSET_MODULES = [
  Constants.ASSET_HARDWARE,
  Constants.ASSET_SOFTWARE,
  Constants.ASSET_NON_IT,
  Constants.ASSET_CONSUMABLE,
]

// Define project-related modules
export const PROJECT_MODULES = [Constants.PROJECT, Constants.TASK]

// Define service-related modules
export const SERVICE_MODULES = [Constants.SERVICE_CATALOG, Constants.SOFTWARE_LICENSE]

// Define contract module (separate from service modules)
export const CONTRACT_MODULES = [Constants.CONTRACT]

// Define purchase module (separate from service modules)
export const PURCHASE_MODULES = [Constants.PURCHASE]

export const TASK_MODULES = [Constants.TASK]
// Define deployment-related modules
export const DEPLOYMENT_MODULES = [Constants.PATCH, Constants.DEPLOYMENT, Constants.AGENT]

export const OS_DEPLOYMENT_MODULES = [Constants.OS_DEPLOYMENT]

// Define infrastructure modules
export const INFRASTRUCTURE_MODULES = [Constants.CMDB]

export function isTicketModule(moduleName) {
  return TICKET_MODULES.includes(moduleName)
}

export function isAssetModule(moduleName) {
  return ASSET_MODULES.includes(moduleName)
}

export function isProjectModule(moduleName) {
  return PROJECT_MODULES.includes(moduleName)
}

export function isServiceModule(moduleName) {
  return SERVICE_MODULES.includes(moduleName)
}

export function isContractModule(moduleName) {
  return CONTRACT_MODULES.includes(moduleName)
}

export function isPurchaseModule(moduleName) {
  return PURCHASE_MODULES.includes(moduleName)
}

export function isDeploymentModule(moduleName) {
  return DEPLOYMENT_MODULES.includes(moduleName)
}

export function isInfrastructureModule(moduleName) {
  return INFRASTRUCTURE_MODULES.includes(moduleName)
}

export function isTaskModule(moduleName) {
  return TASK_MODULES.includes(moduleName)
}

export function isOsDeploymentModule(moduleName) {
  return OS_DEPLOYMENT_MODULES.includes(moduleName)
}

export function getModuleType(moduleName) {
  if (isTicketModule(moduleName)) return 'ticket'
  if (isAssetModule(moduleName)) return 'asset'
  if (isProjectModule(moduleName)) return 'project'
  if (isContractModule(moduleName)) return 'contract'
  if (isPurchaseModule(moduleName)) return 'purchase'
  if (isServiceModule(moduleName)) return 'service'
  if (isDeploymentModule(moduleName)) return 'deployment'
  if (isInfrastructureModule(moduleName)) return 'infrastructure'
  if (isTaskModule(moduleName)) return 'task'
  if (isOsDeploymentModule(moduleName)) return 'os_deployment'
  return 'default'
}
