import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('moment', () => ({
  default: () => ({ valueOf: () => Date.now() }),
}))

vi.mock('../useAiPanelMode', () => ({
  useAiPanelMode: () => ({
    isPanelMode: { value: false },
    isOpen: { value: false },
    setIsPanelMode: vi.fn(),
    setIsOpen: vi.fn(),
  }),
}))

vi.mock('../../services/sse-service', () => ({
  createSSEStream: vi.fn(() => ({ abort: vi.fn() })),
}))

vi.mock('../../api', () => ({
  getAgentRunUrl: vi.fn((id) => `/api/ai/v1/agents/${id}/runs`),
  getTeamRunUrl: vi.fn((id) => `/api/ai/v1/teams/${id}/runs`),
  getRunContinueUrl: vi.fn((type, id, runId) => `/api/ai/v1/${type}s/${id}/runs/${runId}/continue`),
  cancelAgentRunApi: vi.fn().mockResolvedValue({}),
  cancelTeamRunApi: vi.fn().mockResolvedValue({}),
  getSessionsApi: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
  getSessionRunsApi: vi.fn().mockResolvedValue([]),
  deleteSessionApi: vi.fn().mockResolvedValue({}),
  renameSessionApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getAiStudioToolsSupportedDataApi: vi.fn().mockResolvedValue({ toolsByModule: {} }),
}))

vi.mock('@data/ai-chat', () => ({
  extractTextContent: vi.fn(),
  extractToolCallInfo: vi.fn(),
  extractReasoningInfo: vi.fn(),
  transformSessionRuns: vi.fn(() => []),
  transformSessionList: vi.fn((r) => ({ items: [], total: 0, page: 1, limit: 20 })),
  getSessionIdFromRuns: vi.fn(),
}))

vi.mock('../../utils/websocket-helpers', () => ({
  createInitSender: vi.fn(() => vi.fn().mockResolvedValue(false)),
}))

import { useAiChatActions } from '../useAiChatActions'
import { createAiChatState } from '../useAiChatState'

describe('useAiChatActions', () => {
  function setup(config = {}) {
    const chatState = createAiChatState()
    const actions = useAiChatActions(chatState, config)
    return { chatState, actions }
  }

  it('returns expected API', () => {
    const { actions } = setup()
    expect(actions).toHaveProperty('sendMessage')
    expect(actions).toHaveProperty('stopGeneration')
    expect(actions).toHaveProperty('clearChat')
    expect(actions).toHaveProperty('cancelRun')
    expect(actions).toHaveProperty('sessionId')
    expect(actions).toHaveProperty('currentRunId')
    expect(actions).toHaveProperty('toolCalls')
    expect(actions).toHaveProperty('continueRun')
    expect(actions).toHaveProperty('loadSession')
    expect(actions).toHaveProperty('listSessions')
    expect(actions).toHaveProperty('startNewSession')
    expect(actions).toHaveProperty('availableTools')
  })

  it('sessionId starts null', () => {
    const { actions } = setup()
    expect(actions.sessionId.value).toBeNull()
  })

  it('setSessionId sets the session', () => {
    const { actions } = setup()
    actions.setSessionId('s1')
    expect(actions.sessionId.value).toBe('s1')
  })

  it('clearChat resets state', () => {
    const { actions, chatState } = setup()
    chatState.addUserMessage('hi')
    actions.setSessionId('s1')
    actions.clearChat()
    expect(chatState.messages.value.length).toBe(0)
    expect(actions.sessionId.value).toBeNull()
  })

  it('startNewSession clears messages and session', () => {
    const { actions, chatState } = setup()
    chatState.addUserMessage('hi')
    actions.setSessionId('s1')
    actions.startNewSession()
    expect(chatState.messages.value.length).toBe(0)
    expect(actions.sessionId.value).toBeNull()
  })

  it('sendMessage does nothing with empty content', async () => {
    const { actions, chatState } = setup()
    await actions.sendMessage('')
    await actions.sendMessage('  ')
    await actions.sendMessage(null)
    expect(chatState.messages.value.length).toBe(0)
  })

  it('sendMessage does nothing when no license', async () => {
    const { actions, chatState } = setup({ hasLicense: ref(false) })
    await actions.sendMessage('test')
    expect(chatState.messages.value.length).toBe(0)
  })

  it('currentRunId starts null', () => {
    const { actions } = setup()
    expect(actions.currentRunId.value).toBeNull()
  })

  it('stopGeneration resets streaming state', () => {
    const { actions, chatState } = setup()
    chatState.addUserMessage('hi')
    actions.stopGeneration()
    expect(chatState.streamingState.value).toBe('idle')
  })

  it('cancelRun does nothing when no runId', async () => {
    const { actions } = setup()
    // Should not throw
    await actions.cancelRun()
  })

  it('cancelRun does nothing without license', async () => {
    const { actions } = setup({ hasLicense: ref(false) })
    await actions.cancelRun()
  })

  it('toolCalls sub-composable is accessible', () => {
    const { actions } = setup()
    expect(actions.toolCalls).toBeDefined()
    expect(actions.toolCalls).toHaveProperty('handleToolCallStart')
    expect(actions.toolCalls).toHaveProperty('handleToolCallEnd')
  })

  it('availableTools starts empty', () => {
    const { actions } = setup()
    expect(actions.availableTools.value).toEqual([])
  })

  it('fetchTools populates availableTools', async () => {
    const { actions } = setup()
    await actions.fetchTools()
    // Since the mock returns empty toolsByModule, tools should remain empty
    expect(actions.availableTools.value).toEqual([])
  })

  it('loadSession is a function', () => {
    const { actions } = setup()
    expect(typeof actions.loadSession).toBe('function')
  })

  it('listSessions is a function', () => {
    const { actions } = setup()
    expect(typeof actions.listSessions).toBe('function')
  })

  it('removeSession is a function', () => {
    const { actions } = setup()
    expect(typeof actions.removeSession).toBe('function')
  })

  it('updateSessionName is a function', () => {
    const { actions } = setup()
    expect(typeof actions.updateSessionName).toBe('function')
  })

  it('sendMessage adds user message and starts streaming', async () => {
    const { actions, chatState } = setup()
    // createSSEStream is mocked, so sendMessage won't wait forever
    await actions.sendMessage('Hello AI')
    expect(chatState.messages.value.length).toBe(1)
    expect(chatState.messages.value[0].content).toBe('Hello AI')
  })

  it('sendMessage trims whitespace', async () => {
    const { actions, chatState } = setup()
    await actions.sendMessage('  Hello  ')
    expect(chatState.messages.value[0].content).toBe('Hello')
  })

  it('clearChat stops generation and clears messages', () => {
    const { actions, chatState } = setup()
    chatState.addUserMessage('test')
    actions.setSessionId('s1')
    actions.clearChat()
    expect(chatState.messages.value.length).toBe(0)
    expect(actions.sessionId.value).toBeNull()
  })

  it('sendMessage uses team run url when selectedType is team', async () => {
    const { createSSEStream } = await import('../../services/sse-service')
    const { getTeamRunUrl } = await import('../../api')
    const { actions, chatState } = setup()
    chatState.selectedType.value = 'team'
    chatState.selectedAgentUuid.value = 'team-uuid'
    await actions.sendMessage('Hello team')
    expect(getTeamRunUrl).toHaveBeenCalledWith('team-uuid')
  })

  it('sendMessage uses agent run url when selectedType is agent', async () => {
    const { getAgentRunUrl } = await import('../../api')
    const { actions, chatState } = setup()
    chatState.selectedType.value = 'agent'
    chatState.selectedAgentUuid.value = 'agent-uuid'
    await actions.sendMessage('Hello agent')
    expect(getAgentRunUrl).toHaveBeenCalledWith('agent-uuid')
  })

  it('cancelRun calls cancelTeamRunApi for team type', async () => {
    const { cancelTeamRunApi } = await import('../../api')
    const { actions, chatState } = setup()
    chatState.selectedType.value = 'team'
    actions.currentRunId.value = 'run-1'
    await actions.cancelRun()
    expect(cancelTeamRunApi).toHaveBeenCalled()
  })

  it('cancelRun calls cancelAgentRunApi for agent type', async () => {
    const { cancelAgentRunApi } = await import('../../api')
    const { actions, chatState } = setup()
    chatState.selectedType.value = 'agent'
    actions.currentRunId.value = 'run-agent-1'
    await actions.cancelRun()
    expect(cancelAgentRunApi).toHaveBeenCalled()
  })

  it('fetchTools populates availableTools when modules exist', async () => {
    const { getAiStudioToolsSupportedDataApi } =
      await import('@/modules/ai-management/ai-management-api')
    getAiStudioToolsSupportedDataApi.mockResolvedValueOnce({
      toolsByModule: {
        module1: [{ id: 't1', name: 'Tool1' }],
        module2: [{ id: 't2', name: 'Tool2' }],
      },
    })
    const { actions } = setup()
    await actions.fetchTools()
    expect(actions.availableTools.value.length).toBe(2)
  })

  it('fetchTools silently handles API errors', async () => {
    const { getAiStudioToolsSupportedDataApi } =
      await import('@/modules/ai-management/ai-management-api')
    getAiStudioToolsSupportedDataApi.mockRejectedValueOnce(new Error('API down'))
    const { actions } = setup()
    await expect(actions.fetchTools()).resolves.not.toThrow()
    expect(actions.availableTools.value).toEqual([])
  })

  it('stopGeneration resets currentRunId', () => {
    const { actions } = setup()
    actions.currentRunId.value = 'run-123'
    actions.stopGeneration()
    expect(actions.currentRunId.value).toBeNull()
  })

  it('sendMessage passes pageContext when getPageContext returns value', async () => {
    const { createSSEStream } = await import('../../services/sse-service')
    const pageCtx = { module_name: 'request', id: 1 }
    const { actions, chatState } = setup({ getPageContext: () => pageCtx })
    await actions.sendMessage('Hello with context')
    expect(createSSEStream).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({ context: pageCtx }),
      })
    )
  })

  it('sendMessage includes X-WS-Session-Id header when getWsSessionId returns a value', async () => {
    const { createSSEStream } = await import('../../services/sse-service')
    const { actions } = setup({ getWsSessionId: () => 'ws-session-id-123' })
    await actions.sendMessage('Hello ws header')
    expect(createSSEStream).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: expect.objectContaining({ 'X-WS-Session-Id': 'ws-session-id-123' }),
      })
    )
  })

  function pausedRun(chatState) {
    return chatState.addMessage('assistant', '', 'paused_run', {
      runId: 'run-9',
      sessionId: 'session-9',
      agentType: 'team',
      agentId: 'team-9',
      requirements: [{ id: 'req-1' }],
      decisions: null,
    })
  }

  it('continueRun posts the answers to the team and run that paused', async () => {
    const { createSSEStream } = await import('../../services/sse-service')
    const { actions, chatState } = setup()
    chatState.setSelectedType('agent')
    const message = pausedRun(chatState)

    actions.continueRun(message, [{ id: 'req-1', confirmed: true }])

    expect(createSSEStream).toHaveBeenLastCalledWith(
      expect.objectContaining({
        url: '/api/ai/v1/teams/team-9/runs/run-9/continue',
        body: {
          stream: true,
          session_id: 'session-9',
          decisions: [{ id: 'req-1', confirmed: true }],
        },
      })
    )
    expect(chatState.messages.value.at(-1).metadata.decisions).toEqual([
      { id: 'req-1', confirmed: true },
    ])
  })

  it('continueRun of a run loaded from history uses the chat it was loaded into', async () => {
    const { createSSEStream } = await import('../../services/sse-service')
    const { actions, chatState } = setup()
    actions.sessionId.value = 'session-loaded'
    const message = pausedRun(chatState)
    message.metadata.sessionId = undefined

    actions.continueRun(message, [{ id: 'req-1', confirmed: true }])

    expect(createSSEStream).toHaveBeenLastCalledWith(
      expect.objectContaining({
        body: {
          stream: true,
          session_id: 'session-loaded',
          decisions: [{ id: 'req-1', confirmed: true }],
        },
      })
    )
  })

  it('continueRun puts the question back when the request fails', async () => {
    const { createSSEStream } = await import('../../services/sse-service')
    const { actions, chatState } = setup()
    const message = pausedRun(chatState)

    actions.continueRun(message, [{ id: 'req-1', confirmed: true }])
    createSSEStream.mock.lastCall[0].onError(new Error('SSE connection failed: 409 Conflict'))

    expect(chatState.messages.value.at(-1).metadata.decisions).toBeNull()
  })

  it('a message sent while a run waits marks that run skipped', async () => {
    const { actions, chatState } = setup()
    const message = pausedRun(chatState)

    await actions.sendMessage('never mind')

    const skipped = chatState.messages.value.find((m) => m.id === message.id)
    expect(skipped.metadata).toMatchObject({ decisions: [], skipped: true })
  })

  // PR 246 review: Stop, then a quick new message; the stopped stream finishing late must not kill the new one.
  it('a stream that was replaced cannot end the current run when it finishes late', async () => {
    const { createSSEStream } = await import('../../services/sse-service')
    const { actions } = setup()

    await actions.sendMessage('first')
    const stale = createSSEStream.mock.lastCall[0]
    actions.stopGeneration()
    await actions.sendMessage('second')
    const current = createSSEStream.mock.results.at(-1).value

    stale.onComplete()
    stale.onError(new Error('late'))

    expect(current.abort).not.toHaveBeenCalled()
  })

  // PR 246 review: once the continuation streamed, the run is no longer paused; reopening allows a second /continue.
  it('continueRun keeps the card answered when the continuation fails after it started', async () => {
    const { createSSEStream } = await import('../../services/sse-service')
    const { actions, chatState } = setup()
    const message = pausedRun(chatState)
    const decisions = [{ id: 'req-1', confirmed: true }]

    actions.continueRun(message, decisions)
    const { onEvent, onError } = createSSEStream.mock.lastCall[0]
    onEvent({ type: 'NotHandledHere' })
    onError(new Error('network lost'))

    expect(chatState.messages.value.find((m) => m.id === message.id).metadata.decisions).toEqual(
      decisions
    )
  })
})
