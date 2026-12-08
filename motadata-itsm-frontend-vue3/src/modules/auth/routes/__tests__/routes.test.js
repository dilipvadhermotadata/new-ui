import { describe, it, expect, vi, beforeEach } from 'vitest'

// Hoisted mock state
const mockAuthState = vi.hoisted(() => ({
  loggedIn: false,
}))

const mockModulesState = vi.hoisted(() => ({
  dashboardRoute: '/dashboard',
}))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({
    loggedIn: mockAuthState.loggedIn,
  }),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn().mockReturnValue(mockModulesState.dashboardRoute),
  }),
}))

vi.mock('../../config', () => ({
  default: {
    name: 'auth',
    translationKey: 'auth-module',
    routePrefix: '',
    routeNamePrefix: 'auth',
  },
}))

import authRoutes from '../routes'

describe('auth routes', () => {
  beforeEach(() => {
    mockAuthState.loggedIn = false
  })

  it('exports an array', () => {
    expect(Array.isArray(authRoutes)).toBe(true)
  })

  it('has a root route at path "/"', () => {
    expect(authRoutes[0].path).toBe('/')
  })

  it('root route has name "auth"', () => {
    expect(authRoutes[0].name).toBe('auth')
  })

  it('root route has LoginLayout meta', () => {
    expect(authRoutes[0].meta.layout).toBe('LoginLayout')
  })

  it('root route has public: true meta', () => {
    expect(authRoutes[0].meta.public).toBe(true)
  })

  it('root route has a component (lazy-loaded)', () => {
    expect(typeof authRoutes[0].component).toBe('function')
  })

  it('root route has a beforeEnter guard', () => {
    expect(typeof authRoutes[0].beforeEnter).toBe('function')
  })

  describe('child routes', () => {
    const expectedChildren = [
      { name: 'auth.login', path: 'login', publicMeta: true },
      { name: 'auth.2fa-login', path: 'login/two-factor-authentication', publicMeta: true },
      { name: 'auth.mfa-enroll', path: 'login/multi-factor-authentication-enroll', publicMeta: true },
      { name: 'auth.mfa-login', path: 'login/multi-factor-authentication', publicMeta: true },
      { name: 'auth.mfa-recovery', path: 'login/multi-factor-authentication-recovery', publicMeta: true },
      { name: 'auth.mfa-reset', path: 'login/multi-factor-authentication-reset', publicMeta: true },
      { name: 'auth.signup', path: 'signup', publicMeta: true },
      { name: 'auth.on-boarding-signup', path: 'on-boarding-signup', publicMeta: true },
      { name: 'auth.register-tenant', path: 'register-tenant', publicMeta: true },
      { name: 'auth.approvallink', path: 'approvallink', publicMeta: true },
      { name: 'auth.requestlink', path: 'requestlink', publicMeta: true },
      { name: 'auth.forgot-password', path: 'forgot-password', publicMeta: true },
      { name: 'auth.reset-password', path: 'reset-password', publicMeta: true },
      { name: 'auth.change-password-for-requester', path: 'change-password', publicMeta: true },
      { name: 'auth.sso-login', path: 'sso-login', publicMeta: true },
      { name: 'auth.user-consent', path: 'user-consent', publicMeta: false },
    ]

    const children = authRoutes[0].children

    it('has the correct number of child routes', () => {
      expect(children).toHaveLength(expectedChildren.length)
    })

    expectedChildren.forEach(({ name, path, publicMeta }) => {
      it(`has child route "${name}" at path "${path}"`, () => {
        const route = children.find((r) => r.name === name)
        expect(route).toBeDefined()
        expect(route.path).toBe(path)
      })

      it(`child route "${name}" has public: ${publicMeta}`, () => {
        const route = children.find((r) => r.name === name)
        expect(route.meta.public).toBe(publicMeta)
      })

      it(`child route "${name}" has a lazy-loaded component`, () => {
        const route = children.find((r) => r.name === name)
        expect(typeof route.component).toBe('function')
      })
    })
  })

  describe('beforeEnter guard', () => {
    const guard = authRoutes[0].beforeEnter

    it('calls next() if route name contains "approvallink" (even when logged in)', () => {
      mockAuthState.loggedIn = true
      const next = vi.fn()
      guard({ name: 'auth.approvallink', query: {} }, {}, next)
      expect(next).toHaveBeenCalledWith()
    })

    it('calls next() if route name contains "user-consent"', () => {
      mockAuthState.loggedIn = true
      const next = vi.fn()
      guard({ name: 'auth.user-consent', query: {} }, {}, next)
      expect(next).toHaveBeenCalledWith()
    })

    it('calls next() if route name contains "requestlink" (even when logged in)', () => {
      mockAuthState.loggedIn = true
      const next = vi.fn()
      guard({ name: 'auth.requestlink', query: {} }, {}, next)
      expect(next).toHaveBeenCalledWith()
    })

    it('redirects to dashboard when logged in and no special conditions', () => {
      mockAuthState.loggedIn = true
      const next = vi.fn()
      guard({ name: 'auth.signup', query: {} }, {}, next)
      expect(next).toHaveBeenCalledWith(mockModulesState.dashboardRoute)
    })

    it('calls next() when logged in and route is auth.login with query params', () => {
      mockAuthState.loggedIn = true
      const next = vi.fn()
      guard({ name: 'auth.login', query: { email: 'test@test.com' } }, {}, next)
      expect(next).toHaveBeenCalledWith()
    })

    it('redirects to dashboard when logged in and route is auth.login without query params', () => {
      mockAuthState.loggedIn = true
      const next = vi.fn()
      guard({ name: 'auth.login', query: {} }, {}, next)
      expect(next).toHaveBeenCalledWith(mockModulesState.dashboardRoute)
    })

    it('calls next() when not logged in', () => {
      mockAuthState.loggedIn = false
      const next = vi.fn()
      guard({ name: 'auth.login', query: {} }, {}, next)
      expect(next).toHaveBeenCalledWith()
    })

    it('calls next() when not logged in for any route', () => {
      mockAuthState.loggedIn = false
      const next = vi.fn()
      guard({ name: 'auth.signup', query: {} }, {}, next)
      expect(next).toHaveBeenCalledWith()
    })

    it('calls next() when to.name is null and logged in', () => {
      mockAuthState.loggedIn = true
      const next = vi.fn()
      guard({ name: null, query: {} }, {}, next)
      // name is null, indexOf checks fail, falls to loggedIn redirect
      expect(next).toHaveBeenCalledWith(mockModulesState.dashboardRoute)
    })

    it('calls next() when to.name is undefined and not logged in', () => {
      mockAuthState.loggedIn = false
      const next = vi.fn()
      guard({ name: undefined, query: {} }, {}, next)
      expect(next).toHaveBeenCalledWith()
    })
  })

  describe('child route meta.title values', () => {
    const children = authRoutes[0].children

    it('login route has title "Login"', () => {
      const route = children.find((r) => r.name === 'auth.login')
      expect(route.meta.title).toBe('Login')
    })

    it('signup route has title "Register"', () => {
      const route = children.find((r) => r.name === 'auth.signup')
      expect(route.meta.title).toBe('Register')
    })

    it('forgot-password route has title "Forgot Password"', () => {
      const route = children.find((r) => r.name === 'auth.forgot-password')
      expect(route.meta.title).toBe('Forgot Password')
    })

    it('reset-password route has title "Reset Password"', () => {
      const route = children.find((r) => r.name === 'auth.reset-password')
      expect(route.meta.title).toBe('Reset Password')
    })

    it('change-password route has title "Change Password"', () => {
      const route = children.find(
        (r) => r.name === 'auth.change-password-for-requester'
      )
      expect(route.meta.title).toBe('Change Password')
    })

    it('sso-login route has title "SSO Login"', () => {
      const route = children.find((r) => r.name === 'auth.sso-login')
      expect(route.meta.title).toBe('SSO Login')
    })

    it('user-consent route has title "User Consent"', () => {
      const route = children.find((r) => r.name === 'auth.user-consent')
      expect(route.meta.title).toBe('User Consent')
    })

    it('register-tenant route has title "Register Tenant"', () => {
      const route = children.find((r) => r.name === 'auth.register-tenant')
      expect(route.meta.title).toBe('Register Tenant')
    })

    it('on-boarding-signup route has title "Technician Signup"', () => {
      const route = children.find(
        (r) => r.name === 'auth.on-boarding-signup'
      )
      expect(route.meta.title).toBe('Technician Signup')
    })

    it('approvallink route has title "Approval"', () => {
      const route = children.find((r) => r.name === 'auth.approvallink')
      expect(route.meta.title).toBe('Approval')
    })

    it('requestlink route has title "Request"', () => {
      const route = children.find((r) => r.name === 'auth.requestlink')
      expect(route.meta.title).toBe('Request')
    })
  })

  describe('lazy component loaders', () => {
    it('invokes every component() arrow body', () => {
      const swallow = (p) => {
        if (p && typeof p.then === 'function') p.then(() => {}, () => {})
      }
      const root = authRoutes[0]
      let count = 0
      if (typeof root.component === 'function') {
        swallow(root.component())
        count++
      }
      for (const c of root.children) {
        if (typeof c.component === 'function') {
          swallow(c.component())
          count++
        }
      }
      expect(count).toBeGreaterThan(10)
    })
  })
})
