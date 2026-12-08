import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

const { mockGetAccessScopesApi } = vi.hoisted(() => ({ mockGetAccessScopesApi: vi.fn() }))
vi.mock('@/modules/access-scope/access-scope-api', () => ({
  getAccessScopesApi: (...args) => mockGetAccessScopesApi(...args),
}))

import { useAccessScopeStore } from '../accessScopeStore'
import { useAccessScopeMethods } from '../helpers'

describe('access scope store', () => {
  let store

  beforeEach(() => {
    setActivePinia(createPinia())
    mockGetAccessScopesApi.mockReset().mockResolvedValue({ items: [] })
    store = useAccessScopeStore()
    // Page and id batches live at module level, past one pinia; start each test empty.
    store.invalidate()
  })

  // The lists' read: sent in the same tick, and kept for the pickers' batched lookups.
  it('reads a page of ids at once, and the batched lookup reuses them', async () => {
    mockGetAccessScopesApi.mockResolvedValueOnce({ items: [{ id: 4, name: 'Ops' }] })
    const { resolveAccessScopesNow } = useAccessScopeMethods()

    const read = resolveAccessScopesNow([4])
    expect(mockGetAccessScopesApi).toHaveBeenCalledWith({ ids: [4] }, 1, 0)
    await expect(read).resolves.toEqual([{ id: 4, name: 'Ops' }])

    await expect(store.resolveIds([4])).resolves.toEqual([{ id: 4, name: 'Ops' }])
    expect(mockGetAccessScopesApi).toHaveBeenCalledTimes(1)
  })

  it('loads the dropdown page as the first 100 enabled scopes', async () => {
    await store.loadPage()

    expect(mockGetAccessScopesApi).toHaveBeenCalledWith({ filterType: 'enabled' }, 100, 0)
  })

  it('searches with the filter and size it is given', async () => {
    await store.search({ filterType: 'enabled', name: 'Ops' }, 100)

    expect(mockGetAccessScopesApi).toHaveBeenCalledWith(
      { filterType: 'enabled', name: 'Ops' },
      100,
      0
    )
  })

  // Sized to the ids, so a page holding more than 100 scopes still gets every name.
  it('resolves ids in one read sized to them, past the default page size', async () => {
    const ids = Array.from({ length: 150 }, (_, i) => i + 1)

    await store.resolveIds(ids)

    expect(mockGetAccessScopesApi).toHaveBeenCalledTimes(1)
    expect(mockGetAccessScopesApi).toHaveBeenCalledWith({ ids }, 150, 0)
  })

  // The Assign tab names disabled scopes, so ids are never narrowed to enabled ones.
  it('resolves ids whatever their state', async () => {
    mockGetAccessScopesApi.mockResolvedValueOnce({
      items: [{ id: 4, name: 'Old', enabled: false }],
    })

    await expect(store.resolveIds([4])).resolves.toEqual([{ id: 4, name: 'Old', enabled: false }])
    expect(mockGetAccessScopesApi.mock.calls[0][0]).toEqual({ ids: [4] })
  })

  it('names the ids the page or an earlier read carried without asking again', async () => {
    mockGetAccessScopesApi
      .mockResolvedValueOnce({ items: [{ id: 1, name: 'Ops' }] })
      .mockResolvedValueOnce({ items: [{ id: 9, name: 'Far' }] })
    await store.loadPage()
    await store.resolveIds([1, 9])

    await expect(store.resolveIds([9, 1])).resolves.toEqual([
      { id: 9, name: 'Far' },
      { id: 1, name: 'Ops' },
    ])
    expect(mockGetAccessScopesApi).toHaveBeenCalledTimes(2)
    expect(mockGetAccessScopesApi).toHaveBeenLastCalledWith({ ids: [9] }, 1, 0)
  })

  // The list, the search bar and the pickers on one screen share a single read.
  it('collects the ids callers ask for at the same time into one read', async () => {
    await Promise.all([store.resolveIds([1, 2]), store.resolveIds([2, 3])])

    expect(mockGetAccessScopesApi).toHaveBeenCalledTimes(1)
    expect(mockGetAccessScopesApi).toHaveBeenCalledWith({ ids: [1, 2, 3] }, 3, 0)
  })

  it('asks again after a change clears it', async () => {
    mockGetAccessScopesApi.mockResolvedValue({ items: [{ id: 1, name: 'Ops' }] })
    await store.resolveIds([1])

    store.invalidate()
    await store.resolveIds([1])

    expect(mockGetAccessScopesApi).toHaveBeenCalledTimes(2)
  })
})
