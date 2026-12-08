/**
 * AI Chat Injection Hook
 * Used by child components to access the chat state and actions
 * @module ai-chatbot/composables/useAiChat
 */

import { inject } from 'vue'
import { AI_CHAT_INJECTION_KEY } from '../constants/index'
import { useI18n } from '@/composables/useI18n'

/**
 * Inject the AI Chat context from the provider
 * Must be used within a component that is a descendant of AiChatProvider
 * @returns {Object} AI Chat state and actions
 * @throws {Error} If used outside of AiChatProvider
 */
export function useAiChat() {
  const { t } = useI18n()
  const aiChat = inject(AI_CHAT_INJECTION_KEY)

  if (!aiChat) {
    throw new Error(t('ai_chat_provider_required'))
  }

  return aiChat
}

/**
 * Safe version that returns null instead of throwing
 * Useful for components that may or may not be inside a provider
 */
export function useAiChatSafe() {
  return inject(AI_CHAT_INJECTION_KEY, null)
}
