import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// Shared handles so a test can drive readiness and assert what the provider did.
const shared = vi.hoisted(() => ({}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  return { useLicenseComputed: () => ({ availableModules: ref(['ai_studio']) }) }
})
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  return { useAuthComputed: () => ({ isPortalLogin: ref(false) }) }
})
vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getMyAgentsApi: vi.fn().mockResolvedValue([]),
  getMyTeamsApi: vi.fn().mockResolvedValue([]),
  getCportalMyTeamsApi: vi.fn().mockResolvedValue([]),
}))
vi.mock('@/constants', () => ({ default: { AI_STUDIO: 'ai_studio' } }))
vi.mock('@utils/emitter', () => ({ default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() } }))

vi.mock('../composables/useAiChatState', async () => {
  const { ref } = await import('vue')
  shared.isStreaming = ref(false)
  shared.isOpen = ref(false)
  shared.isMinimized = ref(false)
  shared.selectedAgentUuid = ref(null)
  return {
    createAiChatState: () => ({
      messages: ref([]),
      sortedMessages: ref([]),
      currentStreamingMessage: ref(null),
      isStreaming: shared.isStreaming,
      isOpen: shared.isOpen,
      isMinimized: shared.isMinimized,
      isPanelMode: ref(false),
      isWaitingForHuman: ref(false),
      isPaused: ref(false),
      hasError: ref(false),
      error: ref(null),
      streamingState: ref('idle'),
      position: { x: null, y: null },
      selectedAgentUuid: shared.selectedAgentUuid,
      selectedType: ref('agent'),
      selectedAgent: ref(null),
      addMessage: vi.fn(),
      abortSSE: vi.fn(),
      setSelectedAgentUuid: vi.fn(),
      setSelectedType: vi.fn(),
      setSelectedAgent: vi.fn(),
      togglePanelMode: vi.fn(),
      setPanelMode: vi.fn(),
    }),
  }
})

vi.mock('../composables/useAiChatActions', async () => {
  const { ref } = await import('vue')
  shared.sendMessage = vi.fn()
  return {
    useAiChatActions: () => ({
      sessionId: ref(null),
      currentRunId: ref(null),
      sendMessage: shared.sendMessage,
      stopGeneration: vi.fn(),
      clearChat: vi.fn(),
      cancelRun: vi.fn(),
      setSessionId: vi.fn(),
      loadSession: vi.fn().mockResolvedValue(null),
      listSessions: vi.fn().mockResolvedValue({ items: [], total: 0 }),
      removeSession: vi.fn().mockResolvedValue(false),
      updateSessionName: vi.fn().mockResolvedValue(null),
      startNewSession: vi.fn(),
      fetchTools: vi.fn(),
      toolCalls: { hasActiveToolCalls: ref(false), activeToolCallsList: ref([]) },
      humanLoop: { isFormVisible: ref(false), disconnectSocket: vi.fn(), cancelForm: vi.fn() },
      availableTools: ref([]),
    }),
  }
})

vi.mock('../composables/useAiWebSocket', async () => {
  const { ref } = await import('vue')
  shared.agentInitReady = ref(null)
  return {
    useAiWebSocket: () => ({
      isConnected: ref(false),
      currentElicitation: ref(null),
      agentInitReady: shared.agentInitReady,
      wsSessionId: ref(null),
      connect: vi.fn().mockResolvedValue(undefined),
      disconnect: vi.fn(),
      sendAgentSelection: vi.fn(),
      subscribeToElicitation: vi.fn(),
      unsubscribeFromElicitation: vi.fn(),
      acceptElicitation: vi.fn(),
      declineElicitation: vi.fn(),
      cancelElicitation: vi.fn(),
      dismissAllElicitations: vi.fn(),
    }),
  }
})

vi.mock('../composables/usePageContext', async () => {
  const { ref } = await import('vue')
  return {
    usePageContext: () => ({
      pageContext: ref({}),
      hasContext: ref(false),
      contextSummary: ref(null),
      contextForApi: ref(null),
      setPageContext: vi.fn(),
      updatePageContext: vi.fn(),
      clearPageContext: vi.fn(),
    }),
  }
})

import AiChatProvider from '../AiChatProvider.vue'
import { AI_CHAT_INJECTION_KEY } from '../constants/index'
import { useAiAsk, askAi } from '../composables/useAiAsk'

// Read the injected context the way ChatInput does, rather than via wrapper.vm.
const Consumer = {
  name: 'AskConsumer',
  inject: { aiChat: { from: AI_CHAT_INJECTION_KEY } },
  template: '<div class="child" />',
}
const inputValue = (w) => w.findComponent(Consumer).vm.aiChat.pendingInput.value

describe('AiChatProvider — programmatic askAi', () => {
  let wrapper

  const mountProvider = () => mount(AiChatProvider, { slots: { default: Consumer } })

  /** Agent selected + init complete + not streaming = the send button's own gate. */
  const makeReady = () => {
    shared.selectedAgentUuid.value = 'agent-1'
    shared.agentInitReady.value = true
    shared.isStreaming.value = false
  }

  beforeEach(() => {
    vi.clearAllMocks()
    useAiAsk().consumeAsk()
    shared.isOpen.value = false
    shared.isMinimized.value = false
    shared.selectedAgentUuid.value = null
    shared.agentInitReady.value = null
    shared.isStreaming.value = false
  })

  afterEach(() => {
    // Providers share the askAi singleton — a leftover mount would also
    // consume the next test's request.
    wrapper?.unmount()
    wrapper = null
  })

  it('opens the panel when a request is parked', async () => {
    makeReady()
    wrapper = mountProvider()
    askAi('summarise this ticket')
    await flushPromises()
    expect(shared.isOpen.value).toBe(true)
    expect(shared.isMinimized.value).toBe(false)
  })

  it('sends immediately when the agent is already ready', async () => {
    makeReady()
    wrapper = mountProvider()
    askAi('summarise this ticket')
    await flushPromises()
    expect(shared.sendMessage).toHaveBeenCalledWith('summarise this ticket')
  })

  it('does not leave the text in the input when it was sent', async () => {
    makeReady()
    wrapper = mountProvider()
    askAi('summarise this ticket')
    await flushPromises()
    expect(inputValue(wrapper)).toBe('')
  })

  it('consumes the request so a remount does not replay it', async () => {
    makeReady()
    wrapper = mountProvider()
    askAi('one shot')
    await flushPromises()
    expect(useAiAsk().pendingAsk.value).toBeNull()
  })

  it('waits for the agent and sends once it becomes ready', async () => {
    wrapper = mountProvider()
    shared.selectedAgentUuid.value = 'agent-1'
    // still initialising — a freshly opened panel is never ready at call time
    shared.agentInitReady.value = null
    askAi('deferred prompt', { timeout: 500 })
    await flushPromises()
    expect(shared.sendMessage).not.toHaveBeenCalled()

    shared.agentInitReady.value = true
    await flushPromises()
    expect(shared.sendMessage).toHaveBeenCalledWith('deferred prompt')
  })

  it('pastes into the input when the agent never becomes ready', async () => {
    wrapper = mountProvider()
    askAi('never ready', { timeout: 10 })
    await new Promise((r) => setTimeout(r, 40))
    await flushPromises()
    expect(shared.sendMessage).not.toHaveBeenCalled()
    expect(inputValue(wrapper)).toBe('never ready')
  })

  it('still opens the panel when it falls back to pasting', async () => {
    wrapper = mountProvider()
    askAi('never ready', { timeout: 10 })
    await new Promise((r) => setTimeout(r, 40))
    await flushPromises()
    expect(shared.isOpen.value).toBe(true)
  })

  it('only fills the input when send is false, even with a ready agent', async () => {
    makeReady()
    wrapper = mountProvider()
    askAi('draft this', { send: false })
    await flushPromises()
    expect(shared.sendMessage).not.toHaveBeenCalled()
    expect(inputValue(wrapper)).toBe('draft this')
  })

  it('does not send while a previous response is still streaming', async () => {
    makeReady()
    shared.isStreaming.value = true
    wrapper = mountProvider()
    askAi('mid-stream', { timeout: 10 })
    await new Promise((r) => setTimeout(r, 40))
    await flushPromises()
    expect(shared.sendMessage).not.toHaveBeenCalled()
    expect(inputValue(wrapper)).toBe('mid-stream')
  })

  it('ignores an empty prompt entirely', async () => {
    makeReady()
    wrapper = mountProvider()
    askAi('   ')
    await flushPromises()
    expect(shared.sendMessage).not.toHaveBeenCalled()
    expect(shared.isOpen.value).toBe(false)
  })

  it('appends to an in-progress draft rather than overwriting it', async () => {
    wrapper = mountProvider()
    wrapper.findComponent(Consumer).vm.aiChat.pendingInput.value = 'my draft'
    askAi('never ready', { timeout: 10 })
    await new Promise((r) => setTimeout(r, 40))
    await flushPromises()
    expect(inputValue(wrapper)).toBe('my draft\n\nnever ready')
  })

  it('does not prepend a separator when the input is empty', async () => {
    wrapper = mountProvider()
    askAi('never ready', { timeout: 10 })
    await new Promise((r) => setTimeout(r, 40))
    await flushPromises()
    expect(inputValue(wrapper)).toBe('never ready')
  })
})
