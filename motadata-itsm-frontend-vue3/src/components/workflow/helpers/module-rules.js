import constants from '@/constants'

// Actions whose output is a collection rather than a single record. A loop needs one
// of these as its source; every other node needs a non-array source (WF-07 / WF-08).
export const ARRAY_OUTPUT_ACTION_KEYS = ['get_records', 'get_service_requests']

// A service catalog record IS a request record, so the two are interchangeable
// wherever a node asks "can I read from that upstream node?".
const REQUEST_FAMILY = [constants.REQUEST, constants.SERVICE_CATALOG]

// The concrete asset modules. constants.ASSET is the parent family and is
// deliberately excluded — a node always carries one of the three subtypes.
const ASSET_MODULES = [constants.ASSET_HARDWARE, constants.ASSET_SOFTWARE, constants.ASSET_NON_IT]

export function isAssetModuleName(moduleName) {
  return ASSET_MODULES.includes(moduleName)
}

export function isCmdbModuleName(moduleName) {
  return moduleName === constants.CMDB
}

export function isRequestFamily(moduleName) {
  return REQUEST_FAMILY.includes(moduleName)
}

// Symmetric: exact match, or both ends in the request family.
export function areModulesCompatible(moduleName, targetModuleName) {
  if (!moduleName) return false
  if (moduleName === targetModuleName) return true
  return isRequestFamily(moduleName) && isRequestFamily(targetModuleName)
}

// Qualification data is served under `request` for both members of the family.
export function toQualificationModule(moduleName) {
  return moduleName === constants.SERVICE_CATALOG ? constants.REQUEST : moduleName
}

export function hasArrayOutput(node) {
  return (
    (node?.output || {}).isArray === true ||
    ARRAY_OUTPUT_ACTION_KEYS.includes((node?.attributes || {}).nodeActionPropKey)
  )
}
