/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for software-license-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('../views/main.vue', () => ({
  default: { name: 'SoftwareLicenseMain', template: '<div />' },
}))

import routes from '../software-license-routes.js'

describe('SoftwareLicense Routes', () => {
  const parentRoute = routes[0]

  it('exports an array of routes', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBe(1)
  })

  it('parent route has correct path', () => {
    expect(parentRoute.path).toBe('/software-license')
  })

  it('parent route has moduleName in meta', () => {
    expect(parentRoute.meta).toBeDefined()
    expect(parentRoute.meta.moduleName).toBe('software-license')
  })

  it('parent route has a component', () => {
    expect(parentRoute.component).toBeDefined()
  })

  it('defines exactly two children routes', () => {
    expect(Array.isArray(parentRoute.children)).toBe(true)
    expect(parentRoute.children.length).toBe(2)
  })

  describe('child routes', () => {
    it('list route has empty path (default child)', () => {
      const listRoute = parentRoute.children[0]
      expect(listRoute.path).toBe('')
      expect(listRoute.name).toBe('software-license')
    })

    it('list route has lazy-loaded component', () => {
      const listRoute = parentRoute.children[0]
      expect(typeof listRoute.component).toBe('function')
    })

    it('list route defines empty meta object', () => {
      const listRoute = parentRoute.children[0]
      expect(listRoute.meta).toEqual({})
    })

    it('view route has :id param', () => {
      const viewRoute = parentRoute.children[1]
      expect(viewRoute.path).toBe(':id')
      expect(viewRoute.name).toBe('software-license.view')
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

/**
 * The child routes lazy-load, and the existing tests never invoke the loaders -
 * so a route repointed at the wrong view would still pass. These resolve each
 * against a mocked target.
 */
vi.mock('../views/list.vue', () => ({
  default: { name: 'SoftwareLicenseListStub', template: '<div />' },
}))
vi.mock('../views/view.vue', () => ({
  default: { name: 'SoftwareLicenseViewStub', template: '<div />' },
}))

describe('SoftwareLicense Routes resolved targets', () => {
  const children = routes[0].children

  it.each([
    ['', 'SoftwareLicenseListStub'],
    [':id', 'SoftwareLicenseViewStub'],
  ])('route "%s" resolves to %s', async (path, componentName) => {
    const child = children.find((c) => c.path === path)
    expect(child.name).toMatch(/^software-license/)

    const mod = await child.component()

    expect(mod.default.name).toBe(componentName)
  })

  it('lazy-loads both children rather than importing them eagerly', () => {
    children.forEach((c) => expect(typeof c.component).toBe('function'))
  })

  // TFS-42935 M3: parent route is lazy now
  it('lazy-loads the parent container', () => {
    expect(typeof routes[0].component).toBe('function')
  })
})
