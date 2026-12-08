import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'ProjectManagementMain', template: '<div />' } }))
vi.mock('../views/risk-type-list.vue', () => ({ default: { name: 'RiskTypeList', template: '<div />' } }))
vi.mock('../views/project-type-list.vue', () => ({ default: { name: 'ProjectTypeList', template: '<div />' } }))

vi.mock('../config', () => ({
  default: {
    name: 'project-management',
    translationKey: 'project-management-module',
    routePrefix: 'project-management',
    routeNamePrefix: 'admin.project-management',
    directRoutesAvailable: false,
  },
}))

import routes from '../project-management-routes'

describe('project-management routes', () => {
  it('exports an array', () => {
    expect(Array.isArray(routes)).toBe(true)
  })

  it('contains exactly one parent route', () => {
    expect(routes).toHaveLength(1)
  })

  describe('parent route', () => {
    const parent = routes[0]

    it('uses path "project-management" (no leading slash)', () => {
      expect(parent.path).toBe('project-management')
      expect(parent.path).not.toMatch(/^\//)
    })

    it('has a lazy-loaded component', () => {
      expect(typeof parent.component).toBe('function')
    })

    it('redirects to the risk-type child route', () => {
      expect(parent.redirect).toEqual({ name: 'admin.project-management.risk-type' })
    })

    it('has moduleName meta of "project-management"', () => {
      expect(parent.meta.moduleName).toBe('project-management')
    })

    it('has breadcrumbKey "project_management"', () => {
      expect(parent.meta.breadcrumbKey).toBe('project_management')
    })

    it('is marked nonLinked', () => {
      expect(parent.meta.nonLinked).toBe(true)
    })

    it('has exactly two children', () => {
      expect(parent.children).toHaveLength(2)
    })
  })

  describe('risk-type child route', () => {
    const child = routes[0].children[0]

    it('uses path "risk-type"', () => {
      expect(child.path).toBe('risk-type')
    })

    it('has name "admin.project-management.risk-type"', () => {
      expect(child.name).toBe('admin.project-management.risk-type')
    })

    it('has a lazy-loaded component', () => {
      expect(typeof child.component).toBe('function')
    })

    it('exposes a titleFn that returns the plural project_risk translation', () => {
      const pluralT = vi.fn((key) => `[${key}]`)
      const t = vi.fn()
      const result = child.meta.titleFn(undefined, t, pluralT)
      expect(pluralT).toHaveBeenCalledWith('project_risk')
      expect(result).toBe('[project_risk]')
    })
  })

  describe('project-type child route', () => {
    const child = routes[0].children[1]

    it('uses path "project-type"', () => {
      expect(child.path).toBe('project-type')
    })

    it('has name "admin.project-management.project-type"', () => {
      expect(child.name).toBe('admin.project-management.project-type')
    })

    it('has a lazy-loaded component', () => {
      expect(typeof child.component).toBe('function')
    })

    it('exposes a titleFn that returns the plural project_type translation', () => {
      const pluralT = vi.fn((key) => `[${key}]`)
      const t = vi.fn()
      const result = child.meta.titleFn(undefined, t, pluralT)
      expect(pluralT).toHaveBeenCalledWith('project_type')
      expect(result).toBe('[project_type]')
    })
  })

  // ── Thunk invocation: covers the `() => import(...)` arrow bodies ──────
  describe('lazy-loaded component thunk invocation', () => {
    it('parent component thunk returns a Promise when invoked', () => {
      const result = routes[0].component()
      expect(result).toBeInstanceOf(Promise)
      result.catch(() => {}) // silence — stubbed views above resolve fast
    })

    it('risk-type child component thunk returns a Promise when invoked', () => {
      const result = routes[0].children[0].component()
      expect(result).toBeInstanceOf(Promise)
      result.catch(() => {})
    })

    it('project-type child component thunk returns a Promise when invoked', () => {
      const result = routes[0].children[1].component()
      expect(result).toBeInstanceOf(Promise)
      result.catch(() => {})
    })

    it('every child component thunk is unique (no shared reference)', () => {
      const [riskChild, projectChild] = routes[0].children
      expect(riskChild.component).not.toBe(projectChild.component)
      expect(riskChild.component).not.toBe(routes[0].component)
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

    it('all child names share the configured route name prefix', () => {
      for (const child of routes[0].children) {
        expect(child.name.startsWith('admin.project-management')).toBe(true)
      }
    })
  })
})
