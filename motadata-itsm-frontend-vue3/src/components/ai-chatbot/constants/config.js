/**
 * AI Chatbot Configuration Constants
 * Injection keys, defaults, and app config
 * @module ai-chatbot/constants/config
 */

/**
 * Injection key for the AI Chat provider
 */
export const AI_CHAT_INJECTION_KEY = Symbol('ai-chat')

/**
 * Default chat configuration
 */
export const DEFAULT_CONFIG = {
  maxMessages: 100,
  autoScroll: true,
  showTimestamps: true,
  showToolCalls: true,
  enableMarkdown: true,
}

/**
 * Default Agent ID (fallback)
 */
export const DEFAULT_AGENT_ID = 'b67db9b7-3fbf-4492-8b34-59cc3b62e30a'
