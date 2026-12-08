/**
 * Global AI Panel Mode State
 * This is a shared reactive state that can be used outside the AiChatProvider
 * to check if the AI panel is open in panel mode
 */
import { ref, readonly } from 'vue'

// Global state - shared across all consumers
const isPanelMode = ref(false)
const isOpen = ref(false)

// Computed: panel is active when both panel mode is enabled AND chat is open
const isPanelActive = () => isPanelMode.value && isOpen.value

// Setters
function setIsPanelMode(value) {
  isPanelMode.value = value
}

function setIsOpen(value) {
  isOpen.value = value
}

function toggleOpen() {
  isOpen.value = !isOpen.value
}

function togglePanelMode() {
  isPanelMode.value = !isPanelMode.value
}

/**
 * Hook to access AI panel mode state
 * Can be used anywhere, not just inside AiChatProvider
 */
export function useAiPanelMode() {
  return {
    isPanelMode: readonly(isPanelMode),
    isOpen: readonly(isOpen),
    isPanelActive,
    setIsPanelMode,
    setIsOpen,
    toggleOpen,
    togglePanelMode,
  }
}
