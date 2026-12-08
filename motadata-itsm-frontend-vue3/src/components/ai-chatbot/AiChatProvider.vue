<template>
  <slot />
</template>

<script setup>
/**
 * AI Chat Provider Component
 * Provides chat state and actions to all child components via provide/inject
 */
import { provide, onMounted, onUnmounted, watch, toRef, ref, computed } from 'vue'
import { createAiChatState } from './composables/useAiChatState'
import { useAiChatActions } from './composables/useAiChatActions'
import { useAiWebSocket } from './composables/useAiWebSocket'
import { usePageContext } from './composables/usePageContext'
import { useAiAsk } from './composables/useAiAsk'
import { AI_CHAT_INJECTION_KEY } from './constants/index'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import {
  getMyAgentsApi,
  getMyTeamsApi,
  getCportalMyTeamsApi,
} from '@/modules/ai-management/ai-management-api'
import Constants from '@/constants'
import Bus from '@utils/emitter'

// Ref for pending input (used for retry/fill input functionality)
const pendingInput = ref('')

defineOptions({
  name: 'AiChatProvider',
})

const props = defineProps({
  /**
   * API endpoint for chat streaming (overrides agentId-based URL)
   */
  apiUrl: {
    type: String,
    default: null,
  },
  /**
   * Agent ID for the AI chat (used to construct URL if apiUrl not provided)
   */
  agentId: {
    type: String,
    default: null, // Uses DEFAULT_AGENT_ID if not provided
  },
  /**
   * Base URL for the AI API
   */
  baseUrl: {
    type: String,
    default: null, // Uses AI_BASE_URL from api.js if not provided
  },
  /**
   * Function to get additional headers (e.g., auth token)
   */
  getHeaders: {
    type: Function,
    default: () => ({}),
  },
  /**
   * Initial messages to populate the chat
   */
  initialMessages: {
    type: Array,
    default: () => [],
  },
  /**
   * Socket URL for human-in-loop communication
   */
  socketUrl: {
    type: String,
    default: null,
  },
  /**
   * Current page context (module, id, subject, etc.)
   * Used for contextual AI assistance
   */
  pageContext: {
    type: Object,
    default: () => ({}),
  },
})

// Create the main chat state
const chatState = createAiChatState()

// Get page context from composable (for access to methods)
const pageContextComposable = usePageContext()

const { t } = useI18n()

// Check if AI Studio license is available
const { availableModules } = useLicenseComputed()
const hasAiStudioLicense = computed(() => {
  return availableModules.value?.includes(Constants.AI_STUDIO) || false
})

// Get portal type (customer portal vs technician portal)
const { isPortalLogin } = useAuthComputed()

// Shared agent/team lists for the whole chat tree, cached here so consumers
// (e.g. SessionHistory, pickers) don't each refetch. Use the full objects as needed.
const agents = ref([])
const teams = ref([])
const componentsLoaded = ref(false)
let componentsPromise = null
// Portal the cached lists were fetched for; agents/teams differ between
// support (customer portal) and technician, so a switch must invalidate the cache.
let loadedForPortal = null
function ensureComponents() {
  // Already loaded for the current portal → reuse cached data
  if (componentsLoaded.value && loadedForPortal === isPortalLogin.value) {
    return Promise.resolve({ agents: agents.value, teams: teams.value })
  }
  // Fetch in flight → share the same promise
  if (componentsPromise) return componentsPromise

  const fetchPortal = isPortalLogin.value
  componentsPromise = (async () => {
    try {
      const [agentList, teamList] = await Promise.all([
        fetchPortal ? Promise.resolve([]) : getMyAgentsApi().catch(() => []),
        (fetchPortal ? getCportalMyTeamsApi() : getMyTeamsApi()).catch(() => []),
      ])
      // Only commit if portal hasn't switched during the fetch
      if (isPortalLogin.value === fetchPortal) {
        agents.value = agentList || []
        teams.value = teamList || []
        componentsLoaded.value = true
        loadedForPortal = fetchPortal
      }
    } catch {
      // lists unavailable, non-critical
    }
    return { agents: agents.value, teams: teams.value }
  })()

  return componentsPromise.finally(() => {
    componentsPromise = null
  })
}

// Invalidate the cache so the next consumer refetches (e.g. on portal switch)
function invalidateComponents() {
  componentsLoaded.value = false
  componentsPromise = null
  loadedForPortal = null
  agents.value = []
  teams.value = []
}

// Broadcast state changes for legacy components
watch(
  () => chatState.isOpen.value,
  (isOpen) => {
    Bus.emit(isOpen ? 'ai-chat:opened' : 'ai-chat:closed')
  }
)

// Initialize with any provided messages
if (props.initialMessages?.length) {
  props.initialMessages.forEach((msg) => {
    chatState.addMessage(msg.role, msg.content, msg.type, msg.metadata)
  })
}

// Create AI WebSocket for elicitation (initialized BEFORE chatActions so wsSessionId is available)
const aiWebSocket = useAiWebSocket({
  baseUrl: props.baseUrl,
})

// Create chat actions with configuration (including page context)
const chatActions = useAiChatActions(chatState, {
  apiUrl: props.apiUrl,
  agentId: props.agentId,
  baseUrl: props.baseUrl,
  getHeaders: props.getHeaders,
  hasLicense: hasAiStudioLicense,
  // Page context is accessed from the composable for reactivity
  getPageContext: () => pageContextComposable.contextForApi.value,
  // Per-tab routing: provides WebSocket session ID to inject into SSE headers
  getWsSessionId: () => aiWebSocket.wsSessionId?.value || null,
  // Hide all visible elicitation forms locally when user presses Stop.
  // Backend handles the actual cancel via the run cancel API + ElicitationService.cancel_pending.
  dismissElicitation: () => aiWebSocket.dismissAllElicitations(),
})

// Combine state and actions for injection
const aiChat = {
  // State
  ...chatState,

  // Session state
  sessionId: chatActions.sessionId,
  currentRunId: chatActions.currentRunId,

  // Actions
  sendMessage: chatActions.sendMessage,
  continueRun: chatActions.continueRun,
  stopGeneration: chatActions.stopGeneration,
  clearChat: chatActions.clearChat,
  cancelRun: chatActions.cancelRun,
  setSessionId: chatActions.setSessionId,

  // Session management
  loadSession: chatActions.loadSession,
  listSessions: chatActions.listSessions,
  removeSession: chatActions.removeSession,
  updateSessionName: chatActions.updateSessionName,
  startNewSession: chatActions.startNewSession,

  // Sub-systems
  toolCalls: chatActions.toolCalls,

  // WebSocket for elicitation
  webSocket: aiWebSocket,
  // Agent init state: null = pending, true = ready, false = failed
  agentInitReady: aiWebSocket.agentInitReady,

  // Page context (expose for child components)
  pageContext: pageContextComposable.pageContext,
  hasPageContext: pageContextComposable.hasContext,
  contextSummary: pageContextComposable.contextSummary,
  setPageContext: pageContextComposable.setPageContext,
  updatePageContext: pageContextComposable.updatePageContext,
  clearPageContext: pageContextComposable.clearPageContext,

  // UI Controls
  open: () => {
    chatState.isOpen.value = true
    chatState.isMinimized.value = false
    // Subscribe to elicitation when chat opens
    aiWebSocket.subscribeToElicitation()
  },
  close: () => {
    chatState.isOpen.value = false
    // Unsubscribe from elicitation when chat closes
    aiWebSocket.unsubscribeFromElicitation()
  },
  minimize: () => {
    chatState.isMinimized.value = true
  },
  maximize: () => {
    chatState.isMinimized.value = false
  },
  toggle: () => {
    if (chatState.isOpen.value && !chatState.isMinimized.value) {
      chatState.isOpen.value = false
    } else {
      chatState.isOpen.value = true
      chatState.isMinimized.value = false
    }
  },
  setPosition: (x, y) => {
    chatState.position.x = x
    chatState.position.y = y
  },

  // Agent/Team selection
  selectedAgentUuid: chatState.selectedAgentUuid,
  setSelectedAgentUuid: chatState.setSelectedAgentUuid,
  selectedType: chatState.selectedType,
  setSelectedType: chatState.setSelectedType,
  selectedAgent: chatState.selectedAgent,
  setSelectedAgent: chatState.setSelectedAgent,

  // Shared agent/team lists; loaded once, cached. Use full objects as needed.
  agents,
  teams,
  ensureComponents,

  // Tools
  availableTools: chatActions.availableTools,

  // Panel mode
  isPanelMode: chatState.isPanelMode,
  togglePanelMode: chatState.togglePanelMode,
  setPanelMode: chatState.setPanelMode,

  // Input control (for retry functionality)
  pendingInput,
  fillInput: (text) => {
    pendingInput.value = text
  },
  clearPendingInput: () => {
    pendingInput.value = ''
  },
}

// Provide to all descendants
provide(AI_CHAT_INJECTION_KEY, aiChat)

const { pendingAsk, consumeAsk } = useAiAsk()

// Same gate as ChatInput's send button, minus the typed-text check.
const canSendNow = computed(
  () =>
    !!chatState.selectedAgentUuid.value &&
    aiWebSocket.agentInitReady.value === true &&
    !chatState.isStreaming.value
)

// A just-opened panel is never ready yet (the agent initialises over the
// socket), so waiting is what makes auto-send fire at all.
function whenCanSend(timeout) {
  if (canSendNow.value) return Promise.resolve(true)
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      stop()
      resolve(false)
    }, timeout)
    const stop = watch(canSendNow, (ready) => {
      if (!ready) return
      clearTimeout(timer)
      stop()
      resolve(true)
    })
  })
}

watch(pendingAsk, async (ask) => {
  if (!ask) return
  consumeAsk()
  aiChat.open()
  if (ask.send && (await whenCanSend(ask.timeout))) {
    chatActions.sendMessage(ask.text)
    return
  }
  // Not sent — put it in the input, appending so an in-progress draft survives.
  pendingInput.value = pendingInput.value ? `${pendingInput.value}\n\n${ask.text}` : ask.text
})

// Watch for isOpen changes to manage WebSocket subscriptions
watch(
  () => chatState.isOpen.value,
  async (isOpen) => {
    if (isOpen && hasAiStudioLicense.value) {
      // Subscribe when chat opens (only if license available)
      aiWebSocket.subscribeToElicitation()

      // Ensure connection is active
      if (!aiWebSocket.isConnected.value) {
        await aiWebSocket.connect().catch(() => {
          // Connection failed, retry loop will handle it
        })
      }

      // Send current agent/team selection if already selected
      if (chatState.selectedAgentUuid.value && chatState.selectedType.value) {
        aiWebSocket.sendAgentSelection(
          chatState.selectedAgentUuid.value,
          chatState.selectedType.value,
          isPortalLogin.value // Pass portal type to backend
        )
      }

      // Fetch available tools
      chatActions.fetchTools()
    } else {
      // Unsubscribe when chat closes
      aiWebSocket.unsubscribeFromElicitation()
    }
  }
)

// Handle portal switch — fully reset all chat state and force agent/team refetch
function resetChatForPortalSwitch() {
  chatState.resetAll()
  chatActions.stopGeneration()
  aiWebSocket.unsubscribeFromElicitation()
  // Lists may differ per portal; drop the cache so the next consumer reloads them
  invalidateComponents()
}

// Connect WebSocket on mount (page load) only if license is available
onMounted(() => {
  if (hasAiStudioLicense.value) {
    aiWebSocket.connect().catch((err) => {
      // WebSocket connection failed silently
    })
  }
  Bus.on('portal:switch', resetChatForPortalSwitch)
})

// Cleanup on unmount
onUnmounted(() => {
  chatState.abortSSE()
  aiWebSocket.disconnect()
  Bus.off('portal:switch', resetChatForPortalSwitch)
})

// Expose for parent component access if needed
defineExpose(aiChat)
</script>
