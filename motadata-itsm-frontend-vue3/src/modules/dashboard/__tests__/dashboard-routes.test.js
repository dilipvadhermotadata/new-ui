import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useAuthStore } from '@/state/auth/authStore'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'DashboardMain', template: '<div />' } }))
vi.mock('../views/dashboard.vue', () => ({ default: { name: 'Dashboard', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'DashboardEdit', template: '<div />' } }))
vi.mock('../views/manage-dashboard.vue', () => ({ default: { name: 'ManageDashboard', template: '<div />' } }))
vi.mock('../views/all-announcements.vue', () => ({ default: { name: 'AllAnnouncements', template: '<div />' } }))
vi.mock('../views/kpi-widget-viewer.vue', () => ({ default: { name: 'KpiWidgetViewer', template: '<div />' } }))
vi.mock('../views/shortcut-viewer.vue', () => ({ default: { name: 'ShortcutViewer', template: '<div />' } }))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: vi.fn(() => ({ loggedIn: true })),
}))

import routes from '../dashboard-routes'

describe('dashboard routes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useAuthStore).mockReturnValue({ loggedIn: true })
  })

  it('exports an array', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('root route has correct path', () => {
    expect(routes[0].path).toBe('/dashboard')
  })

  it('root route meta has moduleName dashboard', () => {
    expect(routes[0].meta.moduleName).toBe('dashboard')
  })

  it('root route meta.public is true', () => {
    expect(routes[0].meta.public).toBe(true)
  })

  it('has expected child routes', () => {
    const names = routes[0].children.map((c) => c.name).filter(Boolean)
    expect(names).toContain('dashboard')
    expect(names).toContain('dashboard.edit')
    expect(names).toContain('dashboard.managedashboard')
    expect(names).toContain('dashboard.announcements')
    expect(names).toContain('dashboard.view-kpi-widget')
    expect(names).toContain('dashboard.view-shortcut')
  })

  describe('beforeResolve guard', () => {
    it('calls next() when user is logged in', () => {
      vi.mocked(useAuthStore).mockReturnValue({ loggedIn: true })
      const next = vi.fn()
      routes[0].meta.beforeResolve({ query: {} }, {}, next)
      expect(next).toHaveBeenCalledWith()
    })

    it('redirects to login when not logged in and no mid query param', () => {
      vi.mocked(useAuthStore).mockReturnValue({ loggedIn: false })
      const next = vi.fn()
      routes[0].meta.beforeResolve({ query: {} }, {}, next)
      expect(next).toHaveBeenCalledWith({ name: 'auth.login' })
    })

    it('calls next() when not logged in but mid query param present', () => {
      vi.mocked(useAuthStore).mockReturnValue({ loggedIn: false })
      const next = vi.fn()
      routes[0].meta.beforeResolve({ query: { mid: 'abc' } }, {}, next)
      expect(next).toHaveBeenCalledWith()
    })
  })
})
