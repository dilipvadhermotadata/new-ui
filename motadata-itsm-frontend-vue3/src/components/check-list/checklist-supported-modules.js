import Constants from '@/constants'

// Task modules for which the Checklist tab is available. Project tasks had it
// originally; Request/Change/Problem/Release/Service Catalog were added so the
// checklist experience is consistent across all task types (support #71777).
// Standalone tasks (the Task module itself) are also supported — see
// isChecklistSupportedModule for how their (parent-less) moduleName is resolved.
export const CHECKLIST_SUPPORTED_MODULES = [
  Constants.PROJECT,
  Constants.REQUEST,
  Constants.CHANGE,
  Constants.PROBLEM,
  Constants.RELEASE,
  Constants.SERVICE_CATALOG,
  Constants.TASK,
  Constants.ASSET_HARDWARE,
  Constants.ASSET_NON_IT,
  Constants.ASSET_CONSUMABLE,
  Constants.CMDB,
]

export function isChecklistSupportedModule(moduleName) {
  // The gate receives a task's parent reference module (refModel). A standalone
  // task has no parent, so moduleName is undefined/null — resolve it to the Task
  // module so the checklist tab is available on standalone tasks too.
  const resolvedModule = moduleName ?? Constants.TASK
  return CHECKLIST_SUPPORTED_MODULES.includes(resolvedModule)
}
