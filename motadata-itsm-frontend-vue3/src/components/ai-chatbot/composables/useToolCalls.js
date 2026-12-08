/**
 * Tool Calls Composable
 * Handles Agno ToolCallStarted/ToolCallCompleted events
 * @see https://docs.agno.com/basics/agents/running-agents#tool-events
 * @module ai-chatbot/composables/useToolCalls
 */

import { ref, computed } from 'vue'
import {
  ToolCallStatus,
  ToolType,
  MessageType,
  MessageRole,
  detectToolType,
  isResultError,
} from '../types'
import { useI18n } from '@/composables/useI18n'
import moment from 'moment'

/**
 * Create tool call handling logic
 * @param {Object} chatState - The main chat state from useAiChatState
 */
export function useToolCalls(chatState) {
  const { t } = useI18n()
  const activeToolCalls = ref(new Map())

  // ============================================================================
  // Tool Call Lifecycle (Agno Events)
  // ============================================================================

  /**
   * Handle ToolCallStarted event from Agno
   * @param {Object} toolInfo - Extracted tool call info
   */
  function handleToolCallStart(toolInfo) {
    if (!toolInfo || !toolInfo.toolCallId) return

    // Prevent duplicate processing of the same tool call
    if (activeToolCalls.value.has(toolInfo.toolCallId)) {
      return activeToolCalls.value.get(toolInfo.toolCallId)
    }

    const toolCall = {
      id: toolInfo.toolCallId,
      name: toolInfo.name,
      type: detectToolType(toolInfo.name),
      status: ToolCallStatus.RUNNING,
      args: toolInfo.args || {},
      result: null,
      startTime: moment().valueOf(),
      endTime: null,
    }

    activeToolCalls.value.set(toolInfo.toolCallId, toolCall)

    // Add a tool call message to show in chat (only one message per tool call)
    // FIX: Handle missing translation key for 'calling_tool'
    let messageContent = t('calling_tool', { toolName: toolInfo.name })
    if (
      messageContent === 'calling_tool' ||
      messageContent === 'Tool' ||
      messageContent === 'calling_tool'
    ) {
      messageContent = toolInfo.name
    }

    const toolMessage = chatState.addMessage(
      MessageRole.ASSISTANT,
      messageContent,
      MessageType.TOOL_CALL,
      {
        toolCallId: toolInfo.toolCallId,
        toolName: toolInfo.name,
        toolType: toolCall.type, // Include toolType for proper renderer selection
        toolArgs: toolInfo.args,
        status: ToolCallStatus.RUNNING,
        confirmed: toolInfo.confirmed ?? null,
        startTime: toolCall.startTime,
      }
    )

    // FIX: Move tool call to start of chat block (before any preceding text)
    // Get the sequence of messages
    const allMessages = chatState.messages.value
    const toolMsgIndex = allMessages.findIndex((m) => m.id === toolMessage.id)

    // Check if there is a preceding message
    if (toolMsgIndex > 0) {
      const prevMsg = allMessages[toolMsgIndex - 1]

      // If previous message is Assistant Text, swap orders to hoist tool call
      if (prevMsg.role === MessageRole.ASSISTANT && prevMsg.type === MessageType.TEXT) {
        const toolOrder = toolMessage.order
        const prevOrder = prevMsg.order

        // Swap orders
        chatState.updateMessage(toolMessage.id, { order: prevOrder })
        chatState.updateMessage(prevMsg.id, { order: toolOrder })
      }
    }

    return toolCall
  }

  // isMcpToolError is now imported from ../types as isResultError

  /**
   * Handle ToolCallCompleted event from Agno
   * In Agno, ToolCallCompleted includes the result
   * @param {Object} toolInfo - Extracted tool call info with result
   */
  function handleToolCallEnd(toolInfo) {
    if (!toolInfo || !toolInfo.toolCallId) {
      return
    }

    // Check if this is an MCP tool error
    const hasError = isResultError(toolInfo.result)
    const finalStatus = hasError ? ToolCallStatus.FAILED : ToolCallStatus.COMPLETED

    let toolCall = activeToolCalls.value.get(toolInfo.toolCallId)

    // If tool call not found in activeToolCalls, create a synthetic one from the info
    // This can happen if ToolCallStarted wasn't received or IDs don't match
    if (!toolCall) {
      toolCall = {
        id: toolInfo.toolCallId,
        name: toolInfo.name,
        type: detectToolType(toolInfo.name),
        status: finalStatus,
        args: toolInfo.args || {},
        result: toolInfo.result,
        error: hasError ? toolInfo.result : null,
        startTime: moment().valueOf(),
        endTime: moment().valueOf(),
      }
    } else {
      toolCall.status = finalStatus
      toolCall.result = toolInfo.result
      toolCall.error = hasError ? toolInfo.result : null
      toolCall.endTime = moment().valueOf()
    }

    // Update the existing tool call message status
    for (const toolMessage of chatState.messages.value.filter(
      (m) => m.type === MessageType.TOOL_CALL && m.metadata?.toolCallId === toolInfo.toolCallId
    )) {
      chatState.updateMessage(toolMessage.id, {
        metadata: {
          ...toolMessage.metadata,
          status: finalStatus,
          error: hasError ? toolInfo.result : null,
          endTime: moment().valueOf(),
        },
      })
    }

    // Add a separate TOOL_RESULT message with the result
    // Always show for errors, or for specific tool types that need to render cards
    const toolTypesWithCards = [
      ToolType.CREATE_INCIDENT,
      ToolType.UPDATE_INCIDENT,
      ToolType.CREATE_TICKET,
      ToolType.UPDATE_TICKET,
      ToolType.CREATE_SERVICE_REQUEST,
      ToolType.UPDATE_SERVICE_REQUEST,
      ToolType.CREATE_TASK,
      ToolType.UPDATE_TASK,
    ]

    const shouldShowResult =
      hasError || // Always show errors
      (toolInfo.result && toolTypesWithCards.includes(toolCall.type))

    if (shouldShowResult) {
      addToolResultMessage(toolCall)
    }

    // Remove from active tool calls (important to prevent duplicate rendering)
    activeToolCalls.value.delete(toolInfo.toolCallId)

    // Also remove from chatState.currentToolCalls if it exists
    const idx = chatState.currentToolCalls.value.findIndex((tc) => tc.id === toolInfo.toolCallId)
    if (idx !== -1) {
      chatState.currentToolCalls.value.splice(idx, 1)
    }

    return toolCall
  }

  function addToolResultMessage(toolCall) {
    const resultContent = formatToolResult(toolCall)
    if (resultContent) {
      chatState.addMessage(MessageRole.TOOL, resultContent, MessageType.TOOL_RESULT, {
        toolCallId: toolCall.id,
        toolName: toolCall.name,
        toolType: toolCall.type,
        result: toolCall.result,
      })
    }
  }

  function formatToolResult(toolCall) {
    const { type, result, name } = toolCall

    // Format based on tool type
    switch (type) {
      case ToolType.SEARCH:
        return formatSearchResult(result)
      case ToolType.CREATE_TICKET:
      case ToolType.UPDATE_TICKET:
      case ToolType.CREATE_INCIDENT:
      case ToolType.UPDATE_INCIDENT:
      case ToolType.CREATE_SERVICE_REQUEST:
      case ToolType.UPDATE_SERVICE_REQUEST:
        return formatTicketCreated(result)
      case ToolType.KNOWLEDGE_LOOKUP:
        return formatKnowledgeResult(result)
      default:
        return typeof result === 'string' ? result : JSON.stringify(result, null, 2)
    }
  }

  function formatSearchResult(result) {
    if (!result) return null
    if (Array.isArray(result)) {
      return t('found_results', { count: result.length })
    }
    return result.message || JSON.stringify(result)
  }

  function formatTicketCreated(result) {
    if (!result) return null
    const name = result.name || result.id || t('success')
    return t('ticket_created', { name })
  }

  function formatKnowledgeResult(result) {
    if (!result) return null
    if (result.articles) {
      return t('found_knowledge_articles', { count: result.articles.length })
    }
    return result.content || JSON.stringify(result)
  }

  // ============================================================================
  // Computed
  // ============================================================================

  const hasActiveToolCalls = computed(() => activeToolCalls.value.size > 0)

  const activeToolCallsList = computed(() => Array.from(activeToolCalls.value.values()))

  /**
   * Reset all active tool calls (mark them as completed and clear)
   * Called when streaming ends to ensure no stuck loading states
   */
  function resetAllToolCalls() {
    // Update all pending tool call messages to completed status
    for (const toolMessage of chatState.messages.value.filter(
      (m) => m.type === MessageType.TOOL_CALL && m.metadata?.status === ToolCallStatus.RUNNING
    )) {
      chatState.updateMessage(toolMessage.id, {
        metadata: {
          ...toolMessage.metadata,
          status: ToolCallStatus.COMPLETED,
          endTime: moment().valueOf(),
        },
      })
    }
    // Clear all active tool calls
    activeToolCalls.value.clear()
    chatState.currentToolCalls.value = []
  }

  return {
    activeToolCalls,
    hasActiveToolCalls,
    activeToolCallsList,
    handleToolCallStart,
    handleToolCallEnd,
    resetAllToolCalls,
  }
}
