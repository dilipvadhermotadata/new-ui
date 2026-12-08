import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'AccessScopeMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'AccessScopeList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({
  default: { name: 'AccessScopeCreate', template: '<div />' },
}))
vi.mock('../views/edit.vue', () => ({ default: { name: 'AccessScopeEdit', template: '<div />' } }))

import routes from '../access-scope-routes'
import config from '../config'

describe('access-scope-routes', () => {
  it('exports an array with exactly one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  describe('parent route', () => {
    const parent = routes[0]

    it('uses the config.routePrefix as path', () => {
      expect(parent.path).toBe('access-scope')
    })

    it('lazy-loads main.vue', () => {
      expect(typeof parent.component).toBe('function')
    })

    it('declares moduleName, breadcrumbKey, and nonLinked in meta', () => {
      expect(parent.meta).toEqual({
        moduleName: 'access-scope',
        breadcrumbKey: 'user',
        nonLinked: true,
      })
    })

    it('has 3 children (list, create, edit)', () => {
      expect(Array.isArray(parent.children)).toBe(true)
      expect(parent.children).toHaveLength(3)
    })
  })

  describe('list (default) child', () => {
    const child = routes[0].children[0]

    it('uses an empty path so it matches the parent', () => {
      expect(child.path).toBe('')
    })

    it('uses routeNamePrefix as its name', () => {
      expect(child.name).toBe('admin.access-scope')
      expect(child.name).toBe(config.routeNamePrefix)
    })

    it('lazy-loads list.vue', () => {
      expect(typeof child.component).toBe('function')
    })

    it('uses access_scope breadcrumb', () => {
      expect(child.meta).toEqual({ breadcrumbKey: 'access_scope' })
    })
  })

  describe('create child', () => {
    const child = routes[0].children[1]

    it('uses path "create"', () => {
      expect(child.path).toBe('create')
    })

    it('appends .create to routeNamePrefix', () => {
      expect(child.name).toBe('admin.access-scope.create')
    })

    it('lazy-loads create.vue', () => {
      expect(typeof child.component).toBe('function')
    })

    it('uses access_scope breadcrumb', () => {
      expect(child.meta).toEqual({ breadcrumbKey: 'access_scope' })
    })
  })

  describe('edit child', () => {
    const child = routes[0].children[2]

    it('uses dynamic path "edit/:id"', () => {
      expect(child.path).toBe('edit/:id')
    })

    it('appends .edit to routeNamePrefix', () => {
      expect(child.name).toBe('admin.access-scope.edit')
    })

    it('lazy-loads edit.vue', () => {
      expect(typeof child.component).toBe('function')
    })

    it('uses access_scope breadcrumb', () => {
      expect(child.meta).toEqual({ breadcrumbKey: 'access_scope' })
    })
  })
})
