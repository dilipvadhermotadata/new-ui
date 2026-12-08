/**
 * AI Chatbot Module
 * A complete AI chatbot solution with SSE streaming, tool calls, and human-in-loop support
 *
 * @example
 * // Basic usage
 * <AiChatbot
 *   title="AI Assistant"
 *   api-url="/api/ai-chat/stream"
 * />
 *
 * @example
 * // With provider for custom layout
 * <AiChatProvider :api-url="apiUrl">
 *   <MyCustomFloatingButton @click="aiChat.toggle()" />
 *   <ChatWindow />
 * </AiChatProvider>
 *
 * @example
 * // Using the hook in child components
 * import { useAiChat } from '@/components/ai-chatbot'
 * const aiChat = useAiChat()
 * aiChat.sendMessage('Hello!')
 */

// Main components
export { default as AiChatbot } from './AiChatbot.vue'
export { default as AiChatProvider } from './AiChatProvider.vue'

// Sub-components
export { default as FloatingButton } from './components/FloatingButton.vue'
export { default as ChatWindow } from './components/ChatWindow.vue'
export { default as ChatHeader } from './components/ChatHeader.vue'
export { default as ChatInput } from './components/ChatInput.vue'
export { default as MessageList } from './components/MessageList.vue'

// Message components
export { default as UserMessage } from './components/messages/UserMessage.vue'
export { default as AssistantMessage } from './components/messages/AssistantMessage.vue'
export { default as StreamingMessage } from './components/messages/StreamingMessage.vue'
export { default as ToolCallMessage } from './components/messages/ToolCallMessage.vue'
export { default as SystemMessage } from './components/messages/SystemMessage.vue'

// Tool result renderers
export { default as TicketResultRenderer } from './components/messages/tool-results/TicketResultRenderer.vue'
export { default as GenericResultRenderer } from './components/messages/tool-results/GenericResultRenderer.vue'

// Composables
export { useAiChat, useAiChatSafe } from './composables/useAiChat'
export { createAiChatState } from './composables/useAiChatState'
export { useAiChatActions } from './composables/useAiChatActions'
export { useToolCalls } from './composables/useToolCalls'
export { useAiPanelMode } from './composables/useAiPanelMode'
export { useAiAsk, askAi } from './composables/useAiAsk'
export { usePageContext, getPageContext } from './composables/usePageContext'

// Services
export { createSSEStream, createEventSourceStream } from './services/sse-service'

// Data transformers (from @data/ai-chat)
export {
  parseSSEEvent,
  extractTextContent,
  extractToolCallInfo,
  extractReasoningInfo,
  extractRunMetadata,
  isContentEvent,
  isToolEvent,
  isRunEndEvent,
  isInternalTeamTool,
  transformSession,
  transformSessionList,
  transformChatHistory,
  transformSessionRuns,
  getSessionIdFromRuns,
} from '@data/ai-chat'

// API functions
export {
  getSessionsApi,
  getSessionApi,
  getSessionRunsApi,
  deleteSessionApi,
  renameSessionApi,
  getAgentRunUrl,
  getTeamRunUrl,
  ENDPOINTS,
} from './api'

// Types and constants
export * from './types'
export * from './constants/index'
