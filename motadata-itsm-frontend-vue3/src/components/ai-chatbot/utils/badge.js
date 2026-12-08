/**
 * Generate badge inline styles with consistent styling using CSS variables
 * @param {string} colorVar - CSS variable name (e.g., "--secondary-red")
 * @returns {Object} Inline style object for badge styling
 */
export function getBadgeStyle(colorVar) {
  return {
    backgroundColor: `color-mix(in srgb, var(${colorVar}) 12%, transparent)`,
    color: `var(${colorVar})`,
    border: `1px solid color-mix(in srgb, var(${colorVar}) 20%, transparent)`,
  }
}

/**
 * Get priority badge style based on priority value
 * @param {string} priority - Priority value (e.g., "High", "Critical")
 * @returns {Object} Inline style object
 */
export function getPriorityBadgeStyle(priority) {
  if (!priority) return getBadgeStyle('--primary')

  const p = priority.toLowerCase()
  const priorityMap = {
    critical: '--secondary-red',
    urgent: '--secondary-red',
    high: '--secondary-yellow',
    medium: '--primary',
    low: '--primary',
  }

  // Find matching priority
  const colorVar = Object.keys(priorityMap).find((key) => p.includes(key))
  return getBadgeStyle(priorityMap[colorVar] || '--primary')
}

/**
 * Get status badge style based on status value
 * @param {string} status - Status value (e.g., "Open", "In Progress")
 * @param {string} type - Type of status ('ticket' or 'task')
 * @returns {Object} Inline style object
 */
export function getStatusBadgeStyle(status, type = 'ticket') {
  if (!status) return getBadgeStyle('--primary')

  const s = status.toLowerCase()

  const ticketStatusMap = {
    open: '--secondary-green',
    new: '--secondary-green',
    progress: '--secondary-yellow',
    pending: '--secondary-yellow',
    resolved: '--neutral-regular',
    closed: '--neutral-regular',
  }

  const taskStatusMap = {
    'not started': '--neutral-regular',
    new: '--neutral-regular',
    progress: '--secondary-yellow',
    'in progress': '--secondary-yellow',
    completed: '--secondary-green',
    done: '--secondary-green',
  }

  const statusMap = type === 'task' ? taskStatusMap : ticketStatusMap

  // Find matching status
  const colorVar = Object.keys(statusMap).find((key) => s.includes(key))
  return getBadgeStyle(statusMap[colorVar] || '--primary')
}
