import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({
  default: vi.fn((importFn) => importFn),
}))

vi.mock('../config', () => ({
  default: {
    name: 'my-team',
    translationKey: 'my-team-module',
    routePrefix: 'my-team',
    routeNamePrefix: 'my-team',
    directRoutesAvailable: true,
  },
}))

vi.mock('../views/main.vue', () => ({
  default: { name: 'ContainerView', template: '<div />' },
}))
// Stub lazy-loaded view so dynamic import resolves synchronously (skill pitfall #8)
vi.mock('../views/list.vue', () => ({ default: { name: 'MyTeamList', template: '<div />' } }))

import routes from '../my-team-routes.js'

describe('my-team routes', () => {
  it('exports an array', () => {
    expect(Array.isArray(routes)).toBe(true)
  })

  it('has exactly one root route', () => {
    expect(routes).toHaveLength(1)
  })

  describe('root route', () => {
    const root = routes[0]

    it('has path "/my-team"', () => {
      expect(root.path).toBe('/my-team')
    })

    it('has a component (ContainerView)', () => {
      expect(root.component).toBeDefined()
    })

    it('has meta.moduleName set to "my-team"', () => {
      expect(root.meta.moduleName).toBe('my-team')
    })
  })

  describe('child routes', () => {
    const children = routes[0].children

    it('has exactly one child route', () => {
      expect(children).toHaveLength(1)
    })

    describe('list route (default child)', () => {
      const listRoute = children[0]

      it('has empty path (default route)', () => {
        expect(listRoute.path).toBe('')
      })

      it('has name "my-team"', () => {
        expect(listRoute.name).toBe('my-team')
      })

      it('has a lazy-loaded component', () => {
        expect(typeof listRoute.component).toBe('function')
      })

      it('has empty meta object', () => {
        expect(listRoute.meta).toEqual({})
      })

      // ── Thunk invocation: covers the `() => import(...)` arrow body ────
      it('child component thunk returns a Promise when invoked', () => {
        const result = listRoute.component()
        expect(result).toBeInstanceOf(Promise)
        result.catch(() => {}) // silence — stubbed view above resolves fast
      })
    })
  })

  // ── Parent route additional invariants ─────────────────────────────────
  it('parent component is a thunk resolving to ContainerView', async () => {
    expect(typeof routes[0].component).toBe('function')
    const mod = await routes[0].component()
    expect(mod.default).toBe((await import('../views/main.vue')).default)
  })

  it('parent path uses the configured routePrefix from config', () => {
    expect(routes[0].path).toBe('/my-team')
  })

  it('child route name uses routeNamePrefix from config', () => {
    expect(routes[0].children[0].name).toBe('my-team')
  })
})
