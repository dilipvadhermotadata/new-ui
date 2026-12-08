import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('../../../api/superseded-api', () => ({
  getSupersededApi: vi.fn(),
  getSupersededByApi: vi.fn(),
}))

import { getSupersededApi, getSupersededByApi } from '../../../api/superseded-api'
import { useSupersededChildren, cacheKey } from '../superseded-children.js'
import { DOWN, UP } from '../superseded-layout.js'

const flush = async () => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve()
  await nextTick()
}

describe('useSupersededChildren', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getSupersededApi.mockResolvedValue({ items: [{ uuid: 'a' }, { uuid: 'b' }] })
    getSupersededByApi.mockResolvedValue({ items: [{ uuid: 'c' }] })
  })

  it('reports unknown children before the probe answers', () => {
    const { childrenOf } = useSupersededChildren()
    expect(childrenOf(DOWN, 'x')).toBeUndefined()
  })

  it('caches the children a probe returns', async () => {
    const { load, childrenOf } = useSupersededChildren()
    load(DOWN, 'x')
    await flush()
    expect(childrenOf(DOWN, 'x')).toEqual([{ uuid: 'a' }, { uuid: 'b' }])
  })

  it('picks the endpoint matching the direction', async () => {
    const { load, childrenOf } = useSupersededChildren()
    load(UP, 'x')
    await flush()
    expect(getSupersededByApi).toHaveBeenCalledWith('x')
    expect(getSupersededApi).not.toHaveBeenCalled()
    expect(childrenOf(UP, 'x')).toEqual([{ uuid: 'c' }])
  })

  it('keeps the two directions apart for the same patch', async () => {
    const { load, childrenOf } = useSupersededChildren()
    load(DOWN, 'x')
    load(UP, 'x')
    await flush()
    expect(childrenOf(DOWN, 'x')).toHaveLength(2)
    expect(childrenOf(UP, 'x')).toHaveLength(1)
  })

  it('probes a given node only once, however often it is asked', async () => {
    const { load } = useSupersededChildren()
    load(DOWN, 'x')
    load(DOWN, 'x')
    await flush()
    load(DOWN, 'x')
    await flush()
    expect(getSupersededApi).toHaveBeenCalledTimes(1)
  })

  it('treats a failed probe as no children rather than retrying forever', async () => {
    getSupersededApi.mockRejectedValue(new Error('boom'))
    const { load, childrenOf } = useSupersededChildren()
    load(DOWN, 'x')
    await flush()
    expect(childrenOf(DOWN, 'x')).toEqual([])
    load(DOWN, 'x')
    await flush()
    expect(getSupersededApi).toHaveBeenCalledTimes(1)
  })

  it('caps how many probes are in flight at once', async () => {
    let active = 0
    let peak = 0
    getSupersededApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          active += 1
          peak = Math.max(peak, active)
          setTimeout(() => {
            active -= 1
            resolve({ items: [] })
          }, 0)
        })
    )
    const { load } = useSupersededChildren()
    for (let i = 0; i < 30; i += 1) load(DOWN, `n${i}`)
    await vi.waitFor(() => expect(getSupersededApi).toHaveBeenCalledTimes(30))
    expect(peak).toBeLessThanOrEqual(6)
  })

  it('builds a direction-scoped cache key', () => {
    expect(cacheKey(DOWN, 'x')).toBe(`${DOWN}:x`)
    expect(cacheKey(UP, 'x')).not.toBe(cacheKey(DOWN, 'x'))
  })
})
