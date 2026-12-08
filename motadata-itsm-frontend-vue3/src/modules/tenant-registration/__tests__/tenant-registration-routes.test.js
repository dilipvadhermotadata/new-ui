import { describe, it, expect, vi } from 'vitest'

vi.mock('../views/main.vue', () => ({
  default: { template: '<div />' },
}))
// Stub lazy-loaded views so dynamic imports resolve synchronously (skill pitfall #8)
vi.mock('../views/register-tenant.vue', () => ({
  default: { name: 'RegisterTenant', template: '<div />' },
}))
vi.mock('../views/activate-tenant.vue', () => ({
  default: { name: 'ActivateTenant', template: '<div />' },
}))

vi.mock('../config', () => ({
  default: {
    name: 'tenant-registration',
    translationKey: 'tenant-registration-module',
    routePrefix: '',
    routeNamePrefix: 'tenant-registration',
    directRoutesAvailable: true,
  },
}))

import routes from '../tenant-registration-routes'

describe('tenant-registration routes', () => {
  it('exports an array', () => {
    expect(Array.isArray(routes)).toBe(true)
  })

  it('contains exactly one parent route', () => {
    expect(routes).toHaveLength(1)
  })

  describe('parent route', () => {
    const parent = routes[0]

    it('uses path "/"', () => {
      expect(parent.path).toBe('/')
    })

    it('has a lazy ContainerView component resolving to main.vue', async () => {
      expect(typeof parent.component).toBe('function')
      const mod = await parent.component()
      expect(mod.default).toBe((await import('../views/main.vue')).default)
    })

    it('has moduleName meta of "tenant-registration"', () => {
      expect(parent.meta.moduleName).toBe('tenant-registration')
    })

    it('uses LoginLayout', () => {
      expect(parent.meta.layout).toBe('LoginLayout')
    })

    it('has exactly two children', () => {
      expect(parent.children).toHaveLength(2)
    })
  })

  describe('register child route', () => {
    const child = routes[0].children[0]

    it('has path "register"', () => {
      expect(child.path).toBe('register')
    })

    it('has name "tenant-registration.register-tenant"', () => {
      expect(child.name).toBe('tenant-registration.register-tenant')
    })

    it('has a lazy-loaded component', () => {
      expect(typeof child.component).toBe('function')
    })

    it('is public', () => {
      expect(child.meta.public).toBe(true)
    })

    it('uses a relative (no leading slash) path', () => {
      expect(child.path).not.toMatch(/^\//)
    })
  })

  describe('activate child route', () => {
    const child = routes[0].children[1]

    it('has path "activate"', () => {
      expect(child.path).toBe('activate')
    })

    it('has name "tenant-registration.activate-tenant"', () => {
      expect(child.name).toBe('tenant-registration.activate-tenant')
    })

    it('has a lazy-loaded component', () => {
      expect(typeof child.component).toBe('function')
    })

    it('is public', () => {
      expect(child.meta.public).toBe(true)
    })

    it('uses a relative (no leading slash) path', () => {
      expect(child.path).not.toMatch(/^\//)
    })
  })

  // ── Thunk invocation: covers the `() => import(...)` arrow bodies ──────
  describe('lazy-loaded component thunk invocation', () => {
    it('register child component thunk returns a Promise when invoked', () => {
      const result = routes[0].children[0].component()
      expect(result).toBeInstanceOf(Promise)
      result.catch(() => {})
    })

    it('activate child component thunk returns a Promise when invoked', () => {
      const result = routes[0].children[1].component()
      expect(result).toBeInstanceOf(Promise)
      result.catch(() => {})
    })

    it('each child component thunk is a distinct function reference', () => {
      const [registerChild, activateChild] = routes[0].children
      expect(registerChild.component).not.toBe(activateChild.component)
    })
  })

  describe('uniqueness invariants', () => {
    it('child paths are unique', () => {
      const paths = routes[0].children.map((c) => c.path)
      expect(new Set(paths).size).toBe(paths.length)
    })

    it('child names are unique', () => {
      const names = routes[0].children.map((c) => c.name)
      expect(new Set(names).size).toBe(names.length)
    })

    it('every child route is marked public (no authenticated paths)', () => {
      for (const child of routes[0].children) {
        expect(child.meta.public).toBe(true)
      }
    })

    it('every child uses the tenant-registration name prefix', () => {
      for (const child of routes[0].children) {
        expect(child.name.startsWith('tenant-registration')).toBe(true)
      }
    })
  })
})
