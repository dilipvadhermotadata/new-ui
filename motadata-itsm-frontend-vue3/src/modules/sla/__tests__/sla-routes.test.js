/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for sla-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'SlaMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'SlaList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'SlaCreate', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'SlaEdit', template: '<div />' } }))

import routes from '@modules/sla/sla-routes'

describe('SLA Routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path', () => {
    expect(parentRoute.path).toBe('sla')
  })

  it('parent route has moduleName and breadcrumbKey in meta', () => {
    expect(parentRoute.meta).toEqual({ moduleName: 'sla', breadcrumbKey: 'automation' })
  })

  it('parent route has lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('defines three child routes', () => {
    expect(parentRoute.children).toHaveLength(3)
  })

  describe('child routes', () => {
    it('list route has empty path and admin.sla name', () => {
      const r = parentRoute.children[0]
      expect(r.path).toBe('')
      expect(r.name).toBe('admin.sla')
      expect(r.meta).toEqual({ breadcrumbKey: 'sla' })
    })

    it('create route has create path and admin.sla.create name', () => {
      const r = parentRoute.children[1]
      expect(r.path).toBe('create')
      expect(r.name).toBe('admin.sla.create')
    })

    it('edit route has :moduleName/:id path and admin.sla.edit name', () => {
      const r = parentRoute.children[2]
      expect(r.path).toBe(':moduleName/:id')
      expect(r.name).toBe('admin.sla.edit')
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
