/**
 * Test type: Composable (unit)
 * Covers: admin/use-frequently-used-modules.js
 *   - frequentlyUsed is empty before any fetch (no keys)
 *   - frequentlyUsed maps keys onto allItems preserving server ranking
 *   - keys not present in allItems are silently dropped
 *   - fetchFrequentlyUsed shares one in-flight promise (singleton)
 *   - clearFrequentlyUsed resets the state so the next call re-fetches
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

// ── API mock ─────────────────────────────────────────────────────────────────
const mockGetFrequentlyUsedModulesApi = vi.fn()
vi.mock('@/state/module-usage/api', () => ({
  getFrequentlyUsedModulesApi: (...args) => mockGetFrequentlyUsedModulesApi(...args),
}))

// Re-import fresh module each test so singleton state resets.
describe('use-frequently-used-modules.js', () => {
  beforeEach(() => {
    vi.resetModules()
    mockGetFrequentlyUsedModulesApi.mockReset()
  })

  const allItemsRef = (items) => ref(items)

  it('frequentlyUsed is empty when no fetch has run yet', async () => {
    // Never resolve the API call in this test
    mockGetFrequentlyUsedModulesApi.mockReturnValue(new Promise(() => {}))
    const { useFrequentlyUsedModules } = await import('../use-frequently-used-modules')
    const allItems = allItemsRef([{ key: 'a', title: 'A' }])
    const { frequentlyUsed } = useFrequentlyUsedModules(allItems)
    expect(frequentlyUsed.value).toEqual([])
  })

  it('frequentlyUsed maps resolved keys onto allItems in server order', async () => {
    const rows = [{ moduleKey: 'b' }, { moduleKey: 'a' }]
    mockGetFrequentlyUsedModulesApi.mockResolvedValue(rows)
    const { useFrequentlyUsedModules } = await import('../use-frequently-used-modules')
    const itemA = { key: 'a', title: 'Alpha' }
    const itemB = { key: 'b', title: 'Beta' }
    const allItems = allItemsRef([itemA, itemB])
    const { frequentlyUsed, fetchFrequentlyUsed } = useFrequentlyUsedModules(allItems)
    await fetchFrequentlyUsed()
    expect(frequentlyUsed.value.map((i) => i.key)).toEqual(['b', 'a'])
  })

  it('silently drops keys not present in allItems', async () => {
    mockGetFrequentlyUsedModulesApi.mockResolvedValue([{ moduleKey: 'x' }, { moduleKey: 'a' }])
    const { useFrequentlyUsedModules } = await import('../use-frequently-used-modules')
    const allItems = allItemsRef([{ key: 'a', title: 'Alpha' }])
    const { frequentlyUsed, fetchFrequentlyUsed } = useFrequentlyUsedModules(allItems)
    await fetchFrequentlyUsed()
    // 'x' is unknown → dropped
    expect(frequentlyUsed.value.map((i) => i.key)).toEqual(['a'])
  })

  it('drops rows where moduleKey is undefined or null', async () => {
    mockGetFrequentlyUsedModulesApi.mockResolvedValue([
      { moduleKey: null },
      { moduleKey: undefined },
      { moduleKey: 'a' },
    ])
    const { useFrequentlyUsedModules } = await import('../use-frequently-used-modules')
    const allItems = allItemsRef([{ key: 'a', title: 'Alpha' }])
    const { frequentlyUsed, fetchFrequentlyUsed } = useFrequentlyUsedModules(allItems)
    await fetchFrequentlyUsed()
    expect(frequentlyUsed.value.map((i) => i.key)).toEqual(['a'])
  })

  it('fetchFrequentlyUsed only calls the API once even when called concurrently', async () => {
    let resolveApi
    const pending = new Promise((res) => {
      resolveApi = res
    })
    mockGetFrequentlyUsedModulesApi.mockReturnValue(pending)
    const { useFrequentlyUsedModules } = await import('../use-frequently-used-modules')
    const allItems = allItemsRef([])
    const { fetchFrequentlyUsed } = useFrequentlyUsedModules(allItems)
    fetchFrequentlyUsed()
    fetchFrequentlyUsed()
    fetchFrequentlyUsed()
    resolveApi([])
    await pending
    expect(mockGetFrequentlyUsedModulesApi).toHaveBeenCalledTimes(1)
  })

  it('clearFrequentlyUsed resets frequentlyUsed to empty', async () => {
    mockGetFrequentlyUsedModulesApi.mockResolvedValue([{ moduleKey: 'a' }])
    const { useFrequentlyUsedModules, clearFrequentlyUsed } =
      await import('../use-frequently-used-modules')
    const allItems = allItemsRef([{ key: 'a', title: 'A' }])
    const { frequentlyUsed, fetchFrequentlyUsed } = useFrequentlyUsedModules(allItems)
    await fetchFrequentlyUsed()
    expect(frequentlyUsed.value.length).toBe(1)
    clearFrequentlyUsed()
    expect(frequentlyUsed.value).toEqual([])
  })

  it('clearFrequentlyUsed allows a subsequent fetch to re-call the API', async () => {
    mockGetFrequentlyUsedModulesApi.mockResolvedValue([{ moduleKey: 'a' }])
    const { useFrequentlyUsedModules, clearFrequentlyUsed } =
      await import('../use-frequently-used-modules')
    const allItems = allItemsRef([{ key: 'a', title: 'A' }])
    const { fetchFrequentlyUsed } = useFrequentlyUsedModules(allItems)
    await fetchFrequentlyUsed()
    clearFrequentlyUsed()
    await fetchFrequentlyUsed()
    expect(mockGetFrequentlyUsedModulesApi).toHaveBeenCalledTimes(2)
  })
})
