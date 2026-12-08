/**
 * AI Chatbot State Composable
 * Central state management for the AI chatbot using provide/inject pattern
 * @module ai-chatbot/composables/useAiChatState
 */

import { ref, reactive, computed, readonly, watch } from 'vue'
import {
  MessageRole,
  MessageType,
  StreamingState,
  ToolCallStatus,
  createMessage,
  createToolCall,
} from '../types'
import { useAiPanelMode } from './useAiPanelMode'
import moment from 'moment'

/**
 * Create the AI Chat state
 * This is the main state factory used by the provider
 */
export function createAiChatState() {
  // ============================================================================
  // Core State
  // ============================================================================

  const messages = ref([])
  const streamingState = ref(StreamingState.IDLE)
  const currentStreamingMessage = ref(null)
  const currentToolCalls = ref([])
  const error = ref(null)

  // True once the current turn has committed a mid-stream partial message
  // (e.g. a tool call / reasoning step split the response). When set, the
  // RunCompleted full-content override must NOT be re-committed, otherwise the
  // pre-split text gets duplicated (committed once as the partial, again as the
  // full final content). Reset at the start of each user turn (sendMessage).
  const streamHadPartialCommit = ref(false)

  // Message order counter - ensures messages are displayed in insertion order
  let messageOrderCounter = 0

  // Global panel mode state (for use outside provider)
  const globalPanelMode = useAiPanelMode()

  // TFS-42935 L1: chat window state. Seeded from global so a header click made before this
  // lazy chunk mounted isn't overwritten by the immediate sync watch below.
  const isOpen = ref(globalPanelMode.isOpen.value)
  const isMinimized = ref(false)
  const isPanelMode = ref(true) // Panel mode (attached to right side) vs Float mode - default to panel
  const position = reactive({ x: null, y: null }) // For floating button

  // Sync local state TO global state
  watch(
    isOpen,
    (value) => {
      globalPanelMode.setIsOpen(value)
    },
    { immediate: true }
  )

  watch(
    isPanelMode,
    (value) => {
      globalPanelMode.setIsPanelMode(value)
    },
    { immediate: true }
  )

  // Sync global state TO local state (for header toggle)
  watch(
    () => globalPanelMode.isOpen.value,
    (value) => {
      if (isOpen.value !== value) {
        isOpen.value = value
      }
    }
  )

  // Selected AI agent/team (uuid) and type ('agent' or 'team')
  const selectedAgentUuid = ref(null)
  const selectedType = ref('team') // 'agent' or 'team'
  const selectedAgent = ref(null) // Full agent/team object with welcomeMessage, suggestedActions, etc.

  // SSE controller reference
  let sseController = null

  // ============================================================================
  // Computed Properties
  // ============================================================================

  const isStreaming = computed(
    () =>
      streamingState.value === StreamingState.STREAMING ||
      streamingState.value === StreamingState.CONNECTING
  )
  const isPaused = computed(() => streamingState.value === StreamingState.PAUSED)
  const hasError = computed(() => !!error.value)

  const sortedMessages = computed(() => {
    // Sort by order (insertion sequence) to maintain correct display order
    // Messages without order go to the end (use Infinity as default)
    // Fall back to timestamp if orders are equal (for historical data)
    return [...messages.value].sort((a, b) => {
      const orderA = a.order ?? Infinity
      const orderB = b.order ?? Infinity
      if (orderA !== orderB) {
        return orderA - orderB
      }
      // Fallback to timestamp if orders are equal
      return (a.timestamp || 0) - (b.timestamp || 0)
    })
  })

  const lastMessage = computed(() => {
    return sortedMessages.value[sortedMessages.value.length - 1] || null
  })

  // ============================================================================
  // Message Actions
  // ============================================================================

  function addMessage(role, content, type = MessageType.TEXT, metadata = {}) {
    const message = {
      ...createMessage(role, content, type),
      metadata,
      order: messageOrderCounter++, // Monotonic order for correct display sequence
    }
    messages.value.push(message)
    return message
  }

  function addUserMessage(content) {
    return addMessage(MessageRole.USER, content, MessageType.TEXT)
  }

  function addAssistantMessage(content, metadata = {}) {
    return addMessage(MessageRole.ASSISTANT, content, MessageType.TEXT, metadata)
  }

  function addSystemMessage(content, metadata = {}) {
    return addMessage(MessageRole.SYSTEM, content, MessageType.TEXT, metadata)
  }

  function updateMessage(messageId, updates) {
    const index = messages.value.findIndex((m) => m.id === messageId)
    if (index !== -1) {
      messages.value[index] = { ...messages.value[index], ...updates }
    }
  }

  function clearMessages() {
    messages.value = []
    messageOrderCounter = 0 // Reset order counter
  }

  /**
   * Load messages from session history (for session resume)
   * @param {Array} historyMessages - Array of message objects from session-service
   */
  function loadSessionMessages(historyMessages) {
    if (!historyMessages || !Array.isArray(historyMessages)) return
    // Reset counter and assign order to each message
    messageOrderCounter = 0
    messages.value = historyMessages.map((msg) => ({
      ...msg,
      order: messageOrderCounter++,
    }))
  }

  // ============================================================================
  // Streaming Actions
  // ============================================================================

  function startStreaming() {
    // If there is any existing streaming content from a previous or interrupted run,
    // save it before starting a new stream to prevent text randomly clearing
    saveStreamingContent()

    streamingState.value = StreamingState.STREAMING
    currentStreamingMessage.value = {
      id: `stream_${moment().valueOf()}`,
      content: '',
      role: MessageRole.ASSISTANT,
      type: MessageType.STREAMING,
      timestamp: moment().valueOf(),
    }
  }

  function appendStreamContent(content) {
    // Auto-recover streaming state if missing (e.g., during Team Sub-Run transitions)
    if (!currentStreamingMessage.value) {
      startStreaming()
    }

    if (currentStreamingMessage.value) {
      currentStreamingMessage.value.content += content
    }
  }

  /**
   * Save current streaming content as a message WITHOUT ending streaming
   * This is used when a tool call happens during streaming - we need to save
   * the text that came BEFORE the tool call, then add the tool call, then
   * continue streaming for text that comes AFTER.
   * @returns {boolean} true if content was saved, false if nothing to save
   */
  function saveStreamingContent() {
    if (currentStreamingMessage.value && currentStreamingMessage.value.content.trim()) {
      // Save current content as a regular message
      addMessage(MessageRole.ASSISTANT, currentStreamingMessage.value.content, MessageType.TEXT, {
        isPartial: true,
      })
      // Reset streaming message for new content (but keep streaming active)
      currentStreamingMessage.value = {
        id: `stream_${moment().valueOf()}`,
        content: '',
        role: MessageRole.ASSISTANT,
        type: MessageType.STREAMING,
        timestamp: moment().valueOf(),
      }
      return true
    }
    return false
  }

  function finishStreaming(references = [], overrideContent = null) {
    // overrideContent: when the backend sends a final masked/sanitized content
    // (e.g. PII-masked output in RunCompleted), use it instead of the streamed
    // buffer so the committed message matches what session-resume will return.
    const finalContent =
      typeof overrideContent === 'string' && overrideContent.length
        ? overrideContent
        : currentStreamingMessage.value?.content

    if (currentStreamingMessage.value || overrideContent) {
      // Don't save empty messages (e.g. from filtered sub-agent runs)
      if (!finalContent || !finalContent.trim()) {
        currentStreamingMessage.value = null
        streamingState.value = StreamingState.COMPLETED
        return
      }

      // Convert streaming message to regular message with references
      const message = {
        ...createMessage(MessageRole.ASSISTANT, finalContent, MessageType.TEXT),
        references, // Store references with message
        order: messageOrderCounter++,
      }
      messages.value.push(message)
      currentStreamingMessage.value = null
    }
    streamingState.value = StreamingState.COMPLETED
  }

  function discardStreamingContent() {
    currentStreamingMessage.value = null
  }

  /**
   * Keep the "Analyzing..." indicator visible between team sub-agent runs.
   * Saves any accumulated streaming content as a committed message, then
   * resets currentStreamingMessage to an empty placeholder so StreamingMessage
   * keeps rendering the spinner while the team is still working.
   */
  function continueStreamingIndicator() {
    // Save any content that was streamed before the sub-agent finished
    if (currentStreamingMessage.value?.content?.trim()) {
      const message = {
        ...createMessage(
          MessageRole.ASSISTANT,
          currentStreamingMessage.value.content,
          MessageType.TEXT
        ),
        metadata: { isPartial: true },
        order: messageOrderCounter++,
      }
      messages.value.push(message)
    }
    // Keep an empty streaming message alive so the "Analyzing..." indicator shows
    currentStreamingMessage.value = {
      id: `stream_${moment().valueOf()}`,
      content: '',
      role: MessageRole.ASSISTANT,
      type: MessageType.STREAMING,
      timestamp: moment().valueOf(),
    }
    streamingState.value = StreamingState.STREAMING
  }

  function pauseStreaming() {
    streamingState.value = StreamingState.PAUSED
  }

  function resumeStreaming() {
    streamingState.value = StreamingState.STREAMING
  }

  function setStreamingError(err) {
    error.value = err
    streamingState.value = StreamingState.ERROR
    currentStreamingMessage.value = null
  }

  function resetStreamingState() {
    streamingState.value = StreamingState.IDLE
    currentStreamingMessage.value = null
  }

  // ============================================================================
  // SSE Controller
  // ============================================================================

  function setSSEController(controller) {
    sseController = controller
  }

  function abortSSE() {
    if (sseController) {
      sseController.abort()
      sseController = null
    }
  }

  function isCurrentSSE(controller) {
    return controller === sseController
  }

  // Agent/Team selection
  function setSelectedAgentUuid(uuid) {
    selectedAgentUuid.value = uuid
  }

  function setSelectedType(type) {
    selectedType.value = type
  }

  function setSelectedAgent(agent) {
    selectedAgent.value = agent
    if (agent?.uuid) {
      selectedAgentUuid.value = agent.uuid
    }
  }

  /**
   * Reset entire chat state to initial values (used on portal switch)
   */
  function resetAll() {
    abortSSE()
    messages.value = []
    messageOrderCounter = 0
    streamingState.value = StreamingState.IDLE
    currentStreamingMessage.value = null
    currentToolCalls.value = []
    streamHadPartialCommit.value = false
    error.value = null
    isOpen.value = false
    isMinimized.value = false
    position.x = null
    position.y = null
    selectedAgentUuid.value = null
    selectedType.value = 'team'
    selectedAgent.value = null
    // Sync global state
    globalPanelMode.setIsOpen(false)
  }

  // Panel mode toggle
  function togglePanelMode() {
    isPanelMode.value = !isPanelMode.value
  }

  function setPanelMode(value) {
    isPanelMode.value = value
  }

  // Return the state and actions
  return {
    // State (readonly to prevent direct mutation)
    messages: readonly(messages),
    streamingState: readonly(streamingState),
    currentStreamingMessage: readonly(currentStreamingMessage),
    currentToolCalls,
    streamHadPartialCommit,
    error: readonly(error),
    isOpen,
    isMinimized,
    isPanelMode,
    position,
    selectedAgentUuid,
    selectedType,
    selectedAgent,

    // Computed
    isStreaming,
    isPaused,
    hasError,
    sortedMessages,
    lastMessage,

    // Message actions
    addMessage,
    addUserMessage,
    addAssistantMessage,
    addSystemMessage,
    updateMessage,
    clearMessages,
    loadSessionMessages,

    // Streaming actions
    startStreaming,
    appendStreamContent,
    saveStreamingContent,
    discardStreamingContent,
    finishStreaming,
    continueStreamingIndicator,
    pauseStreaming,
    resumeStreaming,
    setStreamingError,
    resetStreamingState,

    // SSE control
    setSSEController,
    abortSSE,
    isCurrentSSE,

    // Agent/Team selection
    setSelectedAgentUuid,
    setSelectedType,
    setSelectedAgent,

    // Panel mode
    togglePanelMode,
    setPanelMode,

    // Full reset
    resetAll,
  }
}
