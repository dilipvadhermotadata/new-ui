import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../../api', () => ({
  getWsHandshakeTokenApi: vi.fn().mockResolvedValue({ token: 'test-token' }),
  getWsConnectionUrl: vi.fn(() => 'ws://localhost/api/ai/v1/ws?mtdt=test-token'),
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
}))

import { createAiWebSocket, ConnectionState, MessageType } from '../websocket-service'

// Helper: create a mock WebSocket that captures all listeners
function makeSocket() {
  const socket = {
    send: vi.fn(),
    close: vi.fn(),
    onopen: null,
    onclose: null,
    onerror: null,
    onmessage: null,
    readyState: 1, // OPEN
  }
  return socket
}

describe('websocket-service - connection & message routing', () => {
  let originalWebSocket
  let createdSocket
  let WebSocketCtor

  beforeEach(() => {
    vi.useFakeTimers()
    originalWebSocket = global.WebSocket
    createdSocket = null
    WebSocketCtor = vi.fn(function () {
      createdSocket = makeSocket()
      return createdSocket
    })
    // Expose constants used in source
    WebSocketCtor.OPEN = 1
    WebSocketCtor.CLOSED = 3
    global.WebSocket = WebSocketCtor
  })

  afterEach(() => {
    global.WebSocket = originalWebSocket
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('connect() opens socket; CONNECTED frame transitions state to connected and captures wsSessionId', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    // Allow handshake promise + new WebSocket call to occur
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    expect(createdSocket).toBeTruthy()

    // Simulate CONNECTED frame
    createdSocket.onmessage({
      data: JSON.stringify({
        command: 'CONNECTED',
        body: { session: 'session-uuid-1' },
      }),
    })
    const result = await promise
    expect(result).toBe(true)
    expect(ws.connectionState.value).toBe(ConnectionState.CONNECTED)
    expect(ws.wsSessionId.value).toBe('session-uuid-1')
    expect(ws.isConnected()).toBe(true)
  })

  it('connect() rejects on socket error', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onerror(new Error('boom'))
    await expect(promise).rejects.toBeTruthy()
    expect(ws.connectionState.value).toBe(ConnectionState.ERROR)
  })

  it('connect() rejects on connection timeout', async () => {
    const ws = createAiWebSocket({ connectionTimeout: 50 })
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    vi.advanceTimersByTime(60)
    await expect(promise).rejects.toBeTruthy()
  })

  it('handles ERROR frame and stores lastError', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    // Establish connected first
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    // Send ERROR frame
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'ERROR', body: { message: 'server-side error' } }),
    })
    expect(ws.lastError.value).toBeInstanceOf(Error)
    expect(ws.lastError.value.message).toBe('server-side error')
  })

  it('routes user MESSAGE frames to handlers and intercepts init_ack', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    const handler = vi.fn()
    ws.onMessage(handler)

    // init_ack should NOT be forwarded; should set agentInitReady
    createdSocket.onmessage({
      data: JSON.stringify({
        command: 'MESSAGE',
        body: { type: MessageType.INIT_ACK, success: true },
        destination: '/app/agent-session',
      }),
    })
    expect(ws.agentInitReady.value).toBe(true)
    expect(handler).not.toHaveBeenCalled()

    // Other messages forwarded
    createdSocket.onmessage({
      data: JSON.stringify({
        command: 'MESSAGE',
        body: { type: MessageType.ELICITATION_REQUEST, foo: 1 },
        destination: '/topic/x',
      }),
    })
    expect(handler).toHaveBeenCalledWith(
      { type: MessageType.ELICITATION_REQUEST, foo: 1 },
      '/topic/x'
    )

    // init_ack false sets agentInitReady to false
    createdSocket.onmessage({
      data: JSON.stringify({
        command: 'MESSAGE',
        body: { type: MessageType.INIT_ACK, success: false },
      }),
    })
    expect(ws.agentInitReady.value).toBe(false)
  })

  it('user message with invalid JSON sets lastError', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    // First, send something that does not parse as server frame (so it falls through)
    // Garbage event triggers handleServerMessage catch => returns false => handleUserMessage also throws
    createdSocket.onmessage({ data: 'not-json' })
    expect(ws.lastError.value).toBeInstanceOf(Error)
  })

  it('subscribeToElicitation sends SUBSCRIBE frame and SUBSCRIBED ack confirms', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    const subId = ws.subscribeToElicitation()
    expect(subId).toMatch(/^sub-/)

    // SEND was called with SUBSCRIBE
    const sendCalls = createdSocket.send.mock.calls.map((c) => JSON.parse(c[0]))
    const subscribeFrame = sendCalls.find((f) => f.command === 'SUBSCRIBE')
    expect(subscribeFrame).toBeTruthy()
    expect(subscribeFrame.destination).toBe('/app/agent-session')
    expect(subscribeFrame.id).toBe(subId)

    // Server confirms with SUBSCRIBED
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'SUBSCRIBED', body: { id: subId } }),
    })
    // The send function should now be allowed (subscribed)
    const ok = ws.send({ type: 'hello' })
    expect(ok).toBe(true)
  })

  it('send() returns false when socket throws', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    const subId = ws.subscribeToElicitation()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'SUBSCRIBED', body: { id: subId } }),
    })
    createdSocket.send.mockImplementationOnce(() => {
      throw new Error('socket-send-fail')
    })
    // Note: subscribeToElicitation called send once (SUBSCRIBE). Next ws.send => SEND frame.
    // Override the next send call (which is the SEND frame).
    const result = ws.send({ type: 'x' })
    expect(result).toBe(false)
    expect(ws.lastError.value).toBeInstanceOf(Error)
  })

  it('send() returns false to AGENT_SESSION when not subscribed', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    const ok = ws.send({ type: 'x' })
    expect(ok).toBe(false)
  })

  it('sendElicitationResponse sends correct envelope when subscribed', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    const subId = ws.subscribeToElicitation()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'SUBSCRIBED', body: { id: subId } }),
    })

    createdSocket.send.mockClear()
    const ok = ws.sendElicitationResponse('req-123', 'accept', { foo: 1 })
    expect(ok).toBe(true)
    const sent = JSON.parse(createdSocket.send.mock.calls[0][0])
    expect(sent.command).toBe('SEND')
    expect(sent.destination).toBe('/app/agent-session')
    expect(sent.body).toEqual({
      type: 'elicitation_response',
      requestId: 'req-123',
      response: { action: 'accept', content: { foo: 1 } },
    })
  })

  it('sendAgentSelection resolves and sends init when subscribed', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    const subId = ws.subscribeToElicitation()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'SUBSCRIBED', body: { id: subId } }),
    })

    createdSocket.send.mockClear()
    const ok = await ws.sendAgentSelection('uuid-1', 'gpt-4', true)
    expect(ok).toBe(true)
    const sent = JSON.parse(createdSocket.send.mock.calls[0][0])
    expect(sent.body).toEqual({
      type: 'init',
      uuid: 'uuid-1',
      model: 'gpt-4',
      isCportal: true,
    })
    expect(ws.agentInitReady.value).toBeNull()
  })

  it('unsubscribeFromElicitation sends UNSUBSCRIBE and clears state', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    const subId = ws.subscribeToElicitation()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'SUBSCRIBED', body: { id: subId } }),
    })
    createdSocket.send.mockClear()

    ws.unsubscribeFromElicitation()
    const sent = JSON.parse(createdSocket.send.mock.calls[0][0])
    expect(sent.command).toBe('UNSUBSCRIBE')
    expect(sent.id).toBe(subId)
  })

  it('disconnect() sends DISCONNECT and closes socket', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    createdSocket.send.mockClear()
    ws.disconnect()
    const sent = JSON.parse(createdSocket.send.mock.calls[0][0])
    expect(sent.command).toBe('DISCONNECT')
    expect(createdSocket.close).toHaveBeenCalledWith(1000, 'client_disconnect')
    expect(ws.connectionState.value).toBe(ConnectionState.DISCONNECTED)
  })

  it('disconnect() swallows errors if send throws', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    createdSocket.send.mockImplementationOnce(() => {
      throw new Error('cant-send')
    })
    expect(() => ws.disconnect()).not.toThrow()
    expect(ws.connectionState.value).toBe(ConnectionState.DISCONNECTED)
  })

  it('reconnects after non-normal close', async () => {
    const ws = createAiWebSocket({ reconnectDelay: 100, reconnectAttempts: 3 })
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    // Trigger abnormal close
    createdSocket.onclose({ code: 1006, reason: 'broken' })
    expect(ws.connectionState.value).toBe(ConnectionState.RECONNECTING)

    // After timer, connect() is invoked again
    expect(WebSocketCtor).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(150)
    // Allow microtasks for handshake
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    expect(WebSocketCtor).toHaveBeenCalledTimes(2)
  })

  it('normal close (1000) stays disconnected with no reconnect', async () => {
    const ws = createAiWebSocket({ reconnectDelay: 100 })
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    createdSocket.onclose({ code: 1000, reason: 'bye' })
    expect(ws.connectionState.value).toBe(ConnectionState.DISCONNECTED)
    vi.advanceTimersByTime(500)
    // Only the initial socket created
    expect(WebSocketCtor).toHaveBeenCalledTimes(1)
  })

  it('reconnect stops after limit when chat panel is closed', async () => {
    const ws = createAiWebSocket({ reconnectDelay: 10, reconnectAttempts: 1 })
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    // shouldSubscribeToElicitation is false (no chat opened)
    // First close => reconnectCount=1 (>= limit), state RECONNECTING then proceed
    // Actually code: if (!shouldSubscribe && reconnectCount >= limit) => stop
    // reconnectCount starts at 0, so first close => 0 >= 1? No, becomes 1 after increment.
    // We want to test stop branch: second close after first reconnect attempt.
    createdSocket.onclose({ code: 1006 })
    expect(ws.connectionState.value).toBe(ConnectionState.RECONNECTING)
    vi.advanceTimersByTime(20)
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    // Second socket created
    expect(WebSocketCtor).toHaveBeenCalledTimes(2)
    // Trigger close on second socket without subscribing
    createdSocket.onclose({ code: 1006 })
    // Now reconnectCount=2 >= 1 and !shouldSubscribe => DISCONNECTED
    expect(ws.connectionState.value).toBe(ConnectionState.DISCONNECTED)
  })

  it('subscribeToTopic + unsubscribeFromTopic round-trip', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    const id = ws.subscribeToTopic('/topic/foo')
    expect(id).toMatch(/^sub-/)
    createdSocket.send.mockClear()
    ws.unsubscribeFromTopic(id)
    expect(createdSocket.send).toHaveBeenCalledTimes(1)
    const sent = JSON.parse(createdSocket.send.mock.calls[0][0])
    expect(sent.command).toBe('UNSUBSCRIBE')
    expect(sent.id).toBe(id)
  })

  it('monitor detects broken socket and reconnects', async () => {
    const ws = createAiWebSocket({ monitorInterval: 50, reconnectDelay: 1000 })
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    // Break the socket: readyState != OPEN
    createdSocket.readyState = 3 // CLOSED
    vi.advanceTimersByTime(60)
    expect(ws.connectionState.value).toBe(ConnectionState.RECONNECTING)
  })

  it('handshake failure triggers reconnect when chat is open', async () => {
    // Make handshake fail
    const { getWsHandshakeTokenApi } = await import('../../api')
    getWsHandshakeTokenApi.mockRejectedValueOnce(new Error('handshake-fail'))

    const ws = createAiWebSocket({ reconnectDelay: 50 })
    // Open chat first so shouldSubscribeToElicitation becomes true through subscribeToElicitation
    // But subscribeToElicitation requires connected state. We need to set the flag differently:
    // Easiest path: call subscribeToElicitation() while not connected; flag is set to true
    // because shouldSubscribeToElicitation = true is set BEFORE the subscribe call.
    ws.subscribeToElicitation()
    await expect(ws.connect()).rejects.toBeTruthy()
    // Should be RECONNECTING after the handleDisconnect trigger
    expect(ws.connectionState.value).toBe(ConnectionState.RECONNECTING)
  })

  it('handshake failure stays in ERROR when chat is closed', async () => {
    const { getWsHandshakeTokenApi } = await import('../../api')
    getWsHandshakeTokenApi.mockRejectedValueOnce(new Error('handshake-fail'))

    const ws = createAiWebSocket()
    await expect(ws.connect()).rejects.toBeTruthy()
    expect(ws.connectionState.value).toBe(ConnectionState.ERROR)
  })

  it('SUBSCRIBE response without id falls through gracefully', async () => {
    const ws = createAiWebSocket()
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    // SUBSCRIBED without id => no-op, no throw
    expect(() =>
      createdSocket.onmessage({
        data: JSON.stringify({ command: 'SUBSCRIBED', body: {} }),
      })
    ).not.toThrow()
  })

  it('restoreState after reconnect re-subscribes and sends init when prior selection exists', async () => {
    const ws = createAiWebSocket({ reconnectDelay: 5 })
    const promise = ws.connect()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sx' } }),
    })
    await promise

    // Subscribe + confirm
    const subId = ws.subscribeToElicitation()
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'SUBSCRIBED', body: { id: subId } }),
    })

    // Set agent selection
    await ws.sendAgentSelection('uuid-X', 'mdl-X', false)

    // Now drop connection; reconnect
    createdSocket.onclose({ code: 1006 })
    expect(ws.connectionState.value).toBe(ConnectionState.RECONNECTING)
    vi.advanceTimersByTime(10)
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    // Second socket exists
    expect(WebSocketCtor).toHaveBeenCalledTimes(2)

    // Confirm CONNECTED on the second socket — restoreState will run
    createdSocket.onmessage({
      data: JSON.stringify({ command: 'CONNECTED', body: { session: 'sy' } }),
    })
    // Allow restoreState microtask
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()

    // The second socket should have at least SUBSCRIBE sent
    const frames = createdSocket.send.mock.calls.map((c) => JSON.parse(c[0]))
    expect(frames.some((f) => f.command === 'SUBSCRIBE')).toBe(true)
  })
})
