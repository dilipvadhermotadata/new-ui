/**
 * AI Chat WebSocket Helpers
 * Common helper functions for WebSocket initialization and agent selection
 * @module ai-chatbot/utils/websocket-helpers
 */

/**
 * Send agent/team selection init to WebSocket to ensure MCP tools are cached
 * This should be called whenever switching agents/teams or starting a new session
 *
 * @param {Object} aiChat - AI Chat instance from useAiChat()
 * @param {boolean} isPortal - Whether user is in portal login mode
 * @returns {Promise<boolean>} - Returns true if init was sent, false otherwise
 *
 * @example
 * import { sendAgentInitToWebSocket } from '../utils/websocket-helpers';
 *
 * await sendAgentInitToWebSocket(aiChat, isPortalLogin.value);
 */
export async function sendAgentInitToWebSocket(aiChat, isPortal = false) {
  // Check if we have the necessary data
  if (
    !aiChat?.selectedAgentUuid?.value ||
    !aiChat?.selectedType?.value ||
    !aiChat?.webSocket?.sendAgentSelection
  ) {
    return false
  }

  try {
    // Wait for connection if not connected
    if (!aiChat.webSocket.isConnected.value) {
      await aiChat.webSocket.connect().catch(() => {
        // Connection failed, init will not be sent
      })
    }

    // Send agent selection to cache MCP tools
    aiChat.webSocket.sendAgentSelection(
      aiChat.selectedAgentUuid.value,
      aiChat.selectedType.value,
      isPortal
    )

    return true
  } catch {
    return false
  }
}

/**
 * Create a sendInitIfNeeded function bound to specific dependencies
 * Useful for composables where you need a reusable init sender
 *
 * @param {Object} deps - Dependencies
 * @param {Object} deps.aiChat - AI Chat instance
 * @param {Function} deps.getIsPortal - Function that returns portal login status
 * @returns {Function} - Bound sendInitIfNeeded function
 *
 * @example
 * const sendInitIfNeeded = createInitSender({ aiChat, getIsPortal: () => isPortalLogin.value });
 * sendInitIfNeeded(); // Call whenever needed
 */
export function createInitSender({ aiChat, getIsPortal }) {
  return async function sendInitIfNeeded() {
    return sendAgentInitToWebSocket(aiChat, getIsPortal())
  }
}
