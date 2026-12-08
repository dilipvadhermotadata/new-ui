/**
 * AI WebSocket Composable
 * Manages WebSocket connection for elicitation in the AI chatbot
 * @module ai-chatbot/composables/useAiWebSocket
 */

import { ref, computed, onUnmounted, watch } from 'vue'
import { getAiWebSocket, ConnectionState, MessageType } from '../services/websocket-service'
import moment from 'moment'

/**
 * Composable for managing AI WebSocket connection and elicitation handling
 * @param {Object} options - Configuration options
 * @returns {Object} WebSocket manager with state and methods
 */
export function useAiWebSocket(options = {}) {
  // Use Singleton WebSocket instance
  const ws = getAiWebSocket(options)

  // Elicitation state
  const currentElicitation = ref(null)
  const pendingElicitations = ref([])
  const elicitationHistory = ref([])
  const showElicitationModal = ref(false)

  // Computed states
  const isConnected = computed(() => ws.connectionState.value === ConnectionState.CONNECTED)
  const isConnecting = computed(
    () =>
      ws.connectionState.value === ConnectionState.CONNECTING ||
      ws.connectionState.value === ConnectionState.RECONNECTING
  )
  const hasActiveElicitation = computed(() => currentElicitation.value !== null)
  const pendingCount = computed(() => pendingElicitations.value.length)

  /**
   * Handle incoming WebSocket messages
   */
  function handleMessage(message) {
    switch (message.type) {
      case MessageType.ELICITATION_REQUEST:
        handleElicitationRequest(message)
        break
      case 'response_acknowledged':
        break
      case 'pong':
        // Keep-alive pong received
        break
      default:
      // Unknown message type
    }
  }

  /**
   * Handle elicitation request from the server.
   * Defensive against malformed frames: a missing `request` payload or
   * `requestId` would otherwise throw inside the websocket handler dispatcher
   * and kill every other handler registered for the channel.
   */
  function handleElicitationRequest(message = {}) {
    const request = message.request || {}

    if (!message.requestId) {
      return
    }

    const elicitation = {
      id: message.requestId,
      message: request.message ?? '',
      schema: request.schema || {},
      userId: request.user_id ?? null,
      sessionId: request.session_id ?? null,
      createdAt: request.created_at ?? null,
      timeoutAt: request.timeout_at ?? null,
      receivedAt: moment().valueOf(),
      status: 'pending',
    }

    // Add to pending list
    pendingElicitations.value.push(elicitation)

    // Set as current if no other request is being handled
    if (!currentElicitation.value) {
      currentElicitation.value = elicitation
      showElicitationModal.value = true
    }

    // Add to history
    elicitationHistory.value.push({ ...elicitation })
  }

  /**
   * Respond to an elicitation
   * @param {string} requestId - The elicitation request ID
   * @param {'accept' | 'decline' | 'cancel'} action - The action to take
   * @param {Object} content - The response content (for accept action)
   */
  function respond(requestId, action, content = {}) {
    const success = ws.sendElicitationResponse(
      requestId,
      action,
      action === 'accept' ? content : undefined
    )

    if (success) {
      // Update status in history
      updateElicitationStatus(
        requestId,
        action === 'accept' ? 'accepted' : action === 'decline' ? 'declined' : 'cancelled'
      )

      // Remove from pending
      pendingElicitations.value = pendingElicitations.value.filter((e) => e.id !== requestId)

      // If this was the current elicitation, move to next or clear
      if (currentElicitation.value?.id === requestId) {
        const next = pendingElicitations.value[0] || null
        currentElicitation.value = next
        showElicitationModal.value = !!next
      }
    }

    return success
  }

  /**
   * Accept an elicitation with content
   */
  function acceptElicitation(content = {}) {
    if (!currentElicitation.value) {
      return false
    }
    return respond(currentElicitation.value.id, 'accept', content)
  }

  /**
   * Decline an elicitation
   */
  function declineElicitation() {
    if (!currentElicitation.value) {
      return false
    }
    return respond(currentElicitation.value.id, 'decline')
  }

  /**
   * Cancel an elicitation
   */
  function cancelElicitation() {
    if (!currentElicitation.value) {
      return false
    }
    return respond(currentElicitation.value.id, 'cancel')
  }

  /**
   * Dismiss the elicitation modal without responding
   */
  function dismissModal() {
    showElicitationModal.value = false
  }

  /**
   * UI-only dismiss of every visible/pending elicitation. Does NOT send any
   * elicitation_response over the WebSocket. Use this when the user presses
   * the Stop button — the run cancel API on the backend handles the actual
   * teardown of the in-flight elicit (see ElicitationService.cancel_pending).
   */
  function dismissAllElicitations() {
    for (const e of pendingElicitations.value) {
      updateElicitationStatus(e.id, 'dismissed')
    }
    pendingElicitations.value = []
    currentElicitation.value = null
    showElicitationModal.value = false
  }

  /**
   * Update elicitation status in history
   */
  function updateElicitationStatus(requestId, status) {
    const idx = elicitationHistory.value.findIndex((e) => e.id === requestId)
    if (idx !== -1) {
      elicitationHistory.value[idx].status = status
      elicitationHistory.value[idx].respondedAt = moment().valueOf()
    }
  }

  /**
   * Connect to the WebSocket (call on page load)
   */
  async function connect() {
    ws.onMessage(handleMessage)
    return ws.connect()
  }

  /**
   * Subscribe to elicitation topics (call when chat opens)
   */
  function subscribeToElicitation() {
    ws.subscribeToElicitation()
  }

  /**
   * Clear elicitation state without unsubscribing (call on new session)
   */
  function clearElicitation() {
    currentElicitation.value = null
    pendingElicitations.value = []
    showElicitationModal.value = false
  }

  /**
   * Unsubscribe from elicitation topics (call when chat closes)
   */
  function unsubscribeFromElicitation() {
    ws.unsubscribeFromElicitation()
    currentElicitation.value = null
    pendingElicitations.value = []
    showElicitationModal.value = false
  }

  /**
   * Disconnect from the WebSocket
   */
  function disconnect() {
    ws.disconnect()
    currentElicitation.value = null
    pendingElicitations.value = []
    showElicitationModal.value = false
  }

  // Cleanup on unmount
  onUnmounted(() => {
    // Do not disconnect the socket as it is shared
    unsubscribeFromElicitation()
  })

  /**
   * Send agent/team selection to backend (call on selection change)
   * @param {string} uuid - Agent or team UUID
   * @param {string} model - 'agent' or 'team'
   * @param {boolean} isCportal - true for customer portal, false for technician portal
   */
  function sendAgentSelection(uuid, model, isCportal = false) {
    return ws.sendAgentSelection(uuid, model, isCportal)
  }

  return {
    // Connection state
    connectionState: ws.connectionState,
    isConnected,
    isConnecting,
    lastError: ws.lastError,
    // Agent init readiness: null=pending, true=ready, false=failed
    agentInitReady: ws.agentInitReady,

    // Server-assigned WebSocket session ID
    wsSessionId: ws.wsSessionId,

    // Elicitation state
    currentElicitation,
    pendingElicitations,
    pendingCount,
    elicitationHistory,
    hasActiveElicitation,
    showElicitationModal,

    // Methods
    clearElicitation,
    connect,
    disconnect,
    subscribeToElicitation,
    unsubscribeFromElicitation,
    sendAgentSelection,
    respond,
    acceptElicitation,
    declineElicitation,
    cancelElicitation,
    dismissModal,
    dismissAllElicitations,
  }
}
