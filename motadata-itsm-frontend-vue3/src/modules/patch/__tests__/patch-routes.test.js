/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for patch-routes.js
 *
 * patch-routes.js imports views/main.vue synchronously — mocked here.
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('../views/main.vue', () => ({
  default: { name: 'PatchMain', template: '<div />' },
}))
// Stub each lazy-loaded view so dynamic imports resolve synchronously (skill pitfall #8)
// and so invoking the thunks does not pull the real .vue compile chain.
vi.mock('../views/list.vue', () => ({ default: { name: 'PatchList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'PatchCreate', template: '<div />' } }))
vi.mock('../views/auto-patch-test.vue', () => ({
  default: { name: 'AutoPatchTest', template: '<div />' },
}))
vi.mock('../views/automatic-patch-deployment/list.vue', () => ({
  default: { name: 'AutoPatchDeploymentList', template: '<div />' },
}))
vi.mock('../views/view.vue', () => ({ default: { name: 'PatchView', template: '<div />' } }))

import routes from '@modules/patch/patch-routes'

describe('Patch Routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path', () => {
    expect(parentRoute.path).toBe('/patch')
  })

  it('parent route has moduleName in meta', () => {
    expect(parentRoute.meta).toEqual({ moduleName: 'patch' })
  })

  it('parent route has a component (synchronous)', () => {
    expect(parentRoute.component).toBeDefined()
  })

  it('defines five child routes', () => {
    expect(parentRoute.children).toHaveLength(5)
  })

  describe('child routes', () => {
    it('list route has empty path and patch name', () => {
      const r = parentRoute.children[0]
      expect(r.path).toBe('')
      expect(r.name).toBe('patch')
    })

    it('create route has create path and patch.create name', () => {
      const r = parentRoute.children[1]
      expect(r.path).toBe('create')
      expect(r.name).toBe('patch.create')
    })

    it('auto-patch-test route has correct path and name', () => {
      const r = parentRoute.children[2]
      expect(r.path).toBe('auto-patch-test')
      expect(r.name).toBe('patch.auto-patch-test')
    })

    it('automatic-patch-deployment route has correct path and name', () => {
      const r = parentRoute.children[3]
      expect(r.path).toBe('automatic-patch-deployment')
      expect(r.name).toBe('patch.automatic-patch-deployment')
    })

    it('view route has :id path and patch.view name', () => {
      const r = parentRoute.children[4]
      expect(r.path).toBe(':id')
      expect(r.name).toBe('patch.view')
    })

    it('all child route names are unique', () => {
      const names = parentRoute.children.map((r) => r.name)
      expect(new Set(names).size).toBe(names.length)
    })

    it('all child routes have lazy-loaded components', () => {
      expect(parentRoute.children.every((r) => typeof r.component === 'function')).toBe(true)
    })

    // ── Thunk invocation: covers the `() => import(...)` arrow bodies ──────
    it('child component thunks return Promises when invoked (covers arrow bodies)', () => {
      for (const child of parentRoute.children) {
        const result = child.component()
        expect(result).toBeInstanceOf(Promise)
        result.catch(() => {}) // silence — stubs above resolve fast
      }
    })

    // ── Per-child meta presence (covers the meta:{} property reads) ────────
    it('all children have meta defined (object)', () => {
      for (const child of parentRoute.children) {
        // The view route omits meta; all others have meta: {}
        if (child.name !== 'patch.view') {
          expect(child.meta).toBeDefined()
          expect(typeof child.meta).toBe('object')
        }
      }
    })

    it('child paths are unique', () => {
      const paths = parentRoute.children.map((r) => r.path)
      expect(new Set(paths).size).toBe(paths.length)
    })

    it('all non-empty child names start with the patch prefix', () => {
      for (const child of parentRoute.children) {
        expect(child.name.startsWith('patch')).toBe(true)
      }
    })
  })

  // ── Parent route configuration ───────────────────────────────────────────
  it('parent path uses the configured routePrefix', () => {
    // patch-routes uses configs.routePrefix which is 'patch'
    expect(parentRoute.path).toBe('/patch')
  })

  it('parent component is a thunk resolving to ContainerView', async () => {
    expect(typeof parentRoute.component).toBe('function')
    const mod = await parentRoute.component()
    expect(mod.default).toBe((await import('../views/main.vue')).default)
  })
})
