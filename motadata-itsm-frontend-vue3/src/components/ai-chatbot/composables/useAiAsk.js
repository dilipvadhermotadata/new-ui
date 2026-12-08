// Callable from anywhere — no AiChatProvider ancestor needed (same reason
// useAiPanelMode exists). Only the provider can send, so this parks the request.
import { ref, readonly } from 'vue'

const pendingAsk = ref(null)

// Opens the AI panel and sends `text` once the agent is ready; if it is not
// ready within `timeout`, the text is pasted into the input instead.
export function askAi(text, { send = true, timeout = 2000 } = {}) {
  const message = (text || '').trim()
  if (!message) return
  // New object every call, so asking the same thing twice still fires the watcher.
  pendingAsk.value = { text: message, send, timeout }
}

export function useAiAsk() {
  return {
    pendingAsk: readonly(pendingAsk),
    askAi,
    consumeAsk: () => {
      const ask = pendingAsk.value
      pendingAsk.value = null
      return ask
    },
  }
}
