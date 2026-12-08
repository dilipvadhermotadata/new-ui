import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/setup.vue', () => ({ default: { name: 'NewSetupView', template: '<div />' } }))

import routes from '../new-setup-routes'

describe('new-setup-routes', () => {
  const parentRoute = routes[0]

  it('exports an array of routes', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('parent route has correct path using config routePrefix', () => {
    expect(parentRoute.path).toBe('/setup')
  })

  it('parent route has moduleName in meta', () => {
    expect(parentRoute.meta.moduleName).toBe('product-setup')
  })

  it('parent route has a component', () => {
    expect(parentRoute.component).toBeDefined()
  })

  it('has children array', () => {
    expect(Array.isArray(parentRoute.children)).toBe(true)
    expect(parentRoute.children.length).toBeGreaterThan(0)
  })

  describe('child routes', () => {
    const defaultChild = parentRoute.children[0]

    it('default child has empty path', () => {
      expect(defaultChild.path).toBe('')
    })

    it('default child has correct name', () => {
      expect(defaultChild.name).toBe('product-setup')
    })

    it('default child has lazy-loaded component', () => {
      expect(typeof defaultChild.component).toBe('function')
    })

    it('all children have unique names', () => {
      const names = parentRoute.children
        .filter((r) => r.name)
        .map((r) => r.name)
      const uniqueNames = new Set(names)
      expect(uniqueNames.size).toBe(names.length)
    })
  })
})
