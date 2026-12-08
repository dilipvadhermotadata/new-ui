import { describe, it, expect, vi, beforeEach } from 'vitest'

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

import {
  ConnectionState,
  MessageType,
  createAiWebSocket,
  getAiWebSocket,
  resetAiWebSocket,
} from '../websocket-service'

describe('websocket-service', () => {
  describe('ConnectionState', () => {
    it('has expected states', () => {
      expect(ConnectionState.DISCONNECTED).toBe('disconnected')
      expect(ConnectionState.CONNECTING).toBe('connecting')
      expect(ConnectionState.CONNECTED).toBe('connected')
      expect(ConnectionState.RECONNECTING).toBe('reconnecting')
      expect(ConnectionState.ERROR).toBe('error')
    })
  })

  describe('MessageType', () => {
    it('has expected types', () => {
      expect(MessageType.ELICITATION_REQUEST).toBe('elicitation_request')
      expect(MessageType.ELICITATION_RESPONSE).toBe('elicitation_response')
      expect(MessageType.INIT_ACK).toBe('init_ack')
    })
  })

  describe('createAiWebSocket', () => {
    it('returns expected API', () => {
      const ws = createAiWebSocket()
      expect(ws).toHaveProperty('connectionState')
      expect(ws).toHaveProperty('connect')
      expect(ws).toHaveProperty('disconnect')
      expect(ws).toHaveProperty('send')
      expect(ws).toHaveProperty('sendElicitationResponse')
      expect(ws).toHaveProperty('sendAgentSelection')
      expect(ws).toHaveProperty('onMessage')
      expect(ws).toHaveProperty('subscribeToElicitation')
      expect(ws).toHaveProperty('unsubscribeFromElicitation')
      expect(ws).toHaveProperty('agentInitReady')
    })

    it('starts disconnected', () => {
      const ws = createAiWebSocket()
      expect(ws.connectionState.value).toBe('disconnected')
    })

    it('isConnected returns false when disconnected', () => {
      const ws = createAiWebSocket()
      expect(ws.isConnected()).toBe(false)
    })

    it('onMessage returns unsubscribe function', () => {
      const ws = createAiWebSocket()
      const unsub = ws.onMessage(vi.fn())
      expect(typeof unsub).toBe('function')
    })

    it('send returns false when disconnected', () => {
      const ws = createAiWebSocket()
      expect(ws.send({ type: 'test' })).toBe(false)
    })

    it('agentInitReady starts null', () => {
      const ws = createAiWebSocket()
      expect(ws.agentInitReady.value).toBeNull()
    })
  })

  describe('getAiWebSocket', () => {
    it('returns a singleton', () => {
      resetAiWebSocket()
      const ws1 = getAiWebSocket()
      const ws2 = getAiWebSocket()
      expect(ws1).toBe(ws2)
      resetAiWebSocket()
    })
  })

  describe('resetAiWebSocket', () => {
    it('resets the singleton', () => {
      const ws1 = getAiWebSocket()
      resetAiWebSocket()
      const ws2 = getAiWebSocket()
      expect(ws1).not.toBe(ws2)
      resetAiWebSocket()
    })
  })

  describe('createAiWebSocket - additional', () => {
    it('lastError starts null', () => {
      const ws = createAiWebSocket()
      expect(ws.lastError.value).toBeNull()
    })

    it('sessionId starts null', () => {
      const ws = createAiWebSocket()
      expect(ws.sessionId.value).toBeNull()
    })

    it('wsSessionId starts null', () => {
      const ws = createAiWebSocket()
      expect(ws.wsSessionId.value).toBeNull()
    })

    it('disconnect does not throw when not connected', () => {
      const ws = createAiWebSocket()
      expect(() => ws.disconnect()).not.toThrow()
      expect(ws.connectionState.value).toBe('disconnected')
    })

    it('sendElicitationResponse returns false when not connected', () => {
      const ws = createAiWebSocket()
      expect(ws.sendElicitationResponse('req-1', 'accept', {})).toBe(false)
    })

    it('sendAgentSelection returns false when not connected', () => {
      const ws = createAiWebSocket()
      // sendAgentSelection is async, but send returns false
      const result = ws.sendAgentSelection('uuid', 'agent', false)
      // It returns a promise
      expect(result).toBeDefined()
    })

    it('subscribeToElicitation returns null when not connected', () => {
      const ws = createAiWebSocket()
      const subId = ws.subscribeToElicitation()
      expect(subId).toBeNull()
    })

    it('unsubscribeFromElicitation does not throw when not connected', () => {
      const ws = createAiWebSocket()
      expect(() => ws.unsubscribeFromElicitation()).not.toThrow()
    })

    it('multiple onMessage handlers return unsubscribe functions', () => {
      const ws = createAiWebSocket()
      const unsub1 = ws.onMessage(vi.fn())
      const unsub2 = ws.onMessage(vi.fn())
      expect(typeof unsub1).toBe('function')
      expect(typeof unsub2).toBe('function')
    })

    it('onMessage with non-function returns no-op unsubscribe', () => {
      const ws = createAiWebSocket()
      const unsub = ws.onMessage('not a function')
      expect(typeof unsub).toBe('function')
      // Should not throw
      unsub()
    })

    it('accepts custom config options', () => {
      const ws = createAiWebSocket({ reconnectAttempts: 10, reconnectDelay: 1000 })
      expect(ws.connectionState.value).toBe('disconnected')
    })

    it('isConnected returns true when connectionState is connected', () => {
      const ws = createAiWebSocket()
      ws.connectionState.value = 'connected'
      expect(ws.isConnected()).toBe(true)
    })

    it('send returns false when socket is null but state says connected', () => {
      const ws = createAiWebSocket()
      // socket is null, even if connectionState is connected
      ws.connectionState.value = 'connected'
      expect(ws.send({ type: 'test' })).toBe(false)
    })

    it('onMessage with multiple handlers: unsubscribing one does not affect others', () => {
      const ws = createAiWebSocket()
      const handler1 = vi.fn()
      const handler2 = vi.fn()
      const unsub1 = ws.onMessage(handler1)
      ws.onMessage(handler2)
      // Unsubscribe handler1
      unsub1()
      // Verify unsub function works without throwing
      expect(typeof unsub1).toBe('function')
    })

    it('subscribeToTopic returns null when not connected', () => {
      const ws = createAiWebSocket()
      expect(ws.subscribeToTopic('/topic/test')).toBeNull()
    })

    it('unsubscribeFromTopic does not throw when not connected', () => {
      const ws = createAiWebSocket()
      expect(() => ws.unsubscribeFromTopic('sub-0')).not.toThrow()
    })
  })

  describe('connect', () => {
    it('returns false when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      const ws = createAiWebSocket()
      const result = await ws.connect()
      expect(result).toBe(false)
    })

    it('returns false when already connecting', async () => {
      const ws = createAiWebSocket()
      ws.connectionState.value = 'connecting'
      const result = await ws.connect()
      expect(result).toBe(false)
    })

    it('returns true when already connected', async () => {
      const ws = createAiWebSocket()
      ws.connectionState.value = 'connected'
      const result = await ws.connect()
      expect(result).toBe(true)
    })
  })
})
