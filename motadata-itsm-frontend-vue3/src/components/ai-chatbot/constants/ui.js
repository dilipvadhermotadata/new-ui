/**
 * AI Chatbot UI Constants
 * Dimensions, animations, and visual settings
 * @module ai-chatbot/constants/ui
 */

/**
 * Animation durations (ms)
 */
export const ANIMATIONS = {
  chatWindowOpen: 300,
  messageAppear: 200,
  typingIndicator: 150,
}

/**
 * Floating button defaults
 */
export const FLOATING_BUTTON = {
  defaultPosition: { x: null, y: null },
  size: 56,
  margin: 24,
}

/**
 * Chat window dimensions
 */
export const CHAT_WINDOW = {
  width: 500,
  height: 700,
  minWidth: 320,
  minHeight: 400,
  maxWidth: 600,
  maxHeight: 800,
}

/**
 * Message limits
 */
export const MESSAGE_LIMITS = {
  maxLength: 4000,
  maxHistoryForAPI: 50,
}
