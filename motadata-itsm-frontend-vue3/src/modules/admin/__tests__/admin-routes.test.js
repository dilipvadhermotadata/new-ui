/**
 * Test type: Unit (route config)
 * Covers: parent route shape and admin list child for admin-routes.js
 *
 * Note: admin-routes.js spreads ~45 child module route arrays. We only verify the
 * parent route shape and that the immediate admin list child is present and correct.
 * Validating each spread child belongs to those modules' own routes tests.
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('../views/main.vue', () => ({
  default: { name: 'AdminMain', template: '<div />' },
}))

import routes from '@modules/admin/admin-routes'

describe('Admin Routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path', () => {
    expect(parentRoute.path).toBe('/admin')
  })

  it('parent route has moduleName and breadcrumbKey in meta', () => {
    expect(parentRoute.meta).toEqual({ moduleName: 'admin', breadcrumbKey: 'admin' })
  })

  it('parent route has a component (synchronous ContainerView)', () => {
    expect(parentRoute.component).toBeDefined()
  })

  it('first child is the admin list route', () => {
    const listRoute = parentRoute.children[0]
    expect(listRoute.path).toBe('')
    expect(listRoute.name).toBe('admin')
    expect(typeof listRoute.component).toBe('function')
  })

  it('children include many sub-module routes (spread)', () => {
    expect(parentRoute.children.length).toBeGreaterThan(20)
  })

  it('all child route names are unique', () => {
    const names = parentRoute.children.map((r) => r.name).filter(Boolean)
    expect(new Set(names).size).toBe(names.length)
  })
})
