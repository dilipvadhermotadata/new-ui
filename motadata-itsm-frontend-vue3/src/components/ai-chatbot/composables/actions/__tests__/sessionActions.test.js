import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('../../../api', () => ({
  getSessionsApi: vi.fn(),
  getSessionRunsApi: vi.fn(),
  deleteSessionApi: vi.fn(),
  renameSessionApi: vi.fn(),
}))

vi.mock('@data/ai-chat', () => ({
  transformSessionRuns: vi.fn((runs) =>
    runs.map((r) => ({ id: r.id, role: 'user', content: 'm' }))
  ),
  transformSessionList: vi.fn((list) => list.map((s) => ({ id: s.id, name: s.name }))),
  getSessionIdFromRuns: vi.fn((runs) => runs[0]?.session_id ?? null),
}))

vi.mock('../../../utils/websocket-helpers', () => ({
  createInitSender: vi.fn(() => vi.fn(() => Promise.resolve(true))),
}))

import { getSessionsApi, getSessionRunsApi, deleteSessionApi, renameSessionApi } from '../../../api'
import { createSessionActions } from '../sessionActions'

function makeDeps(overrides = {}) {
  return {
    chatState: {
      loadSessionMessages: vi.fn(),
      clearMessages: vi.fn(),
      abortSSE: vi.fn(),
      resetStreamingState: vi.fn(),
    },
    sessionId: ref(null),
    getCurrentType: vi.fn(() => 'agent'),
    getCurrentAgentId: vi.fn(() => 'agent-1'),
    hasLicense: ref(true),
    aiChat: { send: vi.fn() },
    getIsPortal: vi.fn(() => false),
    ...overrides,
  }
}

describe('createSessionActions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns the expected action methods', () => {
    const actions = createSessionActions(makeDeps())
    expect(typeof actions.loadSessionHistory).toBe('function')
    expect(typeof actions.loadSession).toBe('function')
    expect(typeof actions.listSessions).toBe('function')
    expect(typeof actions.removeSession).toBe('function')
    expect(typeof actions.updateSessionName).toBe('function')
    expect(typeof actions.startNewSession).toBe('function')
  })

  describe('loadSessionHistory', () => {
    it('returns early without calling chatState when runs is empty/null', async () => {
      const deps = makeDeps()
      const actions = createSessionActions(deps)
      await actions.loadSessionHistory(null)
      await actions.loadSessionHistory([])
      await actions.loadSessionHistory(undefined)
      expect(deps.chatState.loadSessionMessages).not.toHaveBeenCalled()
    })

    it('transforms runs and updates sessionId from response', async () => {
      const deps = makeDeps()
      const actions = createSessionActions(deps)
      const runs = [{ id: 'r1', session_id: 'sess-42' }]
      await actions.loadSessionHistory(runs)
      expect(deps.chatState.loadSessionMessages).toHaveBeenCalledTimes(1)
      expect(deps.sessionId.value).toBe('sess-42')
    })
  })

  describe('loadSession', () => {
    it('returns null when license is unavailable', async () => {
      const deps = makeDeps({ hasLicense: ref(false) })
      const actions = createSessionActions(deps)
      const result = await actions.loadSession('sess-1')
      expect(result).toBeNull()
      expect(getSessionRunsApi).not.toHaveBeenCalled()
    })

    it('returns null when no targetSessionId is provided', async () => {
      const actions = createSessionActions(makeDeps())
      expect(await actions.loadSession()).toBeNull()
      expect(await actions.loadSession(null)).toBeNull()
      expect(await actions.loadSession('')).toBeNull()
    })

    it('returns null when API throws', async () => {
      getSessionRunsApi.mockRejectedValueOnce(new Error('boom'))
      const actions = createSessionActions(makeDeps())
      const result = await actions.loadSession('sess-1')
      expect(result).toBeNull()
    })

    it('falls back to getCurrentType when no typeOverride is given', async () => {
      getSessionRunsApi.mockResolvedValueOnce([])
      const deps = makeDeps({ getCurrentType: vi.fn(() => 'agent') })
      const actions = createSessionActions(deps)
      await actions.loadSession('sess-1')
      expect(getSessionRunsApi).toHaveBeenCalledWith('sess-1', { type: 'agent' })
    })

    it('passes typeOverride to getSessionRunsApi over getCurrentType', async () => {
      getSessionRunsApi.mockResolvedValueOnce([])
      const deps = makeDeps({ getCurrentType: vi.fn(() => 'agent') })
      const actions = createSessionActions(deps)
      await actions.loadSession('sess-1', 'team')
      expect(getSessionRunsApi).toHaveBeenCalledWith('sess-1', { type: 'team' })
      expect(deps.getCurrentType).not.toHaveBeenCalled()
    })
  })

  describe('listSessions', () => {
    it('returns empty paginated shape when license is unavailable', async () => {
      const deps = makeDeps({ hasLicense: ref(false) })
      const actions = createSessionActions(deps)
      const result = await actions.listSessions()
      expect(result).toEqual({ items: [], total: 0, page: 1, limit: 20 })
      expect(getSessionsApi).not.toHaveBeenCalled()
    })

    it('forwards options as-is without injecting type/componentId (unified history)', async () => {
      getSessionsApi.mockResolvedValueOnce({ items: [], total: 0 })
      const deps = makeDeps()
      const actions = createSessionActions(deps)
      await actions.listSessions({ page: 2 })
      expect(getSessionsApi).toHaveBeenCalledWith({ page: 2 })
      const callArg = getSessionsApi.mock.calls[0][0]
      expect(callArg).not.toHaveProperty('type')
      expect(callArg).not.toHaveProperty('componentId')
    })

    it('calls getSessionsApi with empty object when no options provided', async () => {
      getSessionsApi.mockResolvedValueOnce({ items: [], total: 0 })
      const actions = createSessionActions(makeDeps())
      await actions.listSessions()
      expect(getSessionsApi).toHaveBeenCalledWith({})
    })
  })

  describe('removeSession', () => {
    it('returns false when API throws', async () => {
      deleteSessionApi.mockRejectedValueOnce(new Error('fail'))
      const actions = createSessionActions(makeDeps())
      const ok = await actions.removeSession('sess-x')
      expect(ok).toBe(false)
    })
  })

  describe('updateSessionName', () => {
    it('returns null when license is unavailable', async () => {
      const deps = makeDeps({ hasLicense: ref(false) })
      const actions = createSessionActions(deps)
      expect(await actions.updateSessionName('id', 'Name')).toBeNull()
      expect(renameSessionApi).not.toHaveBeenCalled()
    })

    it('returns null when id or newName is missing', async () => {
      const actions = createSessionActions(makeDeps())
      expect(await actions.updateSessionName(null, 'Name')).toBeNull()
      expect(await actions.updateSessionName('id', '')).toBeNull()
    })

    it('forwards type to renameSessionApi and returns updated payload', async () => {
      renameSessionApi.mockResolvedValueOnce({ id: 'sess-1', name: 'New' })
      const actions = createSessionActions(makeDeps())
      const result = await actions.updateSessionName('sess-1', 'New')
      expect(renameSessionApi).toHaveBeenCalledWith('sess-1', 'New', { type: 'agent' })
      expect(result).toEqual({ id: 'sess-1', name: 'New' })
    })
  })

  describe('startNewSession', () => {
    it('clears sessionId and messages, and stops reading the old stream', () => {
      const deps = makeDeps({ sessionId: ref('sess-old') })
      const actions = createSessionActions(deps)
      actions.startNewSession()
      expect(deps.sessionId.value).toBeNull()
      expect(deps.chatState.clearMessages).toHaveBeenCalledTimes(1)
      expect(deps.chatState.abortSSE).toHaveBeenCalledTimes(1)
      expect(deps.chatState.resetStreamingState).toHaveBeenCalledTimes(1)
    })
  })

  describe('factory dependencies', () => {
    it('does not error when aiChat or getIsPortal are omitted', () => {
      const deps = makeDeps({ aiChat: undefined, getIsPortal: undefined })
      expect(() => createSessionActions(deps)).not.toThrow()
    })
  })

  describe('loadSession - additional branches', () => {
    it('handles runs response wrapped in data property', async () => {
      getSessionRunsApi.mockResolvedValueOnce({ data: [{ id: 'r1', session_id: 'sess-data' }] })
      const deps = makeDeps()
      const actions = createSessionActions(deps)
      const result = await actions.loadSession('sess-data')
      expect(result).not.toBeNull()
      expect(deps.sessionId.value).toBe('sess-data')
    })

    it('handles runs response wrapped in runs property', async () => {
      getSessionRunsApi.mockResolvedValueOnce({ runs: [{ id: 'r1', session_id: 'sess-runs' }] })
      const deps = makeDeps()
      const actions = createSessionActions(deps)
      await actions.loadSession('sess-runs')
      expect(deps.sessionId.value).toBe('sess-runs')
    })

    it('loads session with empty runs array (no history)', async () => {
      getSessionRunsApi.mockResolvedValueOnce([])
      const deps = makeDeps()
      const actions = createSessionActions(deps)
      const result = await actions.loadSession('sess-empty')
      expect(result).not.toBeNull()
      expect(result.session_id).toBe('sess-empty')
      expect(deps.chatState.clearMessages).toHaveBeenCalled()
    })

    it('loads session with valid runs array', async () => {
      getSessionRunsApi.mockResolvedValueOnce([{ id: 'r1', session_id: 'sess-arr' }])
      const deps = makeDeps()
      const actions = createSessionActions(deps)
      const result = await actions.loadSession('sess-arr')
      expect(result).not.toBeNull()
      expect(deps.chatState.loadSessionMessages).toHaveBeenCalledTimes(1)
    })
  })

  describe('removeSession - additional branches', () => {
    it('returns false when no targetSessionId', async () => {
      const actions = createSessionActions(makeDeps())
      expect(await actions.removeSession(null)).toBe(false)
      expect(await actions.removeSession('')).toBe(false)
    })

    it('clears messages when removed session is current', async () => {
      deleteSessionApi.mockResolvedValueOnce({})
      const deps = makeDeps({ sessionId: ref('current-sess') })
      const actions = createSessionActions(deps)
      const ok = await actions.removeSession('current-sess')
      expect(ok).toBe(true)
      expect(deps.sessionId.value).toBeNull()
      expect(deps.chatState.clearMessages).toHaveBeenCalled()
    })

    it('does not clear messages when removing a different session', async () => {
      deleteSessionApi.mockResolvedValueOnce({})
      const deps = makeDeps({ sessionId: ref('current-sess') })
      const actions = createSessionActions(deps)
      const ok = await actions.removeSession('other-sess')
      expect(ok).toBe(true)
      expect(deps.chatState.clearMessages).not.toHaveBeenCalled()
    })

    it('returns false when license is unavailable', async () => {
      const deps = makeDeps({ hasLicense: ref(false) })
      const actions = createSessionActions(deps)
      expect(await actions.removeSession('sess-x')).toBe(false)
      expect(deleteSessionApi).not.toHaveBeenCalled()
    })
  })

  describe('listSessions - additional branches', () => {
    it('returns empty shape when API throws', async () => {
      getSessionsApi.mockRejectedValueOnce(new Error('network error'))
      const actions = createSessionActions(makeDeps())
      const result = await actions.listSessions()
      expect(result).toEqual({ items: [], total: 0, page: 1, limit: 20 })
    })
  })

  describe('updateSessionName - additional branches', () => {
    it('returns null when API throws', async () => {
      renameSessionApi.mockRejectedValueOnce(new Error('fail'))
      const actions = createSessionActions(makeDeps())
      const result = await actions.updateSessionName('sess-1', 'New Name')
      expect(result).toBeNull()
    })
  })

  describe('loadSessionHistory - additional branches', () => {
    it('handles transformSessionRuns throwing', async () => {
      const { transformSessionRuns } = await import('@data/ai-chat')
      transformSessionRuns.mockImplementationOnce(() => {
        throw new Error('parse error')
      })
      const deps = makeDeps()
      const actions = createSessionActions(deps)
      // Should not throw
      await expect(actions.loadSessionHistory([{ id: 'r1' }])).resolves.not.toThrow()
      expect(deps.chatState.loadSessionMessages).not.toHaveBeenCalled()
    })

    it('does not update sessionId when getSessionIdFromRuns returns null', async () => {
      const { getSessionIdFromRuns } = await import('@data/ai-chat')
      getSessionIdFromRuns.mockReturnValueOnce(null)
      const deps = makeDeps()
      const actions = createSessionActions(deps)
      await actions.loadSessionHistory([{ id: 'r1' }])
      expect(deps.sessionId.value).toBeNull()
    })
  })
})
