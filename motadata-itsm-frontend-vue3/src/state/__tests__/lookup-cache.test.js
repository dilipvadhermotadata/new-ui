import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia, defineStore } from 'pinia'
import { lookupCacheStore } from '../_lookup-cache'

const fetch = vi.fn()
// Each test gets its own store id, otherwise the factory's module-level page
// promise leaks between them.
let seq = 0
const makeStore = (opts) => {
  seq += 1
  setActivePinia(createPinia())
  return defineStore(`lookup-cache-test-${seq}`, lookupCacheStore(fetch, opts))()
}

describe('lookupCacheStore', () => {
  beforeEach(() => vi.clearAllMocks())

  it('loadPage is single-flight and reused after settling', async () => {
    fetch.mockResolvedValue({ items: [{ id: 1, text: 'A' }] })
    const store = makeStore()

    const [a, b] = await Promise.all([store.loadPage(), store.loadPage()])
    await store.loadPage()

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledWith({}, 100, 0, {}, '')
    expect(a).toEqual([{ id: 1, text: 'A' }])
    expect(b).toEqual(a)
  })

  it('does not keep a failed page', async () => {
    fetch.mockRejectedValueOnce(new Error('boom')).mockResolvedValue({ items: [] })
    const store = makeStore()

    await expect(store.loadPage()).rejects.toThrow()
    await store.loadPage()

    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('resolveIds is free for rows the page already carried', async () => {
    fetch.mockResolvedValue({ items: [{ id: 1, text: 'A' }] })
    const store = makeStore()
    await store.loadPage()

    expect(await store.resolveIds([1])).toEqual([{ id: 1, text: 'A' }])
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('batches concurrent missing ids into one archived lookup', async () => {
    fetch.mockResolvedValue({
      items: [
        { id: 7, text: 'Archived' },
        { id: 8, text: 'Old' },
      ],
    })
    const store = makeStore()

    const [a, b] = await Promise.all([store.resolveIds([7]), store.resolveIds([8])])

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledWith({ ids: [7, 8] }, 2, 0, { archived: true }, '')
    expect(a).toEqual([{ id: 7, text: 'Archived' }])
    expect(b).toEqual([{ id: 8, text: 'Old' }])
  })

  it('a row arriving mid-flight waits on the open batch instead of refetching', async () => {
    let release
    fetch.mockReturnValue(
      new Promise((resolve) => {
        release = () => resolve({ items: [{ id: 101, text: 'Late' }] })
      })
    )
    const store = makeStore()

    const first = store.resolveIds([101])
    await new Promise((r) => setTimeout(r, 80)) // window closed, request in flight
    const second = store.resolveIds([101])
    release()
    await Promise.all([first, second])

    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('does not re-request an id the server never returned', async () => {
    fetch.mockResolvedValue({ items: [] })
    const store = makeStore()

    await store.resolveIds([999])

    expect(await store.resolveIds([999])).toEqual([])
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('search merges results so they resolve free afterwards', async () => {
    fetch.mockResolvedValue({ items: [{ id: 3, text: 'Dell' }], total: 1 })
    const store = makeStore()

    await store.search({ displayName: 'De' }, 100)

    expect(await store.resolveIds([3])).toEqual([{ id: 3, text: 'Dell' }])
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('keeps a separate page per scope', async () => {
    fetch
      .mockResolvedValueOnce({ items: [{ id: 1, text: 'Asset' }] })
      .mockResolvedValueOnce({ items: [{ id: 2, text: 'CI' }] })
    const store = makeStore()

    const asset = await store.loadPage('asset')
    const ci = await store.loadPage('ci')
    await store.loadPage('asset')

    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch).toHaveBeenNthCalledWith(1, {}, 100, 0, {}, 'asset')
    expect(asset).toEqual([{ id: 1, text: 'Asset' }])
    expect(ci).toEqual([{ id: 2, text: 'CI' }])
  })

  it('drops a page that lands after invalidate', async () => {
    let release
    fetch.mockReturnValue(
      new Promise((resolve) => {
        release = () => resolve({ items: [{ id: 1, text: 'Stale' }] })
      })
    )
    const store = makeStore()

    const inflight = store.loadPage()
    store.invalidate()
    release()
    await inflight

    expect(store.records).toEqual({})
    expect(store.pageIds).toEqual({})
  })

  it('drops an id batch that lands after invalidate', async () => {
    let release
    fetch.mockReturnValue(
      new Promise((resolve) => {
        release = () => resolve({ items: [{ id: 7, text: 'Stale' }] })
      })
    )
    const store = makeStore()

    const inflight = store.resolveIds([7])
    await new Promise((r) => setTimeout(r, 80)) // window closed, request in flight
    store.invalidate()
    release()
    await inflight

    expect(store.records).toEqual({})
  })

  it('refresh refetches the page but keeps resolved rows', async () => {
    fetch.mockResolvedValueOnce({ items: [{ id: 1, name: 'old' }] })
    const store = makeStore()
    await store.loadPage()

    store.refresh()
    fetch.mockResolvedValueOnce({ items: [{ id: 1, name: 'new' }] })
    const page = await store.loadPage()

    expect(fetch).toHaveBeenCalledTimes(2)
    expect(page).toEqual([{ id: 1, name: 'new' }])
    await store.resolveIds([1])
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('invalidate forces the next page load to refetch', async () => {
    fetch.mockResolvedValue({ items: [{ id: 1, text: 'A' }] })
    const store = makeStore()
    await store.loadPage()

    store.invalidate()
    await store.loadPage()

    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('destroy clears the cache so logout cannot leak rows to the next user', async () => {
    fetch.mockResolvedValue({ items: [{ id: 1, text: 'A' }] })
    const store = makeStore()
    await store.loadPage()

    store.destroy()

    expect(store.records).toEqual({})
    await store.loadPage()
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('honours a configured page size and page filter', async () => {
    fetch.mockResolvedValue({ items: [] })
    const store = makeStore({ pageSize: 25, pageFilter: { enabled: true } })

    await store.loadPage()

    expect(fetch).toHaveBeenCalledWith({ enabled: true }, 25, 0, {}, '')
  })
})
