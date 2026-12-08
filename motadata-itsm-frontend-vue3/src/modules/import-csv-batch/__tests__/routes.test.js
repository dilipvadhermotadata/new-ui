import { describe, it, expect, vi } from 'vitest'

vi.mock('../config', () => ({
  default: {
    name: 'import-csv-batch',
    routePrefix: 'csv-batch',
    routeNamePrefix: 'csv-batch',
  },
}))

import routes from '../import-csv-batch-routes'

describe('import-csv-batch-routes', () => {
  it('exports an array of route definitions', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  describe('parent route', () => {
    const parentRoute = routes[0]

    it('has path with :moduleName param', () => {
      expect(parentRoute.path).toBe('/csv-batch/:moduleName')
    })

    it('has lazy-loaded component', () => {
      expect(typeof parentRoute.component).toBe('function')
    })

    it('has meta with moduleName', () => {
      expect(parentRoute.meta).toBeDefined()
      expect(parentRoute.meta.moduleName).toBe('import-csv-batch')
    })

    it('has children array', () => {
      expect(Array.isArray(parentRoute.children)).toBe(true)
      expect(parentRoute.children.length).toBeGreaterThan(0)
    })
  })

  describe('list child route', () => {
    const listRoute = routes[0].children[0]

    it('has empty path (default child)', () => {
      expect(listRoute.path).toBe('')
    })

    it('has name matching routeNamePrefix', () => {
      expect(listRoute.name).toBe('csv-batch')
    })

    it('has lazy-loaded component', () => {
      expect(typeof listRoute.component).toBe('function')
    })
  })

  describe('lazy-loaded components resolve', () => {
    it('parent component is a function (dynamic import)', () => {
      const parentComponent = routes[0].component
      expect(typeof parentComponent).toBe('function')
    })

    it('list component is a function (dynamic import)', () => {
      const listComponent = routes[0].children[0].component
      expect(typeof listComponent).toBe('function')
    })
  })
})
