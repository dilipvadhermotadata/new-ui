// Asset sub-types (hardware/software/non-IT/consumable) are their own workflow
// modules, but their supporting data — status, department, category — is stored and
// served under the parent 'asset' module. Anything that resolves a module name for a
// store lookup, a picker or a fetch must collapse the child to the parent first.
//
// Single source of truth: this list used to be copy-pasted across the picker data
// loader, get-records, update-action and the node edit drawer, and had already drifted
// (one copy was missing asset_consumable).
import Constants from '@constants'

export const ASSET_CHILD_MODULES = [
  Constants.ASSET_HARDWARE,
  Constants.ASSET_SOFTWARE,
  Constants.ASSET_NON_IT,
  Constants.ASSET_CONSUMABLE,
]

export function isAssetChildModule(moduleName) {
  return ASSET_CHILD_MODULES.indexOf(moduleName) >= 0
}

// Asset child -> 'asset'; every other module passes through untouched.
export function resolveParentModule(moduleName) {
  return isAssetChildModule(moduleName) ? Constants.ASSET : moduleName
}
