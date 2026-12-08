/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for users-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'UsersMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'UsersList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'UsersCreate', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'UsersEdit', template: '<div />' } }))

import routes from '@modules/users/users-routes'

describe('Users Routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path', () => {
    expect(parentRoute.path).toBe('users')
  })

  it('parent route has moduleName, breadcrumbKey, and nonLinked in meta', () => {
    expect(parentRoute.meta).toEqual({
      moduleName: 'users',
      breadcrumbKey: 'user',
      nonLinked: true,
    })
  })

  it('parent route has lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('defines three child routes', () => {
    expect(parentRoute.children).toHaveLength(3)
  })

  describe('child routes', () => {
    it('list route has :userType path and admin.users name', () => {
      const r = parentRoute.children[0]
      expect(r.path).toBe(':userType')
      expect(r.name).toBe('admin.users')
      expect(r.meta.breadcrumbKey).toBe('user')
      expect(typeof r.meta.titleFn).toBe('function')
    })

    it('list titleFn returns plural user when userType missing', () => {
      const r = parentRoute.children[0]
      const fn = r.meta.titleFn
      const t = (k) => k
      const tc = (k) => k
      expect(fn({ params: {} }, t, tc)).toBe('user')
    })

    it('list titleFn returns plural userType when present', () => {
      const r = parentRoute.children[0]
      const fn = r.meta.titleFn
      const t = (k) => k
      const tc = (k) => k
      expect(fn({ params: { userType: 'technician' } }, t, tc)).toBe('technician')
    })

    it('create route has :userType/create path and admin.users.create name', () => {
      const r = parentRoute.children[1]
      expect(r.path).toBe(':userType/create')
      expect(r.name).toBe('admin.users.create')
    })

    it('edit route has :userType/:id path and admin.users.edit name', () => {
      const r = parentRoute.children[2]
      expect(r.path).toBe(':userType/:id')
      expect(r.name).toBe('admin.users.edit')
    })

    it('all child routes have lazy-loaded components', () => {
      expect(parentRoute.children.every((r) => typeof r.component === 'function')).toBe(true)
    })

    it('all child route names are unique', () => {
      const names = parentRoute.children.map((r) => r.name)
      expect(new Set(names).size).toBe(names.length)
    })
  })
})
