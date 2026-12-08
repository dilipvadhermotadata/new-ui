/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for cmdb-routes.js
 *
 * cmdb-routes.js imports state stores at top level — mocked here to avoid pinia setup.
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'CmdbMain', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'CmdbCreate', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'CmdbList', template: '<div />' } }))
vi.mock('../views/view.vue', () => ({ default: { name: 'CmdbView', template: '<div />' } }))

vi.mock('@state/license/licenseStore', () => ({ useLicenseStore: vi.fn() }))
vi.mock('@state/preference/preferenceStore', () => ({ usePreferenceStore: vi.fn() }))
vi.mock('@state/custom-rules/customRulesStore', () => ({ useCustomRulesStore: vi.fn() }))

import routes from '@modules/cmdb/cmdb-routes'

describe('CMDB Routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path with :ciType param', () => {
    expect(parentRoute.path).toBe('/cmdb/:ciType')
  })

  it('parent route has moduleName and title in meta', () => {
    expect(parentRoute.meta).toEqual({ moduleName: 'cmdb', title: 'CMDB' })
  })

  it('parent route has lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('defines three child routes', () => {
    expect(parentRoute.children).toHaveLength(3)
  })

  describe('child routes', () => {
    it('create route has create path and cmdb.create name', () => {
      const r = parentRoute.children[0]
      expect(r.path).toBe('create')
      expect(r.name).toBe('cmdb.create')
      expect(r.meta).toEqual({ title: 'Create CI' })
    })

    it('list route has empty path and cmdb name', () => {
      const r = parentRoute.children[1]
      expect(r.path).toBe('')
      expect(r.name).toBe('cmdb')
      expect(r.meta).toEqual({ title: 'CMDB' })
    })

    it('view route has :id path and cmdb.view name', () => {
      const r = parentRoute.children[2]
      expect(r.path).toBe(':id')
      expect(r.name).toBe('cmdb.view')
      expect(r.meta).toEqual({ title: 'View CI' })
    })

    it('all child routes have lazy-loaded components', () => {
      expect(parentRoute.children.every((r) => typeof r.component === 'function')).toBe(true)
    })

    it('all child route names are unique', () => {
      const names = parentRoute.children.map((r) => r.name)
      expect(new Set(names).size).toBe(names.length)
    })

    // ── Thunk invocation: covers the `() => import(...)` arrow bodies ────
    it('parent component thunk returns a Promise when invoked', () => {
      const result = parentRoute.component()
      expect(result).toBeInstanceOf(Promise)
      result.catch(() => {})
    })

    it('every child component thunk returns a Promise when invoked', () => {
      for (const child of parentRoute.children) {
        const result = child.component()
        expect(result).toBeInstanceOf(Promise)
        result.catch(() => {})
      }
    })

    it('child component thunks are distinct function references', () => {
      const [createChild, listChild, viewChild] = parentRoute.children
      expect(createChild.component).not.toBe(listChild.component)
      expect(listChild.component).not.toBe(viewChild.component)
      expect(createChild.component).not.toBe(viewChild.component)
    })

    it('child paths are unique', () => {
      const paths = parentRoute.children.map((r) => r.path)
      expect(new Set(paths).size).toBe(paths.length)
    })

    it('every child has a meta.title', () => {
      for (const child of parentRoute.children) {
        expect(typeof child.meta.title).toBe('string')
        expect(child.meta.title.length).toBeGreaterThan(0)
      }
    })
  })
})
