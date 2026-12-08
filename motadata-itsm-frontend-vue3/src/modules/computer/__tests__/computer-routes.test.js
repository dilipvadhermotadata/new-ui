/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for computer-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'ComputerMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'ComputerList', template: '<div />' } }))
vi.mock('../views/view.vue', () => ({ default: { name: 'ComputerView', template: '<div />' } }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import routes from '@modules/computer/computer-routes'

describe('Computer Routes', () => {
  const parentRoute = routes[0]

  it('exports an array of routes', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('parent route has correct path pattern', () => {
    expect(parentRoute.path).toBe('/computer/:configType')
  })

  it('parent route has moduleName in meta', () => {
    expect(parentRoute.meta).toBeDefined()
    expect(parentRoute.meta.moduleName).toBe('computer')
  })

  it('parent route has lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('defines children routes', () => {
    expect(Array.isArray(parentRoute.children)).toBe(true)
    expect(parentRoute.children.length).toBe(2)
  })

  describe('child routes', () => {
    it('list route has empty path (default child)', () => {
      const listRoute = parentRoute.children[0]
      expect(listRoute.path).toBe('')
      expect(listRoute.name).toBe('computer')
    })

    it('list route has lazy-loaded component', () => {
      const listRoute = parentRoute.children[0]
      expect(typeof listRoute.component).toBe('function')
    })

    it('view route has :id param', () => {
      const viewRoute = parentRoute.children[1]
      expect(viewRoute.path).toBe(':id')
      expect(viewRoute.name).toBe('computer.view')
    })

    it('view route has lazy-loaded component', () => {
      const viewRoute = parentRoute.children[1]
      expect(typeof viewRoute.component).toBe('function')
    })

    it('all child routes have unique names', () => {
      const names = parentRoute.children.map((r) => r.name)
      expect(new Set(names).size).toBe(names.length)
    })
  })
})
