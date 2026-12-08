/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for roles-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'RolesMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'RolesList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'RolesCreate', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'RolesEdit', template: '<div />' } }))

import routes from '@modules/roles/roles-routes'

describe('Roles Routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path', () => {
    expect(parentRoute.path).toBe('roles')
  })

  it('parent route has moduleName, breadcrumbKey fn, and nonLinked in meta', () => {
    expect(parentRoute.meta.moduleName).toBe('roles')
    expect(typeof parentRoute.meta.breadcrumbKey).toBe('function')
    expect(parentRoute.meta.nonLinked).toBe(true)
  })

  it('parent breadcrumbKey resolves to project management when query.moduleName=project', () => {
    const fn = parentRoute.meta.breadcrumbKey
    const t = (k) => k
    const tc = (k) => k
    expect(fn({ query: { moduleName: 'project' } }, t, tc)).toBe('project management')
    expect(fn({ query: {} }, t, tc)).toBe('user')
  })

  it('parent route has lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('defines three child routes', () => {
    expect(parentRoute.children).toHaveLength(3)
  })

  describe('child routes', () => {
    it('list route has empty path and admin.roles name', () => {
      const r = parentRoute.children[0]
      expect(r.path).toBe('')
      expect(r.name).toBe('admin.roles')
      expect(typeof r.meta.breadcrumbKey).toBe('function')
    })

    it('list breadcrumbKey returns project role for project moduleName', () => {
      const r = parentRoute.children[0]
      const fn = r.meta.breadcrumbKey
      const t = (k) => k
      const tc = (k) => k
      expect(fn({ query: { moduleName: 'project' } }, t, tc)).toBe('project role')
      expect(fn({ query: {} }, t, tc)).toBe('role')
    })

    it('create route has create path and admin.roles.create name', () => {
      const r = parentRoute.children[1]
      expect(r.path).toBe('create')
      expect(r.name).toBe('admin.roles.create')
    })

    it('edit route has :id path and admin.roles.edit name', () => {
      const r = parentRoute.children[2]
      expect(r.path).toBe(':id')
      expect(r.name).toBe('admin.roles.edit')
    })

    it('all child route names are unique', () => {
      const names = parentRoute.children.map((r) => r.name)
      expect(new Set(names).size).toBe(names.length)
    })
  })
})
