/**
 * Page Context Composable for AI Chatbot
 * Manages the current page context (module, record ID, subject, etc.)
 * that can be passed to the AI for contextual assistance.
 *
 * @module ai-chatbot/composables/usePageContext
 *
 * @example
 * // In a detail page component:
 * import { usePageContext } from '@/components/ai-chatbot'
 *
 * const { setPageContext, clearPageContext } = usePageContext()
 *
 * onMounted(() => {
 *   setPageContext({
 *     moduleName: 'request',
 *     id: 12345,
 *     subject: 'Network Issue',
 *     additionalData: { priority: 'High', status: 'Open' }
 *   })
 * })
 *
 * onUnmounted(() => {
 *   clearPageContext()
 * })
 */

import { ref, readonly, computed } from 'vue'

/**
 * @typedef {Object} PageContext
 * @property {string|null} moduleName - Current module name (e.g., 'request', 'problem', 'change', 'asset')
 * @property {string|number|null} id - Current record ID
 * @property {string|null} serviceCatalogId - Service catalog ID of the current record
 * @property {string|null} requestType - Type of request (incident, service_request)
 * @property {Object} additionalData - Any additional contextual data (priority, status, requester, etc.)
 * @property {string|null} routeName - Current route name
 * @property {string|null} routePath - Current route path
 */

// Global reactive state for page context
const pageContext = ref({
  moduleName: null,
  id: null,
  subject: null,
  description: null,
  serviceCatalogId: null,
  requestType: null,
  assetType: null,
  assetTypeId: null,
  ciType: null,
  ciTypeId: null,
  additionalData: {},
  routeName: null,
  routePath: null,
})

/**
 * Composable for managing page context for AI chatbot
 * @returns {Object} Page context state and methods
 */
export function usePageContext() {
  /**
   * Set the current page context
   * @param {Partial<PageContext>} context - Page context to set
   */
  function setPageContext(context) {
    pageContext.value = {
      ...pageContext.value,
      ...context,
      // Ensure additionalData is merged, not replaced
      additionalData: {
        ...pageContext.value.additionalData,
        ...(context.additionalData || {}),
      },
    }
  }

  /**
   * Update specific fields in the page context
   * @param {Partial<PageContext>} updates - Fields to update
   */
  function updatePageContext(updates) {
    setPageContext(updates)
  }

  /**
   * Clear the page context (call when navigating away from a detail page)
   */
  function clearPageContext() {
    pageContext.value = {
      moduleName: null,
      description: null,
      serviceCatalogId: null,
      requestType: null,
      assetType: null,
      assetTypeId: null,
      ciType: null,
      ciTypeId: null,
      additionalData: {},
      routeName: null,
      routePath: null,
    }
  }

  /**
   * Set route information (usually called from router navigation guard)
   * @param {Object} route - Vue Router route object
   */
  function setRouteContext(route) {
    pageContext.value.routeName = route.name || null
    pageContext.value.routePath = route.path || null
  }

  /**
   * Check if we have meaningful page context
   */
  const hasContext = computed(() => {
    return !!(pageContext.value.moduleName || pageContext.value.id || pageContext.value.subject)
  })

  /**
   * Get a formatted context string for display or sending to AI
   */
  const contextSummary = computed(() => {
    if (!hasContext.value) return null

    const parts = []
    if (pageContext.value.moduleName) {
      parts.push(`Module: ${pageContext.value.moduleName}`)
    }
    if (pageContext.value.id) {
      parts.push(`ID: ${pageContext.value.id}`)
    }
    if (pageContext.value.subject) {
      parts.push(`Subject: ${pageContext.value.subject}`)
    }
    return parts.join(' | ')
  })

  /**
   * Get the context in a format suitable for API calls.
   * Only includes fields that were explicitly set (non-null, non-undefined).
   */
  const contextForApi = computed(() => {
    if (!hasContext.value) return null

    const raw = {
      module_name: pageContext.value.moduleName,
      id: pageContext.value.id,
      serviceCatalogId: pageContext.value.serviceCatalogId,
      requestType: pageContext.value.requestType,
      assetType: pageContext.value.assetType,
      assetTypeId: pageContext.value.assetTypeId,
      ciType: pageContext.value.ciType,
      ciTypeId: pageContext.value.ciTypeId,
      ...pageContext.value.additionalData,
    }

    // Filter out null/undefined values so only explicitly set fields are sent
    // e.g. if get description as null, it will remove it from the object
    return Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== null && v !== undefined))
  })

  return {
    // State (readonly to prevent external mutation)
    pageContext: readonly(pageContext),

    // Computed
    hasContext,
    contextSummary,
    contextForApi,

    // Methods
    setPageContext,
    updatePageContext,
    clearPageContext,
    setRouteContext,
  }
}

// Export singleton getters for use in non-component contexts
export function getPageContext() {
  return pageContext.value
}
