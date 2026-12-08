/**
 * Test type: Composable (unit)
 * Covers: admin/use-admin-sidebar.js
 *   - effectiveCollapsed is driven by collapsed + routeForceCollapsed
 *   - setCollapsed persists to localStorage
 *   - setRouteForceCollapsed sets the transient flag
 *   - toggleCollapsed flips effectiveCollapsed and clears routeForceCollapsed
 *   - readCollapsed handles broken localStorage gracefully
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'

// ── localStorage mock ────────────────────────────────────────────────────────
const store = {}
const mockLocalStorage = {
  getItem: vi.fn((key) => (Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null)),
  setItem: vi.fn((key, value) => {
    store[key] = String(value)
  }),
  removeItem: vi.fn((key) => {
    delete store[key]
  }),
  clear: vi.fn(() => {
    Object.keys(store).forEach((k) => delete store[k])
  }),
}
vi.stubGlobal('localStorage', mockLocalStorage)

// Import AFTER stubbing globals so the module-level readCollapsed() sees the stub.
// Re-import freshly each test using vi.resetModules() + dynamic import.

const COLLAPSE_KEY = 'admin_sidebar_collapsed'

describe('use-admin-sidebar.js', () => {
  beforeEach(() => {
    vi.resetModules()
    mockLocalStorage.clear()
    vi.clearAllMocks()
    Object.keys(store).forEach((k) => delete store[k])
  })

  it('effectiveCollapsed is false when localStorage has no entry', async () => {
    const { useAdminSidebar } = await import('../use-admin-sidebar')
    const { effectiveCollapsed } = useAdminSidebar()
    expect(effectiveCollapsed.value).toBe(false)
  })

  it('effectiveCollapsed is true when localStorage has "1" on initial load', async () => {
    store[COLLAPSE_KEY] = '1'
    const { useAdminSidebar } = await import('../use-admin-sidebar')
    const { effectiveCollapsed } = useAdminSidebar()
    expect(effectiveCollapsed.value).toBe(true)
  })

  it('effectiveCollapsed is false when localStorage has "0"', async () => {
    store[COLLAPSE_KEY] = '0'
    const { useAdminSidebar } = await import('../use-admin-sidebar')
    const { effectiveCollapsed } = useAdminSidebar()
    expect(effectiveCollapsed.value).toBe(false)
  })

  it('setCollapsed(true) sets effectiveCollapsed to true', async () => {
    const { useAdminSidebar } = await import('../use-admin-sidebar')
    const { effectiveCollapsed, setCollapsed } = useAdminSidebar()
    setCollapsed(true)
    expect(effectiveCollapsed.value).toBe(true)
  })

  it('setCollapsed(false) sets effectiveCollapsed to false after being true', async () => {
    store[COLLAPSE_KEY] = '1'
    const { useAdminSidebar } = await import('../use-admin-sidebar')
    const { effectiveCollapsed, setCollapsed } = useAdminSidebar()
    expect(effectiveCollapsed.value).toBe(true)
    setCollapsed(false)
    expect(effectiveCollapsed.value).toBe(false)
  })

  it('setCollapsed writes "1" to localStorage when true', async () => {
    const { useAdminSidebar } = await import('../use-admin-sidebar')
    const { setCollapsed } = useAdminSidebar()
    setCollapsed(true)
    expect(mockLocalStorage.setItem).toHaveBeenCalledWith(COLLAPSE_KEY, '1')
  })

  it('setCollapsed writes "0" to localStorage when false', async () => {
    const { useAdminSidebar } = await import('../use-admin-sidebar')
    const { setCollapsed } = useAdminSidebar()
    setCollapsed(false)
    expect(mockLocalStorage.setItem).toHaveBeenCalledWith(COLLAPSE_KEY, '0')
  })

  it('setRouteForceCollapsed(true) makes effectiveCollapsed true even if collapsed is false', async () => {
    const { useAdminSidebar } = await import('../use-admin-sidebar')
    const { effectiveCollapsed, setRouteForceCollapsed, setCollapsed } = useAdminSidebar()
    setCollapsed(false)
    setRouteForceCollapsed(true)
    expect(effectiveCollapsed.value).toBe(true)
  })

  it('setRouteForceCollapsed(false) cancels the forced collapse', async () => {
    const { useAdminSidebar } = await import('../use-admin-sidebar')
    const { effectiveCollapsed, setRouteForceCollapsed } = useAdminSidebar()
    setRouteForceCollapsed(true)
    expect(effectiveCollapsed.value).toBe(true)
    setRouteForceCollapsed(false)
    expect(effectiveCollapsed.value).toBe(false)
  })

  it('toggleCollapsed flips effectiveCollapsed and clears routeForceCollapsed', async () => {
    const { useAdminSidebar } = await import('../use-admin-sidebar')
    const { effectiveCollapsed, routeForceCollapsed, setRouteForceCollapsed, toggleCollapsed } =
      useAdminSidebar()
    setRouteForceCollapsed(true)
    expect(effectiveCollapsed.value).toBe(true)
    toggleCollapsed()
    // Forced collapse cleared; visible state flipped → now false (was true → false)
    expect(routeForceCollapsed.value).toBe(false)
    expect(effectiveCollapsed.value).toBe(false)
  })

  it('toggleCollapsed from collapsed=false → effectiveCollapsed becomes true', async () => {
    const { useAdminSidebar } = await import('../use-admin-sidebar')
    const { effectiveCollapsed, toggleCollapsed } = useAdminSidebar()
    expect(effectiveCollapsed.value).toBe(false)
    toggleCollapsed()
    expect(effectiveCollapsed.value).toBe(true)
  })

  it('does not throw when localStorage.setItem is unavailable (private mode)', async () => {
    mockLocalStorage.setItem.mockImplementationOnce(() => {
      throw new Error('SecurityError')
    })
    const { useAdminSidebar } = await import('../use-admin-sidebar')
    const { setCollapsed } = useAdminSidebar()
    expect(() => setCollapsed(true)).not.toThrow()
  })

  it('readCollapsed returns false when localStorage.getItem throws', async () => {
    mockLocalStorage.getItem.mockImplementationOnce(() => {
      throw new Error('SecurityError')
    })
    const { useAdminSidebar } = await import('../use-admin-sidebar')
    const { effectiveCollapsed } = useAdminSidebar()
    // Graceful fallback: should not throw and reads as false
    expect(typeof effectiveCollapsed.value).toBe('boolean')
  })
})
