import Intersection from 'lodash/intersection'
import { useStatusStore } from '@state/status/statusStore'
import Constants from '@constants'

const isQualifiedFieldAvailable = (fields, qualifiedFields) => {
  // Filter out archived fields
  const filteredValues = fields.filter((field) => !field.archived).map((i) => i.key)

  // Check if there are any qualified fields available
  return Intersection(filteredValues, qualifiedFields).length > 0
}

/**
 * Gets status data for a module using Vue 3 Pinia store
 * @param {string} moduleName - The module name
 * @returns {Array} - Array of status objects
 */
const getStatusDataForModule = (moduleName) => {
  const statusStore = useStatusStore()

  // Normalize module name (e.g., SERVICE_CATALOG -> REQUEST)
  const normalizedModule = moduleName === Constants.SERVICE_CATALOG ? Constants.REQUEST : moduleName

  // Use getStatusesByModule getter which returns formatted status data
  return statusStore.getStatusesByModule(normalizedModule) || []
}

/**
 * Checks if the provided change object qualifies as a required note field based on the provided criteria.
 * @param {Object} change - The change object to be checked.
 * @param {Array} noteRequiredFields - The list of required note fields.
 * @param {Object} qualifiedRequiredNoteFields - The qualified required note fields criteria.
 * @param {string} moduleName - The module name for status lookup.
 * @param {Array} [statusData] - Optional status data array. If not provided, will be fetched from store.
 * @returns {boolean} - Returns true if the change qualifies as a required note field, otherwise false.
 */
export const handleCheckRequiredNoteQualified = (
  change,
  noteRequiredFields,
  qualifiedRequiredNoteFields,
  moduleName,
  statusData = null
) => {
  // Field mapping for special fields that need status lookup
  const statusFieldMap = {
    statusId: true,
  }

  // Convert noteRequiredFields to strings
  const notRequiredField = noteRequiredFields.map(String)

  // Find the intersection of noteRequiredFields and keys in change
  const equalFields = Intersection(notRequiredField, Object.keys(change))

  // Get status data if needed and not provided
  let moduleStatusData = statusData
  if (!moduleStatusData && equalFields.some((field) => statusFieldMap[field])) {
    moduleStatusData = getStatusDataForModule(moduleName)
  }

  // Check if all equalFields meet the qualified criteria
  let isQualifiedRequiredNoteField = equalFields.every((field) => {
    // Check if the field is available in the qualified fields
    if (qualifiedRequiredNoteFields[field] && qualifiedRequiredNoteFields[field].length) {
      const isFieldAvailable = statusFieldMap[field]
        ? isQualifiedFieldAvailable(moduleStatusData || [], qualifiedRequiredNoteFields[field])
        : true

      if (isFieldAvailable) {
        // Convert both to strings for comparison
        const qualifiedValues = qualifiedRequiredNoteFields[field].map(String)
        const changeValue = String(change[field])
        return qualifiedValues.indexOf(changeValue) >= 0 // Return true if found
      }
      return true
    }
    return true
  })

  return Boolean(isQualifiedRequiredNoteField)
}
