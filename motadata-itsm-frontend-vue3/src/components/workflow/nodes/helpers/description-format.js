// Shared helpers for formatting workflow descriptions (references and expressions)
// Keep these helpers UI-agnostic; components pass i18n labels and canvas nodes.

/**
 * Remove array indexing ([0]) from reference paths for display purposes
 * Example: "node-trigger-123.categoryId.[0].name" -> "node-trigger-123.categoryId.name"
 * @param {string} referencePath - The reference path that may contain array indexing
 * @returns {string} Clean reference path without array indexing
 */
export function removeArrayIndexingForDisplay(referencePath) {
  if (!referencePath || typeof referencePath !== 'string') return referencePath
  // Remove indexing tokens like [0] directly attached to keys
  // Examples: "categoryId[0]" -> "categoryId"
  return referencePath.replace(/\[0\]/g, '')
}

/**
 * Build a user-friendly label for a reference value.
 * Example input: "$.ReferenceValueRest.{{node-trigger-123.departmentId.name}}"
 * Output:       "Reference (Trigger > departmentId > name)" (using node titles)
 * @param {string} referenceValue
 * @param {Object} options
 * @param {Array<Object>} [options.allNodes] - Canvas nodes with nodeIdentifier and title
 * @param {string} [options.label] - Localized label, e.g., $tc('reference')
 * @returns {string}
 */
export function formatReferenceForDescription(
  referenceValue,
  { allNodes = [], label = 'Reference' } = {}
) {
  if (!referenceValue || typeof referenceValue !== 'string') return label
  try {
    const match = String(referenceValue).match(/\$\.ReferenceValueRest\.\{\{([^}]+)\}\}/)
    const rawPath = match ? match[1] : String(referenceValue)
    const path = removeArrayIndexingForDisplay(rawPath) // Remove array indexing for display
    const parts = path.split('.')
    if (!parts.length) return label
    const nodeId = parts[0]
    const node = (allNodes || []).find((n) => n && n.nodeIdentifier === nodeId)
    const displayParts = [...parts]
    if (node && node.title) displayParts[0] = node.title
    return `${label} (${displayParts.join(' > ')})`
  } catch (e) {
    return label
  }
}

/**
 * Convert backend expression string to display format by resolving reference tokens
 * like #{{$.ReferenceValueRest.{{node-trigger-...field}}}} to Module.field
 * Returns only the display expression string without the "Expression (.. )" wrapper.
 * @param {string} expression
 * @param {Object} options
 * @param {Array<Object>} [options.allNodes]
 * @returns {string}
 */
export function convertExpressionToDisplay(expression, { allNodes = [] } = {}) {
  if (!expression) return ''
  try {
    let clean = expression.replace(/\\"/g, '"')
    return clean.replace(/#\{\{\$\.ReferenceValueRest\.\{\{([^}]+)\}\}\}\}/g, (_, content) => {
      const cleanContent = removeArrayIndexingForDisplay(content) // Remove array indexing for display
      const parts = cleanContent.split('.')
      if (parts.length >= 2) {
        const nodeId = parts[0]
        const rest = parts.slice(1)
        const node = (allNodes || []).find((n) => n && n.nodeIdentifier === nodeId)
        const moduleName = (node && node.title) || nodeId
        return `${moduleName} > ${rest.join(' > ')}`
      }
      return cleanContent
    })
  } catch (e) {
    return ''
  }
}
