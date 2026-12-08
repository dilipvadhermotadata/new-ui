/**
 * AI Chatbot Tool Result Parser Utilities
 * Common functions for parsing and extracting data from tool call results
 * @module ai-chatbot/utils/result-parser
 */

/**
 * Parse tool call result - handles both string and object formats
 * @param {Object|String} result - The tool call result
 * @param {Object} fallback - Fallback object if parsing fails
 * @returns {Object} Parsed result object
 */
export function parseToolResult(result, fallback = {}) {
  if (!result) return fallback

  if (typeof result === 'string') {
    try {
      return JSON.parse(result)
    } catch {
      // If it's a plain string (like a subject), wrap it in subject field
      return { subject: result }
    }
  }

  return result
}

/**
 * Extract numeric ID from display ID string
 * @param {String} displayId - Display ID like "INC-17" or "TA-14"
 * @returns {String|null} Numeric ID portion or null
 * @example
 * extractNumericId('INC-17') // returns '17'
 * extractNumericId('TA-14') // returns '14'
 */
export function extractNumericId(displayId) {
  if (!displayId) return null

  const idParts = displayId.split('-')
  if (idParts.length > 1) {
    return idParts[1]
  }

  return null
}

/**
 * Extract ID from URL path
 * @param {String} url - URL like "/my-tasks/14" or "/t/request/17"
 * @returns {String|null} Numeric ID from URL or null
 * @example
 * extractIdFromUrl('/my-tasks/14') // returns '14'
 * extractIdFromUrl('/t/request/17') // returns '17'
 */
export function extractIdFromUrl(url) {
  if (!url) return null

  const urlParts = url.split('/')
  const lastPart = urlParts[urlParts.length - 1]

  if (lastPart && !isNaN(lastPart)) {
    return lastPart
  }

  return null
}

/**
 * Get record ID from either URL or display ID
 * Tries URL first, then falls back to display ID extraction
 * @param {String} url - Record URL
 * @param {String} displayId - Display ID like "INC-17"
 * @returns {String|null} Extracted ID or null
 */
export function getRecordId(url, displayId) {
  // Try to extract from URL first
  const urlId = extractIdFromUrl(url)
  if (urlId) return urlId

  // Fallback to display ID
  return extractNumericId(displayId)
}

/**
 * Safe JSON stringify with fallback
 * @param {*} value - Value to stringify
 * @param {Number} space - Number of spaces for indentation
 * @returns {String} JSON string or empty string if fails
 */
export function safeStringify(value, space = 2) {
  try {
    return JSON.stringify(value, null, space)
  } catch {
    return String(value)
  }
}

/**
 * Safe JSON parse with fallback
 * @param {String} value - JSON string to parse
 * @param {*} fallback - Fallback value if parsing fails
 * @returns {*} Parsed value or fallback
 */
export function safeParse(value, fallback = null) {
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}
