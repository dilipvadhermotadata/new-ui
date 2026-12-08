/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for asset-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'AssetMain', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'AssetCreate', template: '<div />' } }))
vi.mock('../views/software-meter.vue', () => ({
  default: { name: 'SoftwareMeter', template: '<div />' },
}))
vi.mock('../views/list.vue', () => ({ default: { name: 'AssetList', template: '<div />' } }))
vi.mock('../views/view.vue', () => ({ default: { name: 'AssetView', template: '<div />' } }))

import routes from '@modules/asset/asset-routes'

describe('Asset Routes', () => {
  it('exports an array of routes', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBe(3)
  })

  describe('create route (no assetType)', () => {
    const createRoute = routes[0]

    it('has correct path', () => {
      expect(createRoute.path).toBe('/asset/create')
    })

    it('has moduleName in meta', () => {
      expect(createRoute.meta).toEqual({ moduleName: 'asset' })
    })

    it('has lazy-loaded component', () => {
      expect(typeof createRoute.component).toBe('function')
    })

    it('has one child route with empty path and asset.create name', () => {
      expect(Array.isArray(createRoute.children)).toBe(true)
      expect(createRoute.children).toHaveLength(1)
      expect(createRoute.children[0].path).toBe('')
      expect(createRoute.children[0].name).toBe('asset.create')
      expect(typeof createRoute.children[0].component).toBe('function')
    })
  })

  describe('software-meter route', () => {
    const swMeterRoute = routes[1]

    it('has correct path with :assetType param', () => {
      expect(swMeterRoute.path).toBe('/asset/:assetType/software-meter')
    })

    it('has moduleName in meta', () => {
      expect(swMeterRoute.meta).toEqual({ moduleName: 'asset' })
    })

    it('has lazy-loaded component', () => {
      expect(typeof swMeterRoute.component).toBe('function')
    })

    it('has one child route with asset.software-meter name', () => {
      expect(swMeterRoute.children).toHaveLength(1)
      expect(swMeterRoute.children[0].path).toBe('')
      expect(swMeterRoute.children[0].name).toBe('asset.software-meter')
      expect(typeof swMeterRoute.children[0].component).toBe('function')
    })
  })

  describe('main asset route (list/view)', () => {
    const mainRoute = routes[2]

    it('has correct path with :assetType param', () => {
      expect(mainRoute.path).toBe('/asset/:assetType')
    })

    it('has moduleName in meta', () => {
      expect(mainRoute.meta).toEqual({ moduleName: 'asset' })
    })

    it('has lazy-loaded component', () => {
      expect(typeof mainRoute.component).toBe('function')
    })

    it('has list and view children', () => {
      expect(mainRoute.children).toHaveLength(2)
    })

    it('list route has empty path and asset name', () => {
      const listRoute = mainRoute.children[0]
      expect(listRoute.path).toBe('')
      expect(listRoute.name).toBe('asset')
      expect(typeof listRoute.component).toBe('function')
    })

    it('view route has :id param and asset.view name', () => {
      const viewRoute = mainRoute.children[1]
      expect(viewRoute.path).toBe(':id')
      expect(viewRoute.name).toBe('asset.view')
      expect(typeof viewRoute.component).toBe('function')
    })
  })

  it('all child route names are unique', () => {
    const allNames = routes.flatMap((r) => r.children.map((c) => c.name))
    expect(new Set(allNames).size).toBe(allNames.length)
  })
})
