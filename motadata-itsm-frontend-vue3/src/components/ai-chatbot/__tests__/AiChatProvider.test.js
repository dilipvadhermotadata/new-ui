import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['ai_studio'] },
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getMyAgentsApi: vi.fn().mockResolvedValue([{ uuid: 'a1', name: 'Bot A' }]),
  getMyTeamsApi: vi.fn().mockResolvedValue([{ uuid: 't1', name: 'Team X' }]),
  getCportalMyTeamsApi: vi.fn().mockResolvedValue([{ uuid: 'ct1', name: 'CPortal Team' }]),
}))

vi.mock('@/constants', () => ({
  default: { AI_STUDIO: 'ai_studio' },
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('../composables/useAiChatState', () => ({
  createAiChatState: () => ({
    messages: ref([]),
    sortedMessages: ref([]),
    currentStreamingMessage: ref(null),
    isStreaming: ref(false),
    isOpen: ref(false),
    isMinimized: ref(false),
    isPanelMode: ref(false),
    isPaused: ref(false),
    hasError: ref(false),
    error: ref(null),
    streamingState: ref('idle'),
    position: { x: null, y: null },
    selectedAgentUuid: ref(null),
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
}))

vi.mock('../composables/useAiChatActions', () => ({
  useAiChatActions: () => ({
    sessionId: ref(null),
    currentRunId: ref(null),
    sendMessage: vi.fn(),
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
    toolCalls: {
      hasActiveToolCalls: ref(false),
      activeToolCallsList: ref([]),
    },
    availableTools: ref([]),
  }),
}))

vi.mock('../composables/useAiWebSocket', () => ({
  useAiWebSocket: () => ({
    isConnected: ref(false),
    currentElicitation: ref(null),
    agentInitReady: ref(null),
    connect: vi.fn().mockResolvedValue(undefined),
    disconnect: vi.fn(),
    sendAgentSelection: vi.fn(),
    subscribeToElicitation: vi.fn(),
    unsubscribeFromElicitation: vi.fn(),
    acceptElicitation: vi.fn(),
    declineElicitation: vi.fn(),
    cancelElicitation: vi.fn(),
  }),
}))

vi.mock('../composables/usePageContext', () => ({
  usePageContext: () => ({
    pageContext: ref({}),
    hasContext: ref(false),
    contextSummary: ref(null),
    contextForApi: ref(null),
    setPageContext: vi.fn(),
    updatePageContext: vi.fn(),
    clearPageContext: vi.fn(),
  }),
}))

import AiChatProvider from '../AiChatProvider.vue'
import {
  getMyAgentsApi,
  getMyTeamsApi,
  getCportalMyTeamsApi,
} from '@/modules/ai-management/ai-management-api'

describe('AiChatProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function mountCmp(props = {}) {
    return mount(AiChatProvider, {
      props,
      slots: {
        default: '<div class="child-content">Child</div>',
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mountCmp()
    expect(wrapper.find('.child-content').exists()).toBe(true)
  })

  it('exposes sendMessage method', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.sendMessage).toBe('function')
  })

  it('exposes toggle method', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.toggle).toBe('function')
  })

  it('exposes open method', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.open).toBe('function')
  })

  it('exposes close method', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.close).toBe('function')
  })

  it('exposes clearChat method', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.clearChat).toBe('function')
  })

  it('exposes sessionId', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    expect(exposed.sessionId).toBeDefined()
  })

  it('exposes webSocket', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    expect(exposed.webSocket).toBeDefined()
  })

  describe('shared agent/team cache (ensureComponents)', () => {
    it('exposes agents, teams refs and ensureComponents fn', () => {
      const exposed = mountCmp().vm.$.exposed
      expect(exposed.agents).toBeDefined()
      expect(exposed.teams).toBeDefined()
      expect(Array.isArray(exposed.agents.value)).toBe(true)
      expect(typeof exposed.ensureComponents).toBe('function')
    })

    it('loads agents and teams into the cache on first call (technician portal)', async () => {
      const exposed = mountCmp().vm.$.exposed
      const result = await exposed.ensureComponents()
      expect(getMyAgentsApi).toHaveBeenCalledTimes(1)
      expect(getMyTeamsApi).toHaveBeenCalledTimes(1)
      expect(getCportalMyTeamsApi).not.toHaveBeenCalled()
      expect(exposed.agents.value).toEqual([{ uuid: 'a1', name: 'Bot A' }])
      expect(exposed.teams.value).toEqual([{ uuid: 't1', name: 'Team X' }])
      expect(result.agents).toEqual(exposed.agents.value)
    })

    it('does not refetch once loaded (cache hit)', async () => {
      const exposed = mountCmp().vm.$.exposed
      await exposed.ensureComponents()
      await exposed.ensureComponents()
      expect(getMyAgentsApi).toHaveBeenCalledTimes(1)
      expect(getMyTeamsApi).toHaveBeenCalledTimes(1)
    })

    it('shares a single in-flight promise for concurrent callers', async () => {
      const exposed = mountCmp().vm.$.exposed
      await Promise.all([exposed.ensureComponents(), exposed.ensureComponents()])
      expect(getMyAgentsApi).toHaveBeenCalledTimes(1)
      expect(getMyTeamsApi).toHaveBeenCalledTimes(1)
    })

    it('keeps lists empty (non-fatal) when an API rejects', async () => {
      getMyAgentsApi.mockRejectedValueOnce(new Error('boom'))
      getMyTeamsApi.mockRejectedValueOnce(new Error('boom'))
      const exposed = mountCmp().vm.$.exposed
      await exposed.ensureComponents()
      expect(exposed.agents.value).toEqual([])
      expect(exposed.teams.value).toEqual([])
    })
  })

  it('open method sets isOpen and isMinimized', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    exposed.open()
    expect(exposed.isOpen.value).toBe(true)
    expect(exposed.isMinimized.value).toBe(false)
  })

  it('close method sets isOpen to false', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    exposed.open()
    exposed.close()
    expect(exposed.isOpen.value).toBe(false)
  })

  it('minimize method sets isMinimized true', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    exposed.minimize()
    expect(exposed.isMinimized.value).toBe(true)
  })

  it('maximize method sets isMinimized false', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    exposed.minimize()
    exposed.maximize()
    expect(exposed.isMinimized.value).toBe(false)
  })

  it('toggle opens when closed', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    exposed.toggle()
    expect(exposed.isOpen.value).toBe(true)
  })

  it('toggle closes when open and not minimized', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    exposed.open()
    exposed.toggle()
    expect(exposed.isOpen.value).toBe(false)
  })

  it('setPosition sets x and y on position', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    exposed.setPosition(10, 20)
    expect(exposed.position.x).toBe(10)
    expect(exposed.position.y).toBe(20)
  })

  it('fillInput sets pendingInput value', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    exposed.fillInput('Hi there')
    expect(exposed.pendingInput.value).toBe('Hi there')
  })

  it('clearPendingInput resets pendingInput', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    exposed.fillInput('Hello')
    exposed.clearPendingInput()
    expect(exposed.pendingInput.value).toBe('')
  })

  it('processes initialMessages on setup', async () => {
    const { createAiChatState } = await import('../composables/useAiChatState')
    // re-import to read the same impl
    const wrapper = mount((await import('../AiChatProvider.vue')).default, {
      props: {
        initialMessages: [{ role: 'user', content: 'msg', type: 'text' }],
      },
      slots: { default: '<div />' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes agentInitReady', () => {
    const wrapper = mountCmp()
    expect(wrapper.vm.$.exposed.agentInitReady).toBeDefined()
  })

  it('exposes pageContext methods', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.setPageContext).toBe('function')
    expect(typeof exposed.updatePageContext).toBe('function')
    expect(typeof exposed.clearPageContext).toBe('function')
  })

  it('exposes panel mode methods', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.togglePanelMode).toBe('function')
    expect(typeof exposed.setPanelMode).toBe('function')
  })

  it('exposes agent selection methods', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.setSelectedAgent).toBe('function')
    expect(typeof exposed.setSelectedAgentUuid).toBe('function')
    expect(typeof exposed.setSelectedType).toBe('function')
  })
})
