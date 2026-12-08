import { describe, it, expect, vi } from 'vitest'

// jsdom has no Worker, and Comlink.wrap would try to talk to a real one — both
// are stubbed so this verifies the wiring rather than the worker itself.

const wrap = vi.hoisted(() => vi.fn(() => ({ __proxy: true })))

// The global must exist before `../index` is evaluated, and ESM hoists that
// import above any top-level statement — so install it inside vi.hoisted,
// which does run first. vi.stubGlobal here would be too late.
const { FakeWorker, workerCalls } = vi.hoisted(() => {
  const workerCalls = []
  class FakeWorker {
    constructor(url, opts) {
      workerCalls.push({ url, opts })
    }
  }
  globalThis.Worker = FakeWorker
  return { FakeWorker, workerCalls }
})

vi.mock('comlink', () => ({ wrap }))

import { hierarchyWorker } from '../index'

describe('workers/index', () => {
  it('exports a comlink proxy rather than the raw worker', () => {
    expect(hierarchyWorker).toEqual({ __proxy: true })
  })

  it('wraps exactly one worker', () => {
    expect(wrap).toHaveBeenCalledTimes(1)
    expect(workerCalls).toHaveLength(1)
  })

  it('hands comlink the worker instance it created', () => {
    expect(wrap.mock.calls[0][0]).toBeInstanceOf(FakeWorker)
  })

  it('points the worker at the hierarchy comlink wrapper', () => {
    // resolved through import.meta.url, so assert on the tail of the path
    expect(String(workerCalls[0].url)).toContain('hierarchy/comlink-wrapper.js')
  })

  it('resolves the worker as an absolute URL, not a bare path', () => {
    expect(String(workerCalls[0].url)).toMatch(/^[a-z]+:/)
  })

  it('is a singleton — importing again reuses the same proxy', async () => {
    const again = await import('../index')
    expect(again.hierarchyWorker).toBe(hierarchyWorker)
    expect(wrap).toHaveBeenCalledTimes(1)
  })
})
