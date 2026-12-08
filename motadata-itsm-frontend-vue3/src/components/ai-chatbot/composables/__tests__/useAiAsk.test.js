import { describe, it, expect, vi, beforeEach } from 'vitest'
import { isReadonly } from 'vue'

import { useAiAsk, askAi } from '../useAiAsk'

describe('useAiAsk', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Module-level singleton — drain any request left by a previous test.
    useAiAsk().consumeAsk()
  })

  describe('askAi', () => {
    it('parks a request with the given text', () => {
      askAi('Investigate this request')
      expect(useAiAsk().pendingAsk.value).toMatchObject({ text: 'Investigate this request' })
    })

    it('trims surrounding whitespace', () => {
      askAi('   padded prompt   ')
      expect(useAiAsk().pendingAsk.value.text).toBe('padded prompt')
    })

    it('defaults to send: true and a 2000ms wait', () => {
      askAi('anything')
      expect(useAiAsk().pendingAsk.value).toEqual({
        text: 'anything',
        send: true,
        timeout: 2000,
      })
    })

    it('honours send: false', () => {
      askAi('fill only', { send: false })
      expect(useAiAsk().pendingAsk.value.send).toBe(false)
    })

    it('honours a custom timeout', () => {
      askAi('slow agent', { timeout: 5000 })
      expect(useAiAsk().pendingAsk.value.timeout).toBe(5000)
    })

    it('ignores an empty string', () => {
      askAi('')
      expect(useAiAsk().pendingAsk.value).toBeNull()
    })

    it('ignores a whitespace-only string', () => {
      askAi('   \n\t  ')
      expect(useAiAsk().pendingAsk.value).toBeNull()
    })

    it('ignores null', () => {
      askAi(null)
      expect(useAiAsk().pendingAsk.value).toBeNull()
    })

    it('ignores undefined', () => {
      askAi(undefined)
      expect(useAiAsk().pendingAsk.value).toBeNull()
    })

    it('creates a new object each call so an identical repeat still triggers the watcher', () => {
      askAi('same prompt')
      const first = useAiAsk().pendingAsk.value
      askAi('same prompt')
      const second = useAiAsk().pendingAsk.value
      expect(second).not.toBe(first)
      expect(second).toEqual(first)
    })

    it('the latest request replaces an unconsumed one', () => {
      askAi('first')
      askAi('second')
      expect(useAiAsk().pendingAsk.value.text).toBe('second')
    })
  })

  describe('consumeAsk', () => {
    it('returns the parked request and clears it', () => {
      askAi('do the thing')
      const { consumeAsk, pendingAsk } = useAiAsk()
      expect(consumeAsk()).toMatchObject({ text: 'do the thing' })
      expect(pendingAsk.value).toBeNull()
    })

    it('returns null when nothing is parked', () => {
      expect(useAiAsk().consumeAsk()).toBeNull()
    })

    it('a second consume returns null rather than replaying the request', () => {
      askAi('once only')
      const { consumeAsk } = useAiAsk()
      consumeAsk()
      expect(consumeAsk()).toBeNull()
    })
  })

  describe('shared state', () => {
    it('exposes pendingAsk as readonly so only askAi can park a request', () => {
      expect(isReadonly(useAiAsk().pendingAsk)).toBe(true)
    })

    it('every caller sees the same singleton, including the exported askAi', () => {
      const a = useAiAsk()
      const b = useAiAsk()
      askAi('shared')
      expect(a.pendingAsk.value).toBe(b.pendingAsk.value)
      b.consumeAsk()
      expect(a.pendingAsk.value).toBeNull()
    })

    it('returns askAi alongside the state', () => {
      const { askAi: fromComposable } = useAiAsk()
      expect(fromComposable).toBe(askAi)
    })
  })
})
