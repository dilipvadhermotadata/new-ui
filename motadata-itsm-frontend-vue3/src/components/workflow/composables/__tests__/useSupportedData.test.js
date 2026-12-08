/**
 * Test type: Unit (composable)
 * Covers: the sequenced remote-list fetch that replaces the drawers'
 * `watch(src, () => api().then(set).catch(noop))` pattern.
 */
import { describe, it, expect, vi } from 'vitest'
import { ref, nextTick } from 'vue'
import { useSupportedData } from '../useSupportedData'

const flush = () => new Promise((r) => setTimeout(r, 0))

describe('useSupportedData', () => {
  it('fetches immediately for a source that already has a value', async () => {
    const fetcher = vi.fn(() => Promise.resolve([{ id: 1 }]))
    const { data } = useSupportedData(ref('request'), fetcher)

    await flush()

    expect(fetcher).toHaveBeenCalledWith('request')
    expect(data.value).toEqual([{ id: 1 }])
  })

  it('starts empty and does not fetch while the source is falsy', async () => {
    const fetcher = vi.fn()
    const { data } = useSupportedData(ref(null), fetcher)

    await flush()

    expect(fetcher).not.toHaveBeenCalled()
    expect(data.value).toEqual([])
  })

  it('refetches when the source changes', async () => {
    const source = ref('request')
    const fetcher = vi.fn((m) => Promise.resolve([m]))
    const { data } = useSupportedData(source, fetcher)
    await flush()

    source.value = 'change'
    await nextTick()
    await flush()

    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(data.value).toEqual(['change'])
  })

  it('keeps the previous data when the source goes falsy, matching the old guards', async () => {
    const source = ref('request')
    const { data } = useSupportedData(source, (m) => Promise.resolve([m]))
    await flush()

    source.value = null
    await nextTick()
    await flush()

    // the drawers' `if (isAssetModule && newVal)` guards left the list alone
    expect(data.value).toEqual(['request'])
  })

  // ── the reason this composable exists ────────────────────────────────────
  it('ignores a slow earlier response that lands after a newer one', async () => {
    const resolvers = {}
    const fetcher = vi.fn((key) => new Promise((resolve) => (resolvers[key] = resolve)))

    const source = ref('slow')
    const { data } = useSupportedData(source, fetcher)
    await flush()

    source.value = 'fast'
    await nextTick()
    await flush()

    // newer request settles first, then the stale one arrives late
    resolvers.fast([{ from: 'fast' }])
    await flush()
    resolvers.slow([{ from: 'slow' }])
    await flush()

    // before sequencing, 'slow' would have clobbered 'fast' and the field would
    // show options for a key the user had already moved off
    expect(data.value).toEqual([{ from: 'fast' }])
  })

  it('ignores a stale rejection too', async () => {
    const resolvers = {}
    const fetcher = vi.fn(
      (key) => new Promise((resolve, reject) => (resolvers[key] = { resolve, reject }))
    )

    const source = ref('slow')
    const { data, error } = useSupportedData(source, fetcher)
    await flush()

    source.value = 'fast'
    await nextTick()
    await flush()

    resolvers.fast.resolve([{ from: 'fast' }])
    await flush()
    resolvers.slow.reject(new Error('too late'))
    await flush()

    expect(data.value).toEqual([{ from: 'fast' }])
    expect(error.value).toBeNull()
  })

  it('reports loading across the request', async () => {
    let resolve
    const { loading } = useSupportedData(ref('request'), () => new Promise((r) => (resolve = r)))

    await nextTick()
    expect(loading.value).toBe(true)

    resolve([])
    await flush()
    expect(loading.value).toBe(false)
  })

  it('exposes the failure instead of leaving an empty list looking like no results', async () => {
    const boom = new Error('backend down')
    const onError = vi.fn()
    const { data, error, loading } = useSupportedData(ref('request'), () => Promise.reject(boom), {
      onError,
    })

    await flush()

    expect(data.value).toEqual([])
    expect(error.value).toBe(boom)
    expect(loading.value).toBe(false)
    expect(onError).toHaveBeenCalledWith(boom)
  })

  it('clears a previous error once a later fetch succeeds', async () => {
    const source = ref('bad')
    const { error } = useSupportedData(source, (k) =>
      k === 'bad' ? Promise.reject(new Error('x')) : Promise.resolve([])
    )
    await flush()
    expect(error.value).toBeTruthy()

    source.value = 'good'
    await nextTick()
    await flush()

    expect(error.value).toBeNull()
  })

  it('coerces a nullish response to an empty list', async () => {
    const { data } = useSupportedData(ref('request'), () => Promise.resolve(undefined))
    await flush()
    expect(data.value).toEqual([])
  })

  it('can defer the first fetch', async () => {
    const fetcher = vi.fn(() => Promise.resolve([]))
    useSupportedData(ref('request'), fetcher, { immediate: false })

    await flush()

    expect(fetcher).not.toHaveBeenCalled()
  })

  describe('initial', () => {
    it('defaults to a fresh array, never a shared one', async () => {
      const a = useSupportedData(ref(null), vi.fn())
      const b = useSupportedData(ref(null), vi.fn())
      await flush()
      expect(a.data.value).toEqual([])
      expect(a.data.value).not.toBe(b.data.value)
    })

    it('honours a non-array shape for callers whose data is an object', async () => {
      const { data } = useSupportedData(ref(null), vi.fn(), { initial: () => ({}) })
      await flush()
      expect(data.value).toEqual({})
    })

    it('resets to that same shape on failure, not to []', async () => {
      const { data } = useSupportedData(ref('x'), () => Promise.reject(new Error('boom')), {
        initial: () => ({}),
      })
      await flush()
      expect(data.value).toEqual({})
    })
  })
})
