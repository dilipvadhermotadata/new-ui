import { describe, it, expect } from 'vitest'
import { isRef, isReactive } from 'vue'
import { createMockAiChat, createMountOptions } from './test-helpers.js'
import { AI_CHAT_INJECTION_KEY } from '../constants/config'

describe('ai-chatbot/__tests__/test-helpers.js', () => {
  describe('createMockAiChat', () => {
    it('returns an object with default refs and reactive position', () => {
      const m = createMockAiChat()
      expect(isRef(m.messages)).toBe(true)
      expect(isRef(m.sortedMessages)).toBe(true)
      expect(isRef(m.isStreaming)).toBe(true)
      expect(isRef(m.isOpen)).toBe(true)
      expect(isReactive(m.position)).toBe(true)
      expect(m.position.x).toBeNull()
      expect(m.position.y).toBeNull()
    })

    it('exposes action stubs as functions', () => {
      const m = createMockAiChat()
      for (const fn of [
        'sendMessage',
        'stopGeneration',
        'clearChat',
        'cancelRun',
        'setSessionId',
        'startNewSession',
        'open',
        'close',
        'minimize',
        'maximize',
        'toggle',
        'setPosition',
        'fillInput',
        'clearPendingInput',
        'setSelectedAgentUuid',
        'setSelectedType',
        'setSelectedAgent',
        'togglePanelMode',
        'setPanelMode',
        'setPageContext',
        'updatePageContext',
        'clearPageContext',
      ]) {
        expect(typeof m[fn]).toBe('function')
      }
    })

    it('async session actions return promises', async () => {
      const m = createMockAiChat()
      await expect(m.loadSession()).resolves.toBeNull()
      const list = await m.listSessions()
      expect(list).toEqual({ items: [], total: 0 })
      await expect(m.removeSession()).resolves.toBe(false)
      await expect(m.updateSessionName()).resolves.toBeNull()
    })

    it('provides toolCalls and webSocket sub-systems', () => {
      const m = createMockAiChat()
      expect(isRef(m.toolCalls.hasActiveToolCalls)).toBe(true)
      expect(isRef(m.webSocket.isConnected)).toBe(true)
      expect(m.webSocket.acceptElicitation()).toBe(true)
      expect(m.webSocket.declineElicitation()).toBe(true)
      expect(m.webSocket.cancelElicitation()).toBe(true)
    })

    it('webSocket.connect resolves', async () => {
      const m = createMockAiChat()
      await expect(m.webSocket.connect()).resolves.toBeUndefined()
    })

    it('accepts overrides and merges them on top', () => {
      const m = createMockAiChat({ sessionId: 'override-sid', open: () => 'overridden' })
      expect(m.sessionId).toBe('override-sid')
      expect(m.open()).toBe('overridden')
    })
  })

  describe('createMountOptions', () => {
    it('returns mount options object with provide and stubs', () => {
      const opts = createMountOptions()
      expect(opts.global).toBeDefined()
      expect(opts.global.provide[AI_CHAT_INJECTION_KEY]).toBeDefined()
      expect(opts.global.stubs.AiGradientIcon).toBeDefined()
      expect(opts.global.stubs.ChatBody).toBeDefined()
      expect(opts.global.stubs.MessageList).toBeDefined()
    })

    it('propagates aiChatOverrides into the provided mock', () => {
      const opts = createMountOptions({ aiChatOverrides: { sessionId: 's1' } })
      const provided = opts.global.provide[AI_CHAT_INJECTION_KEY]
      expect(provided.sessionId).toBe('s1')
    })

    it('allows extra global stubs via overrides.global', () => {
      const opts = createMountOptions({
        global: { stubs: { MyExtra: { template: '<div />' } } },
      })
      expect(opts.global.stubs.MyExtra).toBeDefined()
    })

    it('allows passing mountOptions overrides at root', () => {
      const opts = createMountOptions({ mountOptions: { props: { foo: 'bar' } } })
      expect(opts.props).toEqual({ foo: 'bar' })
    })
  })
})
