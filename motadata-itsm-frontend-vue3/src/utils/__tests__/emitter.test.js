import { describe, it, expect, vi } from 'vitest'
import emitter from '@utils/emitter'

describe('emitter', () => {
  it('exports an emitter instance', () => {
    expect(emitter).toBeDefined()
  })

  it('has on method', () => {
    expect(typeof emitter.on).toBe('function')
  })

  it('has off method', () => {
    expect(typeof emitter.off).toBe('function')
  })

  it('has emit method', () => {
    expect(typeof emitter.emit).toBe('function')
  })

  it('emits and receives events', () => {
    const handler = vi.fn()
    emitter.on('test-event', handler)
    emitter.emit('test-event', 'payload')
    expect(handler).toHaveBeenCalledWith('payload')
    emitter.off('test-event', handler)
  })

  it('removes event handlers with off', () => {
    const handler = vi.fn()
    emitter.on('remove-test', handler)
    emitter.off('remove-test', handler)
    emitter.emit('remove-test')
    expect(handler).not.toHaveBeenCalled()
  })

  it('supports multiple handlers for same event', () => {
    const handler1 = vi.fn()
    const handler2 = vi.fn()
    emitter.on('multi', handler1)
    emitter.on('multi', handler2)
    emitter.emit('multi', 'data')
    expect(handler1).toHaveBeenCalledWith('data')
    expect(handler2).toHaveBeenCalledWith('data')
    emitter.off('multi', handler1)
    emitter.off('multi', handler2)
  })
})
