/**
 * Session Actions
 * Handles session CRUD operations for AI chat
 * @module ai-chatbot/composables/actions/sessionActions
 */

import { getSessionsApi, getSessionRunsApi, deleteSessionApi, renameSessionApi } from '../../api'
import { transformSessionRuns, transformSessionList, getSessionIdFromRuns } from '@data/ai-chat'
import { createInitSender } from '../../utils/websocket-helpers'

/**
 * Create session management actions
 * @param {Object} deps - Dependencies
 * @param {Object} deps.chatState - Chat state from useAiChatState
 * @param {import('vue').Ref} deps.sessionId - Session ID ref
 * @param {Function} deps.getCurrentType - Gets current type ('agent' or 'team')
 * @param {Function} deps.getCurrentAgentId - Gets current agent/team ID
 * @param {import('vue').Ref} deps.hasLicense - License availability ref
 * @param {Object} deps.aiChat - AI Chat instance (optional, for WebSocket init)
 * @param {Function} deps.getIsPortal - Function that returns portal login status (optional)
 */
export function createSessionActions({
  chatState,
  sessionId,
  getCurrentType,
  getCurrentAgentId,
  hasLicense,
  aiChat,
  getIsPortal,
}) {
  // Create sendInitIfNeeded function if dependencies are provided
  const sendInitIfNeeded =
    aiChat && getIsPortal ? createInitSender({ aiChat, getIsPortal }) : () => Promise.resolve(false)

  /**
   * Load session history from API response (runs format)
   */
  async function loadSessionHistory(sessionRuns) {
    if (!sessionRuns || !Array.isArray(sessionRuns) || sessionRuns.length === 0) {
      return
    }

    try {
      const historyMessages = transformSessionRuns(sessionRuns)
      chatState.loadSessionMessages(historyMessages)

      const restoredSessionId = getSessionIdFromRuns(sessionRuns)
      if (restoredSessionId) {
        sessionId.value = restoredSessionId
      }
    } catch {
      // Failed to load session history
    }
  }

  /**
   * Load a session by ID from the API.
   * @param {string} targetSessionId
   * @param {string} [typeOverride] - 'agent' or 'team'. Falls back to getCurrentType() when omitted.
   */
  async function loadSession(targetSessionId, typeOverride = null) {
    // Check if license is available
    if (!hasLicense?.value) {
      return null
    }

    if (!targetSessionId) {
      return null
    }

    try {
      const runsResponse = await getSessionRunsApi(targetSessionId, {
        type: typeOverride || getCurrentType(),
      })

      const runs = Array.isArray(runsResponse)
        ? runsResponse
        : runsResponse?.data || runsResponse?.runs || []

      if (!runs || runs.length === 0) {
        chatState.clearMessages()
        sessionId.value = targetSessionId

        // Send init to ensure MCP tools are cached for current agent/team
        await sendInitIfNeeded()

        return { session_id: targetSessionId }
      }

      chatState.clearMessages()
      sessionId.value = targetSessionId

      const historyMessages = transformSessionRuns(runs)
      chatState.loadSessionMessages(historyMessages)

      // Send init to ensure MCP tools are cached for current agent/team
      await sendInitIfNeeded()

      return { session_id: targetSessionId, runs }
    } catch {
      return null
    }
  }

  /**
   * Get unified list of sessions from API (all agents and teams).
   */
  async function listSessions(options = {}) {
    // Check if license is available
    if (!hasLicense?.value) {
      return { items: [], total: 0, page: 1, limit: 20 }
    }

    try {
      const response = await getSessionsApi({
        ...options,
      })
      return transformSessionList(response)
    } catch {
      return { items: [], total: 0, page: 1, limit: 20 }
    }
  }

  /**
   * Delete a session by ID
   */
  async function removeSession(targetSessionId) {
    // Check if license is available
    if (!hasLicense?.value) return false

    if (!targetSessionId) return false

    try {
      await deleteSessionApi(targetSessionId)

      if (sessionId.value === targetSessionId) {
        sessionId.value = null
        chatState.clearMessages()
      }

      return true
    } catch {
      return false
    }
  }

  /**
   * Rename a session
   */
  async function updateSessionName(targetSessionId, newName) {
    // Check if license is available
    if (!hasLicense?.value) return null

    if (!targetSessionId || !newName) return null

    try {
      const updated = await renameSessionApi(targetSessionId, newName, {
        type: getCurrentType(),
      })
      return updated
    } catch {
      return null
    }
  }

  /**
   * Start a new chat session (clears current session)
   */
  function startNewSession() {
    sessionId.value = null
    chatState.clearMessages()
    chatState.abortSSE()
    chatState.resetStreamingState()
  }

  return {
    loadSessionHistory,
    loadSession,
    listSessions,
    removeSession,
    updateSessionName,
    startNewSession,
  }
}
