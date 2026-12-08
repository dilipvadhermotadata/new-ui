/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for reports-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'ReportsMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'ReportsList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'ReportsCreate', template: '<div />' } }))
vi.mock('../views/report-history.vue', () => ({
  default: { name: 'ReportHistory', template: '<div />' },
}))
vi.mock('../views/preview.vue', () => ({
  default: { name: 'ReportsPreview', template: '<div />' },
}))
vi.mock('../views/edit.vue', () => ({ default: { name: 'ReportsEdit', template: '<div />' } }))

import routes from '@modules/reports/reports-routes'

describe('Reports Routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path', () => {
    expect(parentRoute.path).toBe('/reports')
  })

  it('parent route has moduleName and breadcrumbKey in meta', () => {
    expect(parentRoute.meta).toEqual({ moduleName: 'reports', breadcrumbKey: 'report' })
  })

  it('parent route has lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('defines five child routes', () => {
    expect(parentRoute.children).toHaveLength(5)
  })

  describe('child routes', () => {
    it('list route has empty path and reports name', () => {
      const r = parentRoute.children[0]
      expect(r.path).toBe('')
      expect(r.name).toBe('reports')
    })

    it('create route has create path and reports.create name', () => {
      const r = parentRoute.children[1]
      expect(r.path).toBe('create')
      expect(r.name).toBe('reports.create')
    })

    it('report-history route has correct path and name', () => {
      const r = parentRoute.children[2]
      expect(r.path).toBe('report-history')
      expect(r.name).toBe('reports.report-history')
    })

    it('preview route has :moduleName/:id/preview path and reports.preview name', () => {
      const r = parentRoute.children[3]
      expect(r.path).toBe(':moduleName/:id/preview')
      expect(r.name).toBe('reports.preview')
    })

    it('edit route has :moduleName/:id path and reports.edit name', () => {
      const r = parentRoute.children[4]
      expect(r.path).toBe(':moduleName/:id')
      expect(r.name).toBe('reports.edit')
    })

    it('all child route names are unique', () => {
      const names = parentRoute.children.map((r) => r.name)
      expect(new Set(names).size).toBe(names.length)
    })
  })
})
