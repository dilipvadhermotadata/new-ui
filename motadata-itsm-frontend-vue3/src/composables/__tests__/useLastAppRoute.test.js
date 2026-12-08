/**
 * Test type: Unit
 * Covers: useLastAppRoute — isAdminRoute (admin-shell detection) + recordAppRoute
 * (which routes are remembered for the admin sidebar's "Back to App" link) and the
 * shared lastAppRoute ref returned by useLastAppRoute().
 * Regression guard for: "Back to App" must return to the last real app page — never to
 * the admin shell we came from, and never to a public page like login.
 */
import { describe, it, expect, beforeEach } from 'vitest'

// Constants.ADMIN is 'admin' → ADMIN_SHELL_MODULES = ['admin', 'service-catalog'].
import {
  isAdminRoute,
  recordAppRoute,
  recordShellOrigin,
  exitAdminShell,
  useLastAppRoute,
} from '../useLastAppRoute'

// Minimal route stub: only the fields the composable reads.
const makeRoute = ({ moduleNames = [], meta = {}, fullPath = '/' } = {}) => ({
  meta,
  fullPath,
  matched: moduleNames.map((moduleName) => ({ meta: { moduleName } })),
})

// lastAppRoute is module-level singleton state — reset before each test.
beforeEach(() => {
  useLastAppRoute().lastAppRoute.value = null
})

describe('useLastAppRoute → isAdminRoute', () => {
  it('is true when a matched record belongs to the admin module', () => {
    expect(isAdminRoute(makeRoute({ moduleNames: ['admin'] }))).toBe(true)
  })

  it('is true for the service-catalog shell module', () => {
    expect(isAdminRoute(makeRoute({ moduleNames: ['service-catalog'] }))).toBe(true)
  })

  it('is false for a plain app route with no shell module in its chain', () => {
    expect(isAdminRoute(makeRoute({ moduleNames: ['ticket'] }))).toBe(false)
  })

  it('is false on a requester-portal route even if it matches an admin module', () => {
    // requesterPortal short-circuits: the portal is never the admin shell.
    expect(
      isAdminRoute(makeRoute({ moduleNames: ['admin'], meta: { requesterPortal: true } }))
    ).toBe(false)
  })

  it('tolerates matched records that carry no meta.moduleName', () => {
    expect(isAdminRoute(makeRoute({ moduleNames: [] }))).toBe(false)
  })
})

describe('useLastAppRoute → recordAppRoute', () => {
  it('records the fullPath of a real app route', () => {
    recordAppRoute(makeRoute({ moduleNames: ['ticket'], fullPath: '/ticket/42' }))
    expect(useLastAppRoute().lastAppRoute.value).toBe('/ticket/42')
  })

  it('skips public pages seen while signed out so "Back to App" never returns to login', () => {
    recordAppRoute(makeRoute({ meta: { public: true }, fullPath: '/login' }), false)
    expect(useLastAppRoute().lastAppRoute.value).toBeNull()
  })

  // /dashboard is flagged public only so the ?mid chart embed bypasses the auth guard.
  // Skipping it left "Back to App" pointing at the pre-dashboard page (e.g. /setup).
  it('records the dashboard for a signed-in user despite its public flag', () => {
    recordAppRoute(makeRoute({ moduleNames: ['product-setup'], fullPath: '/setup' }), true)
    recordAppRoute(
      makeRoute({ moduleNames: ['dashboard'], meta: { public: true }, fullPath: '/dashboard' }),
      true
    )
    expect(useLastAppRoute().lastAppRoute.value).toBe('/dashboard')
  })

  it('skips admin-shell routes — the place we navigate back FROM', () => {
    recordAppRoute(makeRoute({ moduleNames: ['admin'], fullPath: '/admin/email' }))
    expect(useLastAppRoute().lastAppRoute.value).toBeNull()
  })

  // Bug 51170: a signed-in user opening a pending survey had the survey page stored, so
  // "Back to App" re-opened the already-submitted survey instead of the app.
  it('skips the standalone survey response page even for a signed-in user', () => {
    recordAppRoute(makeRoute({ moduleNames: ['ticket'], fullPath: '/ticket/42' }), true)
    recordAppRoute(
      makeRoute({
        moduleNames: ['user-survey-response'],
        meta: { public: true, layout: 'LoginLayout' },
        fullPath: '/user-survey-response?surveyId=7',
      }),
      true
    )
    expect(useLastAppRoute().lastAppRoute.value).toBe('/ticket/42')
  })

  it('skips any LoginLayout page (e.g. ticket feedback) for a signed-in user', () => {
    recordAppRoute(
      makeRoute({ meta: { public: true, layout: 'LoginLayout' }, fullPath: '/ticket/feedback' }),
      true
    )
    expect(useLastAppRoute().lastAppRoute.value).toBeNull()
  })

  it('keeps the previous app route when a skipped route is visited next', () => {
    recordAppRoute(makeRoute({ moduleNames: ['ticket'], fullPath: '/ticket/42' }))
    recordAppRoute(makeRoute({ moduleNames: ['admin'], fullPath: '/admin/email' }))
    expect(useLastAppRoute().lastAppRoute.value).toBe('/ticket/42')
  })
})

describe('useLastAppRoute → recordShellOrigin (csv-batch shell inheritance)', () => {
  const batch = makeRoute({ moduleNames: ['import-csv-batch'], fullPath: '/csv-batch/asset' })

  it('renders inside the admin shell when opened from an admin page', () => {
    recordShellOrigin(batch, makeRoute({ moduleNames: ['admin'] }))
    expect(isAdminRoute(batch)).toBe(true)
  })

  it('renders WITHOUT the admin shell when opened from the technician portal', () => {
    recordShellOrigin(batch, makeRoute({ moduleNames: ['asset'] }))
    expect(isAdminRoute(batch)).toBe(false)
  })

  it('keeps the origin while navigating between batch pages', () => {
    recordShellOrigin(batch, makeRoute({ moduleNames: ['admin'] }))
    recordShellOrigin(makeRoute({ moduleNames: ['import-csv-batch'] }), batch)
    expect(isAdminRoute(batch)).toBe(true)
  })

  it('keeps the persisted origin on a hard refresh (no previous route)', () => {
    recordShellOrigin(batch, makeRoute({ moduleNames: ['admin'] }))
    recordShellOrigin(batch, makeRoute({ moduleNames: [] }))
    expect(isAdminRoute(batch)).toBe(true)
  })

  it('drops the admin shell when reached via "Back to App"', () => {
    recordShellOrigin(batch, makeRoute({ moduleNames: ['admin'] }))
    exitAdminShell()
    recordShellOrigin(batch, makeRoute({ moduleNames: ['admin'] }))
    expect(isAdminRoute(batch)).toBe(false)
  })

  it('consumes the "Back to App" flag so the next admin entry still latches', () => {
    exitAdminShell()
    recordShellOrigin(makeRoute({ moduleNames: ['ticket'] }), makeRoute({ moduleNames: ['admin'] }))
    recordShellOrigin(batch, makeRoute({ moduleNames: ['admin'] }))
    expect(isAdminRoute(batch)).toBe(true)
  })

  it('ignores non-batch destinations', () => {
    recordShellOrigin(batch, makeRoute({ moduleNames: ['asset'] }))
    recordShellOrigin(makeRoute({ moduleNames: ['ticket'] }), makeRoute({ moduleNames: ['admin'] }))
    expect(isAdminRoute(batch)).toBe(false)
  })
})

describe('useLastAppRoute → shared ref', () => {
  it('exposes the same ref across calls so all consumers see updates', () => {
    const a = useLastAppRoute().lastAppRoute
    const b = useLastAppRoute().lastAppRoute
    expect(a).toBe(b)
    recordAppRoute(makeRoute({ moduleNames: ['asset'], fullPath: '/asset/7' }))
    expect(a.value).toBe('/asset/7')
  })
})
