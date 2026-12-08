import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockWs = {
  connectionState: { value: 'disconnected' },
  lastError: { value: null },
  agentInitReady: { value: null },
  connect: vi.fn().mockResolvedValue(true),
  disconnect: vi.fn(),
  send: vi.fn(() => true),
  sendElicitationResponse: vi.fn(() => true),
  sendAgentSelection: vi.fn(() => true),
  onMessage: vi.fn(() => vi.fn()),
  subscribeToElicitation: vi.fn(),
  unsubscribeFromElicitation: vi.fn(),
}

vi.mock('../../services/websocket-service', () => ({
  getAiWebSocket: vi.fn(() => mockWs),
  ConnectionState: {
    DISCONNECTED: 'disconnected',
    CONNECTING: 'connecting',
    CONNECTED: 'connected',
    RECONNECTING: 'reconnecting',
    ERROR: 'error',
  },
  MessageType: {
    ELICITATION_REQUEST: 'elicitation_request',
    ELICITATION_RESPONSE: 'elicitation_response',
    INIT_ACK: 'init_ack',
  },
}))

vi.mock('moment', () => ({
  default: () => ({ valueOf: () => Date.now() }),
}))

// Must import after mocks
import { useAiWebSocket } from '../useAiWebSocket'

describe('useAiWebSocket', () => {
  it('returns expected API', () => {
    const ws = useAiWebSocket()
    expect(ws).toHaveProperty('isConnected')
    expect(ws).toHaveProperty('isConnecting')
    expect(ws).toHaveProperty('currentElicitation')
    expect(ws).toHaveProperty('connect')
    expect(ws).toHaveProperty('disconnect')
    expect(ws).toHaveProperty('acceptElicitation')
    expect(ws).toHaveProperty('declineElicitation')
    expect(ws).toHaveProperty('cancelElicitation')
    expect(ws).toHaveProperty('sendAgentSelection')
    expect(ws).toHaveProperty('agentInitReady')
  })

  it('currentElicitation starts null', () => {
    const ws = useAiWebSocket()
    expect(ws.currentElicitation.value).toBeNull()
  })

  it('pendingCount starts at 0', () => {
    const ws = useAiWebSocket()
    expect(ws.pendingCount.value).toBe(0)
  })

  it('acceptElicitation returns false when no current elicitation', () => {
    const ws = useAiWebSocket()
    expect(ws.acceptElicitation({})).toBe(false)
  })

  it('declineElicitation returns false when no current elicitation', () => {
    const ws = useAiWebSocket()
    expect(ws.declineElicitation()).toBe(false)
  })

  it('cancelElicitation returns false when no current elicitation', () => {
    const ws = useAiWebSocket()
    expect(ws.cancelElicitation()).toBe(false)
  })

  it('isConnected is computed from connectionState', () => {
    const ws = useAiWebSocket()
    expect(ws.isConnected.value).toBe(false)
  })

  it('isConnecting is computed from connectionState', () => {
    const ws = useAiWebSocket()
    expect(ws.isConnecting.value).toBe(false)
  })

  it('hasActiveElicitation starts false', () => {
    const ws = useAiWebSocket()
    expect(ws.hasActiveElicitation.value).toBe(false)
  })

  it('showElicitationModal starts false', () => {
    const ws = useAiWebSocket()
    expect(ws.showElicitationModal.value).toBe(false)
  })

  it('dismissModal sets showElicitationModal to false', () => {
    const ws = useAiWebSocket()
    ws.showElicitationModal.value = true
    ws.dismissModal()
    expect(ws.showElicitationModal.value).toBe(false)
  })

  it('disconnect clears elicitation state', () => {
    const ws = useAiWebSocket()
    ws.disconnect()
    expect(ws.currentElicitation.value).toBeNull()
    expect(ws.pendingElicitations.value).toEqual([])
    expect(ws.showElicitationModal.value).toBe(false)
  })

  it('unsubscribeFromElicitation clears elicitation state', () => {
    const ws = useAiWebSocket()
    ws.unsubscribeFromElicitation()
    expect(ws.currentElicitation.value).toBeNull()
    expect(ws.pendingElicitations.value).toEqual([])
  })

  it('subscribeToElicitation calls ws.subscribeToElicitation', () => {
    const ws = useAiWebSocket()
    ws.subscribeToElicitation()
    expect(mockWs.subscribeToElicitation).toHaveBeenCalled()
  })

  it('connect calls ws.onMessage and ws.connect', async () => {
    const ws = useAiWebSocket()
    await ws.connect()
    expect(mockWs.onMessage).toHaveBeenCalled()
    expect(mockWs.connect).toHaveBeenCalled()
  })

  it('sendAgentSelection delegates to ws', () => {
    const ws = useAiWebSocket()
    ws.sendAgentSelection('uuid-1', 'agent', false)
    expect(mockWs.sendAgentSelection).toHaveBeenCalledWith('uuid-1', 'agent', false)
  })

  it('connectionState is reactive ref from ws', () => {
    const ws = useAiWebSocket()
    expect(ws.connectionState.value).toBe('disconnected')
  })

  it('lastError starts null', () => {
    const ws = useAiWebSocket()
    expect(ws.lastError.value).toBeNull()
  })

  it('wsSessionId is returned from composable', () => {
    const ws = useAiWebSocket()
    // wsSessionId is returned from the WebSocket service
    // it may be undefined if not exposed by the mock
    expect(ws).toHaveProperty('wsSessionId')
  })

  it('elicitationHistory starts empty', () => {
    const ws = useAiWebSocket()
    expect(ws.elicitationHistory.value).toEqual([])
  })

  it('respond returns false when ws.sendElicitationResponse returns false', () => {
    mockWs.sendElicitationResponse.mockReturnValueOnce(false)
    const ws = useAiWebSocket()
    ws.currentElicitation.value = { id: 'req-1' }
    const result = ws.respond('req-1', 'accept', {})
    expect(result).toBe(false)
  })

  it('handleElicitationRequest queues second elicitation when current exists', () => {
    const ws = useAiWebSocket()
    // Simulate internal handleElicitationRequest by calling handleEvent via connect
    // We can test by directly invoking the message handler set via onMessage
    let capturedHandler
    mockWs.onMessage.mockImplementationOnce((fn) => { capturedHandler = fn; return vi.fn() })
    ws.connect()

    // Simulate the first elicitation request
    if (capturedHandler) {
      capturedHandler({ type: 'elicitation_request', requestId: 'req-1', request: { message: 'First', schema: {}, user_id: 'u1', session_id: 's1' } })
      // Now send a second one - should be queued
      capturedHandler({ type: 'elicitation_request', requestId: 'req-2', request: { message: 'Second', schema: {}, user_id: 'u1', session_id: 's1' } })
      expect(ws.pendingElicitations.value.length).toBe(2)
      expect(ws.currentElicitation.value.id).toBe('req-1')
      expect(ws.showElicitationModal.value).toBe(true)
    }
  })

  it('respond with decline action updates status to declined', () => {
    const ws = useAiWebSocket()
    ws.currentElicitation.value = { id: 'req-d' }
    ws.pendingElicitations.value = [{ id: 'req-d' }]
    ws.elicitationHistory.value = [{ id: 'req-d', status: 'pending' }]
    const result = ws.respond('req-d', 'decline')
    expect(result).toBe(true)
    expect(ws.elicitationHistory.value[0].status).toBe('declined')
  })

  it('respond with cancel action updates status to cancelled', () => {
    const ws = useAiWebSocket()
    ws.currentElicitation.value = { id: 'req-c' }
    ws.pendingElicitations.value = [{ id: 'req-c' }]
    ws.elicitationHistory.value = [{ id: 'req-c', status: 'pending' }]
    const result = ws.respond('req-c', 'cancel')
    expect(result).toBe(true)
    expect(ws.elicitationHistory.value[0].status).toBe('cancelled')
  })

  it('respond moves to next pending elicitation after accepting current', () => {
    const ws = useAiWebSocket()
    const second = { id: 'req-2', message: 'Next' }
    ws.currentElicitation.value = { id: 'req-1' }
    ws.pendingElicitations.value = [{ id: 'req-1' }, second]
    ws.elicitationHistory.value = [{ id: 'req-1', status: 'pending' }]
    ws.respond('req-1', 'accept', { answer: 'yes' })
    expect(ws.currentElicitation.value.id).toBe('req-2')
    expect(ws.showElicitationModal.value).toBe(true)
  })

  it('respond clears current when no more pending', () => {
    const ws = useAiWebSocket()
    ws.currentElicitation.value = { id: 'req-solo' }
    ws.pendingElicitations.value = [{ id: 'req-solo' }]
    ws.elicitationHistory.value = [{ id: 'req-solo', status: 'pending' }]
    ws.respond('req-solo', 'accept', {})
    expect(ws.currentElicitation.value).toBeNull()
    expect(ws.showElicitationModal.value).toBe(false)
  })

  it('acceptElicitation sends accept with content', () => {
    const ws = useAiWebSocket()
    ws.currentElicitation.value = { id: 'req-a' }
    ws.pendingElicitations.value = [{ id: 'req-a' }]
    ws.elicitationHistory.value = [{ id: 'req-a', status: 'pending' }]
    const result = ws.acceptElicitation({ field: 'value' })
    expect(result).toBe(true)
    expect(mockWs.sendElicitationResponse).toHaveBeenCalledWith('req-a', 'accept', { field: 'value' })
  })

  it('declineElicitation sends decline with undefined content', () => {
    const ws = useAiWebSocket()
    ws.currentElicitation.value = { id: 'req-d2' }
    ws.pendingElicitations.value = [{ id: 'req-d2' }]
    ws.elicitationHistory.value = [{ id: 'req-d2', status: 'pending' }]
    ws.declineElicitation()
    expect(mockWs.sendElicitationResponse).toHaveBeenCalledWith('req-d2', 'decline', undefined)
  })

  it('cancelElicitation sends cancel', () => {
    const ws = useAiWebSocket()
    ws.currentElicitation.value = { id: 'req-c2' }
    ws.pendingElicitations.value = [{ id: 'req-c2' }]
    ws.elicitationHistory.value = [{ id: 'req-c2', status: 'pending' }]
    ws.cancelElicitation()
    expect(mockWs.sendElicitationResponse).toHaveBeenCalledWith('req-c2', 'cancel', undefined)
  })

  it('pendingCount reflects pending elicitations array length', () => {
    const ws = useAiWebSocket()
    ws.pendingElicitations.value = [{ id: '1' }, { id: '2' }]
    expect(ws.pendingCount.value).toBe(2)
  })
})
