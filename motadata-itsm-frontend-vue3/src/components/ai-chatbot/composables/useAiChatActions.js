/**
 * AI Chat Actions Composable
 * Orchestrates sending messages and handling Agno SSE events
 * @see https://docs.agno.com/basics/agents/running-agents#event-types
 * @module ai-chatbot/composables/useAiChatActions
 */

import { ref } from 'vue'
import { MessageType } from '../types'
import { createSSEStream } from '../services/sse-service'
import {
  getAgentRunUrl,
  getTeamRunUrl,
  getRunContinueUrl,
  cancelAgentRunApi,
  cancelTeamRunApi,
} from '../api'
import { getAiStudioToolsSupportedDataApi } from '@/modules/ai-management/ai-management-api'
import { useToolCalls } from './useToolCalls'
import { DEFAULT_AGENT_ID } from '../constants/index'
import { createEventHandlers, createSessionActions } from './actions'

/**
 * Create chat actions that handle message sending and Agno event processing
 * @param {Object} chatState - The main chat state from useAiChatState
 * @param {Object} config - Configuration options
 */
export function useAiChatActions(chatState, config = {}) {
  const {
    apiUrl,
    agentId = null,
    getHeaders = () => ({}),
    getPageContext = () => null,
    getWsSessionId = () => null, // Returns current WebSocket session ID for per-tab routing
    hasLicense = ref(true),
    dismissElicitation = () => false, // UI-only hide of all visible elicitations (no WS call)
  } = config

  // Session management
  const sessionId = ref(null)
  const currentRunId = ref(null)

  // Get the current agent/team ID
  const getCurrentAgentId = () => {
    return chatState.selectedAgentUuid?.value || agentId || DEFAULT_AGENT_ID
  }

  // Get the current selection type
  const getCurrentType = () => {
    return chatState.selectedType?.value || 'team'
  }

  // Compute the API URL based on selection type
  const getRunApiUrl = () => {
    if (apiUrl) return apiUrl
    const currentId = getCurrentAgentId()
    const currentType = getCurrentType()
    return currentType === 'team' ? getTeamRunUrl(currentId) : getAgentRunUrl(currentId)
  }

  // Initialize sub-composables
  const toolCalls = useToolCalls(chatState)

  // Create event handlers
  const { handleEvent, handleError, handleComplete } = createEventHandlers({
    chatState,
    toolCalls,
    sessionId,
    currentRunId,
  })

  // Create session actions
  const {
    loadSessionHistory,
    loadSession,
    listSessions,
    removeSession,
    updateSessionName,
    startNewSession,
  } = createSessionActions({
    chatState,
    sessionId,
    getCurrentType,
    getCurrentAgentId,
    hasLicense,
  })

  // ============================================================================
  // Send Message
  // ============================================================================

  async function sendMessage(content, options = {}) {
    // Check if license is available
    if (!hasLicense.value) {
      return
    }

    if (!content?.trim()) return

    const { files = [] } = options

    skipWaitingRuns()
    currentRunId.value = null
    chatState.addUserMessage(content.trim())
    chatState.error.value = null
    // Fresh turn: clear the mid-stream partial-commit flag so this run decides
    // anew whether the RunCompleted override would duplicate already-shown text.
    chatState.streamHadPartialCommit.value = false
    chatState.startStreaming()

    const pageContext = getPageContext()

    try {
      const controller = createSSEStream({
        url: getRunApiUrl(),
        body: {
          message: content.trim(),
          stream: true,
          session_id: sessionId.value,
          files: files.length > 0 ? files : undefined,
          ...(pageContext ? { context: pageContext } : {}),
        },
        headers: {
          ...getHeaders(),
          // Per-tab routing: route SSE to the originating WebSocket session
          ...(getWsSessionId() ? { 'X-WS-Session-Id': getWsSessionId() } : {}),
        },
        onEvent: handleEvent,
        // A stream that Stop or a newer run replaced can still finish late; it must not end the current one.
        onError: (error) => chatState.isCurrentSSE(controller) && handleError(error),
        onComplete: () => chatState.isCurrentSSE(controller) && handleComplete(),
      })

      chatState.setSSEController(controller)
    } catch (error) {
      handleError(error)
    }
  }

  function skipWaitingRuns() {
    for (const message of chatState.messages.value) {
      if (message.type === MessageType.PAUSED_RUN && !message.metadata?.decisions) {
        chatState.updateMessage(message.id, {
          metadata: { ...message.metadata, decisions: [], skipped: true },
        })
      }
    }
  }

  /**
   * Continue a run that paused for the user: a tool call to confirm, a question, values to fill in, or a
   * question an MCP tool asked while it ran.
   * @param {Object} message - The paused-run message the pause added
   * @param {Array<{id: string, confirmed?: boolean, note?: string, selections?: Object, values?: Object, input_responses?: Object}>} decisions
   *   One per requirement (shapes: motadata-itsm-ai documentation/architecture/chat-pauses-in-the-ui.md §6)
   */
  function continueRun(message, decisions) {
    if (!hasLicense.value) return

    const { runId, sessionId: runSessionId, agentType, agentId } = message.metadata
    chatState.updateMessage(message.id, { metadata: { ...message.metadata, decisions } })
    chatState.error.value = null
    chatState.streamHadPartialCommit.value = false
    chatState.startStreaming()
    currentRunId.value = runId

    // Once the continuation streamed anything the run is no longer paused, so an error must not reopen the card
    // for a second /continue.
    let continued = false
    try {
      const controller = createSSEStream({
        url: getRunContinueUrl(
          agentType || getCurrentType(),
          agentId || getCurrentAgentId(),
          runId
        ),
        body: { stream: true, session_id: runSessionId || sessionId.value, decisions },
        headers: {
          ...getHeaders(),
          ...(getWsSessionId() ? { 'X-WS-Session-Id': getWsSessionId() } : {}),
        },
        onEvent: (event) => {
          continued = true
          handleEvent(event)
        },
        onError: (error) => {
          if (!chatState.isCurrentSSE(controller)) return
          if (!continued) {
            chatState.updateMessage(message.id, {
              metadata: { ...message.metadata, decisions: null },
            })
          }
          handleError(error)
        },
        onComplete: () => chatState.isCurrentSSE(controller) && handleComplete(),
      })

      chatState.setSSEController(controller)
    } catch (error) {
      handleError(error)
    }
  }

  /**
   * Cancel the current run.
   *
   * Important: do NOT abort the SSE stream from the frontend. If we kill the
   * SSE connection right after the cancel POST, FastAPI cancels the streaming
   * generator and agno's _arun_stream receives an asyncio.CancelledError
   * mid-flow. The CancelledError arm in agno's team run wraps the persist
   * call in try/except: pass, so the cancelled run is silently NOT saved
   * to the database. Agent runs hide this because they reach
   * RunCancelledException quickly enough to persist before SSE close, but
   * teams (with sub-agents) lose the race.
   *
   * Backend owns cancel teardown:
   *   POST cancel -> agno.acancel_run + ElicitationService.cancel_pending
   *     -> dispatcher wakes -> tool aborts -> agno emits RunCancelledEvent
   *     -> SSE handleRunCancelled() runs finishStreaming() and the stream
   *        ends naturally on the server side.
   */
  async function cancelRun() {
    if (!hasLicense.value) return
    if (!currentRunId.value) return

    try {
      const currentId = getCurrentAgentId()
      const currentType = getCurrentType()

      if (currentType === 'team') {
        await cancelTeamRunApi(currentId, currentRunId.value)
      } else {
        await cancelAgentRunApi(currentId, currentRunId.value)
      }
      chatState.abortSSE()
    } catch {
      // Silently handle cancel errors
    }
  }

  // ============================================================================
  // Control Methods
  // ============================================================================

  function stopGeneration() {
    // UI hide forms locally (no WS cancel sent - backend owns cancel teardown
    // via cancelRun -> the cancel API + ElicitationService.cancel_pending).
    dismissElicitation()
    cancelRun()
    chatState.finishStreaming()
    chatState.resetStreamingState()
    toolCalls.resetAllToolCalls()
    chatState.abortSSE()
    currentRunId.value = null
  }

  function clearChat() {
    stopGeneration()
    chatState.clearMessages()
    sessionId.value = null
  }

  function setSessionId(id) {
    sessionId.value = id
  }

  // ============================================================================
  // Tool Management
  // ============================================================================

  const availableTools = ref([])

  async function fetchTools() {
    try {
      const data = await getAiStudioToolsSupportedDataApi({
        includeInternal: true,
      })
      if (data?.toolsByModule) {
        // Flatten all tools from all modules into a single array
        availableTools.value = Object.values(data.toolsByModule).flat()
      }
    } catch (e) {
      // Silently handle errors
    }
  }

  return {
    // State
    sessionId,
    currentRunId,
    availableTools,

    // Actions
    sendMessage,
    continueRun,
    stopGeneration,
    clearChat,
    cancelRun,
    setSessionId,
    loadSessionHistory,
    fetchTools,

    // Session management
    loadSession,
    listSessions,
    removeSession,
    updateSessionName,
    startNewSession,

    // Sub-composables
    toolCalls,
  }
}
