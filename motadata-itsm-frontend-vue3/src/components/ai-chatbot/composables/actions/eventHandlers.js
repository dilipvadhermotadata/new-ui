/**
 * Agno Event Handlers
 * Handles all SSE events from Agno framework
 * @module ai-chatbot/composables/actions/eventHandlers
 */

import { AgnoEventType, MessageRole, MessageType, StreamingState } from '../../types'
import {
  extractTextContent,
  extractToolCallInfo,
  extractReasoningInfo,
  pendingRequirements,
} from '@data/ai-chat'

/**
 * Create event handlers for Agno SSE events
 * @param {Object} deps - Dependencies
 * @param {Object} deps.chatState - Chat state from useAiChatState
 * @param {Object} deps.toolCalls - Tool calls composable
 * @param {import('vue').Ref} deps.sessionId - Session ID ref
 * @param {import('vue').Ref} deps.currentRunId - Current run ID ref
 */
export function createEventHandlers({ chatState, toolCalls, sessionId, currentRunId }) {
  // Main event dispatcher
  function handleEvent(event) {
    switch (event.type) {
      // Core Events (Agent and Team)
      case AgnoEventType.RUN_STARTED:
      case AgnoEventType.TEAM_RUN_STARTED:
        handleRunStarted(event)
        break
      case AgnoEventType.RUN_CONTENT:
      case AgnoEventType.TEAM_RUN_CONTENT:
        handleRunContent(event)
        break
      case AgnoEventType.RUN_CONTENT_COMPLETED:
        handleRunContentCompleted(event)
        break
      case AgnoEventType.RUN_INTERMEDIATE_CONTENT:
      case AgnoEventType.TEAM_RUN_INTERMEDIATE_CONTENT:
        handleRunIntermediateContent(event)
        break
      case AgnoEventType.RUN_COMPLETED:
      case AgnoEventType.TEAM_RUN_COMPLETED:
        handleRunCompleted(event)
        break
      case AgnoEventType.RUN_ERROR:
      case AgnoEventType.TEAM_RUN_ERROR:
        handleRunError(event)
        break
      case AgnoEventType.RUN_CANCELLED:
      case AgnoEventType.TEAM_RUN_CANCELLED:
        handleRunCancelled(event)
        break

      // Control Flow Events (Agent and Team)
      case AgnoEventType.RUN_PAUSED:
      case AgnoEventType.TEAM_RUN_PAUSED:
        handleRunPaused(event)
        break
      case AgnoEventType.RUN_CONTINUED:
      case AgnoEventType.TEAM_RUN_CONTINUED:
        handleRunContinued(event)
        break

      // Tool Events (Agent and Team)
      case AgnoEventType.TOOL_CALL_STARTED:
      case AgnoEventType.TEAM_TOOL_CALL_STARTED:
        handleToolCallStarted(event)
        break
      case AgnoEventType.TOOL_CALL_COMPLETED:
      case AgnoEventType.TEAM_TOOL_CALL_COMPLETED:
        handleToolCallCompleted(event)
        break

      // Reasoning Events (Agent and Team)
      case AgnoEventType.REASONING_STARTED:
      case AgnoEventType.TEAM_REASONING_STARTED:
        handleReasoningStarted(event)
        break
      case AgnoEventType.REASONING_STEP:
      case AgnoEventType.TEAM_REASONING_STEP:
        handleReasoningStep(event)
        break
      case AgnoEventType.REASONING_COMPLETED:
      case AgnoEventType.TEAM_REASONING_COMPLETED:
        handleReasoningCompleted(event)
        break

      // Memory Events (Agent and Team)
      case AgnoEventType.MEMORY_UPDATE_STARTED:
      case AgnoEventType.MEMORY_UPDATE_COMPLETED:
      case AgnoEventType.TEAM_MEMORY_UPDATE_STARTED:
      case AgnoEventType.TEAM_MEMORY_UPDATE_COMPLETED:
        handleMemoryEvent(event)
        break

      // Session Summary Events (Agent only)
      case AgnoEventType.SESSION_SUMMARY_STARTED:
      case AgnoEventType.SESSION_SUMMARY_COMPLETED:
        handleSessionSummaryEvent(event)
        break

      // Parser/Output Model Events (Team - currently no-op)
      case AgnoEventType.TEAM_PARSER_MODEL_RESPONSE_STARTED:
      case AgnoEventType.TEAM_PARSER_MODEL_RESPONSE_COMPLETED:
      case AgnoEventType.TEAM_OUTPUT_MODEL_RESPONSE_STARTED:
      case AgnoEventType.TEAM_OUTPUT_MODEL_RESPONSE_COMPLETED:
        // Parser/output model events - no action needed for now
        break

      // Custom Events
      case AgnoEventType.CUSTOM:
        handleCustomEvent(event)
        break

      default:
      // Unhandled event type
    }
  }

  function endStream() {
    chatState.abortSSE()
    chatState.resetStreamingState()
  }

  // --- Core Event Handlers ---

  function isSubAgentEvent(event) {
    if (chatState.selectedType.value !== 'team') return false
    const eventAgentId = event.data?.agent_id
    const teamLeadId = chatState.selectedAgentUuid.value
    return !!(eventAgentId && teamLeadId && eventAgentId !== teamLeadId)
  }

  function handleRunStarted(event) {
    chatState.startStreaming()
    if (isSubAgentEvent(event)) return
    if (event.data?.run_id) {
      currentRunId.value = event.data.run_id
    }
    if (event.data?.session_id) {
      sessionId.value = event.data.session_id
    }
  }

  function handleRunContent(event) {
    // In Team Mode, filter out sub-agent content if requested
    // The user wants to see "only team content" (Team Lead's output), not the sub-agent's raw streaming.
    if (isSubAgentEvent(event)) return

    const content = extractTextContent(event)
    if (content) {
      chatState.appendStreamContent(content)
    }
  }

  function handleRunContentCompleted() {
    // Content streaming completed - no action needed
  }

  function handleRunIntermediateContent(event) {
    const content = extractTextContent(event)
    if (content) {
      chatState.appendStreamContent(content)
    }
  }

  function handleRunCompleted(event) {
    // Extract references from event data for citation display
    // Agent events use 'references', Team events may use 'citations'
    const references = event.data?.references || event.data?.citations || []

    // RunCompleted may carry the final, post-output-guardrail content
    // (e.g. PII-masked text where streamed deltas had raw values). Prefer it
    // over the streamed buffer so the committed message matches session resume.
    // Skip in Team Mode sub-runs — those carry the sub-agent's content, which
    // we intentionally hide in favor of the Team Lead's output.
    const isTeamSubRun =
      chatState.selectedType.value === 'team' && event.type === AgnoEventType.RUN_COMPLETED
    // Only apply the full-content override when nothing was committed mid-stream.
    // If a tool call / reasoning step already split off part of the response as a
    // committed message, re-committing the full content here would duplicate that
    // text (e.g. "xyz sentence" shown before a card, then again after). In that
    // case fall back to the streamed buffer (the post-split remainder only).
    const canUseOverride = !isTeamSubRun && !chatState.streamHadPartialCommit.value
    const finalContent = canUseOverride ? event.data?.content : null
    chatState.finishStreaming(references, finalContent)

    if (isTeamSubRun) {
      // Sub-agent finished — keep "Analyzing..." spinner visible while team continues working
      chatState.continueStreamingIndicator()
      return
    }

    toolCalls.resetAllToolCalls()
    endStream()
  }

  function handleRunError(event) {
    // In Team Mode, ignore sub-agent RUN_ERROR — only act on TEAM_RUN_ERROR.
    // A sub-agent failure does not necessarily fail the team; if it does, the
    // team emits its own TEAM_RUN_ERROR. Acting on sub-errors here would
    // corrupt the team's streaming buffer mid-flight.
    if (event.type === AgnoEventType.RUN_ERROR && isSubAgentEvent(event)) return

    // Extract error message - let the UI component handle fallback with translation
    const errorMessage = event.data?.content || event.data?.message || event.data?.error || ''

    // Output-side guardrail (e.g. PII) blocks the response. Backend does not
    // persist the streamed text, so on session resume only the error shows.
    // Mirror that here: discard the partial stream instead of committing it,
    // so the error replaces the streamed content rather than appending to it.
    const isOutputGuardrail =
      event.data?.error_type === 'output_check_error' ||
      event.data?.additional_data?.is_input === false

    if (isOutputGuardrail) {
      chatState.discardStreamingContent()
    } else {
      chatState.finishStreaming()
    }

    // Add error message to chat so user can see it
    chatState.addSystemMessage(errorMessage, {
      type: 'error',
      isError: true,
    })

    // Reset loading states
    toolCalls.resetAllToolCalls()
    endStream()
  }

  function handleRunCancelled(event) {
    chatState.finishStreaming()
    // Use empty string - component will use translation for "Run was cancelled"
    chatState.addSystemMessage('', { type: 'cancelled' })
    toolCalls.resetAllToolCalls()
    endStream()
  }

  // --- Control Flow Event Handlers ---

  function handleRunPaused(event) {
    chatState.finishStreaming()
    toolCalls.resetAllToolCalls()
    currentRunId.value = null
    const requirements = pendingRequirements(event.data?.requirements)
    if (requirements.length > 0) {
      chatState.addMessage(MessageRole.ASSISTANT, '', MessageType.PAUSED_RUN, {
        runId: event.data?.run_id,
        sessionId: event.data?.session_id || sessionId.value,
        agentType: chatState.selectedType.value,
        agentId: event.data?.team_id || event.data?.agent_id,
        requirements,
        decisions: null,
      })
    }
    chatState.pauseStreaming()
  }

  function handleRunContinued() {
    chatState.resumeStreaming()
  }

  // --- Tool Event Handlers ---

  function handleToolCallStarted(event) {
    const toolInfo = extractToolCallInfo(event)
    if (toolInfo) {
      // Save any streaming content gathered so far. If it actually committed a
      // partial, flag the turn so RunCompleted won't re-emit that text via its
      // full-content override (which would duplicate the pre-tool sentence).
      if (chatState.saveStreamingContent()) {
        chatState.streamHadPartialCommit.value = true
      }

      // Skip internal team tools (e.g., delegate_task_to_member) - don't show to user
      if (toolInfo.isTeamInternal) {
        return
      }
      toolCalls.handleToolCallStart(toolInfo)
    }
  }

  function handleToolCallCompleted(event) {
    const toolInfo = extractToolCallInfo(event)
    if (toolInfo) {
      // Skip internal team tools (e.g., delegate_task_to_member) - don't show to user
      if (toolInfo.isTeamInternal) {
        return
      }
      toolCalls.handleToolCallEnd(toolInfo)
    }
  }

  // --- Reasoning Event Handlers ---

  function handleReasoningStarted(event) {
    // A reasoning step also splits the message; flag the turn so the
    // RunCompleted override doesn't duplicate the already-committed text.
    if (chatState.saveStreamingContent()) {
      chatState.streamHadPartialCommit.value = true
    }
    // chatState.addSystemMessage('🤔 Thinking...', { type: 'reasoning_start' })
  }

  function handleReasoningStep(event) {
    const reasoningInfo = extractReasoningInfo(event)
  }

  function handleReasoningCompleted() {
    // Reasoning completed
  }

  // --- Memory Event Handlers ---

  function handleMemoryEvent() {
    // Memory event
  }

  // --- Session Summary Event Handlers ---

  function handleSessionSummaryEvent() {
    // Session summary event
  }

  // --- Custom Event Handler ---

  function handleCustomEvent(event) {
    const eventName = event.data?.name || event.data?.event_name
    if (eventName === 'notification') {
      // Handle notification event
    }
  }

  // --- Error and Completion Handlers ---

  function handleError(error) {
    chatState.setStreamingError(error)
    toolCalls.resetAllToolCalls()
    endStream()
  }

  function handleComplete() {
    if (chatState.streamingState.value === StreamingState.STREAMING) {
      chatState.finishStreaming()
    }
    toolCalls.resetAllToolCalls()
    endStream()
  }

  return {
    handleEvent,
    handleError,
    handleComplete,
  }
}
