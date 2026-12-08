import { describe, it, expect, vi } from 'vitest'

// Mock all the heavy dependencies so the barrel export file can be evaluated
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: [] } }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: { value: false } }),
}))

vi.mock('@/state/auth', () => ({
  useAuthComputed: () => ({ isPortalLogin: { value: false } }),
}))

vi.mock('@/constants', () => ({
  default: {},
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@data/ai-chat', () => ({
  parseSSEEvent: vi.fn(),
  extractTextContent: vi.fn(),
  extractToolCallInfo: vi.fn(),
  extractReasoningInfo: vi.fn(),
  extractRunMetadata: vi.fn(),
  isContentEvent: vi.fn(),
  isToolEvent: vi.fn(),
  isRunEndEvent: vi.fn(),
  isInternalTeamTool: vi.fn(),
  transformSession: vi.fn(),
  transformSessionList: vi.fn(),
  transformChatHistory: vi.fn(),
  transformSessionRuns: vi.fn(),
  getSessionIdFromRuns: vi.fn(),
}))

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: {} }),
    post: vi.fn().mockResolvedValue({ data: {} }),
    put: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
  },
}))

vi.mock('@utils/auth', () => ({
  token: () => 'test-token',
  isPortalLogin: () => false,
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ favouriteItems: { value: () => [] } }),
  usePreferenceMethods: () => ({ updateModulePreference: vi.fn() }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: vi.fn() }),
}))

vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getMyAgentsApi: vi.fn().mockResolvedValue([]),
  getMyTeamsApi: vi.fn().mockResolvedValue([]),
  getCportalMyTeamsApi: vi.fn().mockResolvedValue([]),
  buildSecureImageUrl: vi.fn(),
}))

// Import once at the top level (not dynamically inside each test)
import * as mod from '../index.js'

describe('ai-chatbot index (barrel exports)', () => {
  it('exports main components', () => {
    expect(mod.AiChatbot).toBeDefined()
    expect(mod.AiChatProvider).toBeDefined()
  })

  it('exports sub-components', () => {
    expect(mod.FloatingButton).toBeDefined()
    expect(mod.ChatWindow).toBeDefined()
    expect(mod.ChatHeader).toBeDefined()
    expect(mod.ChatInput).toBeDefined()
    expect(mod.MessageList).toBeDefined()
  })

  it('exports message components', () => {
    expect(mod.UserMessage).toBeDefined()
    expect(mod.AssistantMessage).toBeDefined()
    expect(mod.StreamingMessage).toBeDefined()
    expect(mod.ToolCallMessage).toBeDefined()
    expect(mod.SystemMessage).toBeDefined()
  })

  it('exports composables', () => {
    expect(mod.useAiChat).toBeDefined()
    expect(mod.createAiChatState).toBeDefined()
    expect(mod.useAiChatActions).toBeDefined()
    expect(mod.useToolCalls).toBeDefined()
    expect(mod.useAiPanelMode).toBeDefined()
    expect(mod.usePageContext).toBeDefined()
    expect(mod.useAiAsk).toBeDefined()
    expect(typeof mod.askAi).toBe('function')
  })

  it('exports SSE services', () => {
    expect(mod.createSSEStream).toBeDefined()
    expect(mod.createEventSourceStream).toBeDefined()
  })

  it('exports types and constants', () => {
    expect(mod.AgnoEventType).toBeDefined()
    expect(mod.MessageRole).toBeDefined()
    expect(mod.MessageType).toBeDefined()
    expect(mod.AI_CHAT_INJECTION_KEY).toBeDefined()
  })

  it('exports API functions', () => {
    expect(mod.ENDPOINTS).toBeDefined()
    expect(mod.getSessionsApi).toBeDefined()
    expect(mod.deleteSessionApi).toBeDefined()
  })

  it('exports data transformers', () => {
    expect(mod.parseSSEEvent).toBeDefined()
    expect(mod.extractTextContent).toBeDefined()
    expect(mod.transformSession).toBeDefined()
  })
})
