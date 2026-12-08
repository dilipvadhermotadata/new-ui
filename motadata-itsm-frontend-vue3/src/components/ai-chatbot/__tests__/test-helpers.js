/**
 * Shared test helpers for ai-chatbot component tests
 */
import { ref, computed, reactive } from 'vue'
import { AI_CHAT_INJECTION_KEY } from '../constants/config'

/**
 * Creates a mock aiChat injection object
 * for provide/inject in mount options
 */
export function createMockAiChat(overrides = {}) {
  return {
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
    position: reactive({ x: null, y: null }),
    selectedAgentUuid: ref(null),
    selectedType: ref('agent'),
    selectedAgent: ref(null),
    sessionId: ref(null),
    currentRunId: ref(null),
    pendingInput: ref(''),
    agentInitReady: ref(true),

    // Actions
    sendMessage: () => {},
    stopGeneration: () => {},
    clearChat: () => {},
    cancelRun: () => {},
    setSessionId: () => {},
    loadSession: () => Promise.resolve(null),
    listSessions: () => Promise.resolve({ items: [], total: 0 }),
    removeSession: () => Promise.resolve(false),
    updateSessionName: () => Promise.resolve(null),
    startNewSession: () => {},

    // UI controls
    open: () => {},
    close: () => {},
    minimize: () => {},
    maximize: () => {},
    toggle: () => {},
    setPosition: () => {},
    fillInput: () => {},
    clearPendingInput: () => {},

    // Agent selection
    setSelectedAgentUuid: () => {},
    setSelectedType: () => {},
    setSelectedAgent: () => {},

    // Shared agent/team lists (loaded once, cached by the provider)
    agents: ref([]),
    teams: ref([]),
    ensureComponents: () => Promise.resolve({ agents: [], teams: [] }),

    // Panel mode
    togglePanelMode: () => {},
    setPanelMode: () => {},

    // Sub-systems
    toolCalls: {
      hasActiveToolCalls: ref(false),
      activeToolCallsList: ref([]),
    },
    webSocket: {
      isConnected: ref(false),
      currentElicitation: ref(null),
      connect: () => Promise.resolve(),
      sendAgentSelection: () => {},
      subscribeToElicitation: () => {},
      unsubscribeFromElicitation: () => {},
      acceptElicitation: () => true,
      declineElicitation: () => true,
      cancelElicitation: () => true,
    },

    // Page context
    pageContext: ref({}),
    hasPageContext: ref(false),
    contextSummary: ref(null),
    setPageContext: () => {},
    updatePageContext: () => {},
    clearPageContext: () => {},

    // Tools
    availableTools: ref([]),

    ...overrides,
  }
}

/**
 * Creates mount options with aiChat injected
 */
export function createMountOptions(overrides = {}) {
  const aiChat = createMockAiChat(overrides.aiChatOverrides)
  return {
    global: {
      provide: {
        [AI_CHAT_INJECTION_KEY]: aiChat,
      },
      stubs: {
        AiGradientIcon: { template: '<span class="stub-ai-icon"><slot /></span>' },
        InlineEdit: { template: '<div class="stub-inline-edit"><slot /></div>' },
        AgentTeamPicker: { template: '<div class="stub-agent-picker"><slot /></div>' },
        ChatBody: { template: '<div class="stub-chat-body"><slot /></div>' },
        ChatHeader: { template: '<div class="stub-chat-header"><slot /></div>' },
        ChatInput: { template: '<div class="stub-chat-input"><slot /></div>' },
        MessageList: { template: '<div class="stub-message-list"><slot /></div>' },
        SessionHistory: { template: '<div class="stub-session-history"><slot /></div>' },
        AssistantMessage: { template: '<div class="stub-assistant-msg"><slot /></div>' },
        StreamingMessage: { template: '<div class="stub-streaming-msg"><slot /></div>' },
        SystemMessage: { template: '<div class="stub-system-msg"><slot /></div>' },
        ToolCallMessage: { template: '<div class="stub-tool-call-msg"><slot /></div>' },
        UserMessage: { template: '<div class="stub-user-msg"><slot /></div>' },
        WelcomeMessage: { template: '<div class="stub-welcome-msg"><slot /></div>' },
        ToolCallGroup: { template: '<div class="stub-tool-group"><slot /></div>' },
        ElicitationMessage: { template: '<div class="stub-elicitation"><slot /></div>' },
        CitationList: { template: '<div class="stub-citations"><slot /></div>' },
        ToolResultMessage: { template: '<div class="stub-tool-result"><slot /></div>' },
        TicketResultRenderer: { template: '<div class="stub-ticket-result"><slot /></div>' },
        TaskResultRenderer: { template: '<div class="stub-task-result"><slot /></div>' },
        ErrorResultRenderer: { template: '<div class="stub-error-result"><slot /></div>' },
        GenericResultRenderer: { template: '<div class="stub-generic-result"><slot /></div>' },
        Teleport: { template: '<div class="stub-teleport"><slot /></div>' },
        Transition: { template: '<div class="stub-transition"><slot /></div>' },
        TransitionGroup: { template: '<div class="stub-transition-group"><slot /></div>' },
      },
      ...overrides.global,
    },
    ...overrides.mountOptions,
  }
}
