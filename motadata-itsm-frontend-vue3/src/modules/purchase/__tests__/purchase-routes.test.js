import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'PurchaseMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'PurchaseList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({
  default: { name: 'PurchaseCreate', template: '<div />' },
}))
vi.mock('../views/edit.vue', () => ({ default: { name: 'PurchaseEdit', template: '<div />' } }))
vi.mock('../views/view.vue', () => ({ default: { name: 'PurchaseView', template: '<div />' } }))

import routes from '../purchase-routes'

describe('Purchase Routes', () => {
  const root = routes[0]

  it('has correct root path /purchase', () => {
    expect(root.path).toBe('/purchase')
  })

  it('has moduleName in meta', () => {
    expect(root.meta.moduleName).toBe('purchase')
  })

  it('has lazy-loaded root component', () => {
    expect(typeof root.component).toBe('function')
  })

  it('has 4 child routes', () => {
    expect(root.children).toHaveLength(4)
  })

  it('child routes have correct names', () => {
    const names = root.children.map((r) => r.name)
    expect(names).toContain('purchase')
    expect(names).toContain('purchase.create')
    expect(names).toContain('purchase.edit')
    expect(names).toContain('purchase.view')
  })

  it('edit and view routes have :id param', () => {
    const edit = root.children.find((r) => r.name === 'purchase.edit')
    const view = root.children.find((r) => r.name === 'purchase.view')
    expect(edit.path).toBe('edit/:id')
    expect(view.path).toBe(':id')
  })

  it('all child components are lazy-loaded', () => {
    root.children.forEach((child) => {
      expect(typeof child.component).toBe('function')
    })
  })

  // Asserting the loaders are functions leaves the import() bodies unexecuted;
  // resolving them is what proves each route points at the view it claims to.
  describe('lazy component loaders resolve', () => {
    it('root loader resolves to the main view', async () => {
      const resolved = await root.component()
      expect(resolved.default.name).toBe('PurchaseMain')
    })

    it.each([
      ['purchase', 'PurchaseList'],
      ['purchase.create', 'PurchaseCreate'],
      ['purchase.edit', 'PurchaseEdit'],
      ['purchase.view', 'PurchaseView'],
    ])('%s loader resolves to %s', async (routeName, componentName) => {
      const child = root.children.find((r) => r.name === routeName)
      const resolved = await child.component()
      expect(resolved.default.name).toBe(componentName)
    })

    it('every child loader resolves to a defined component', async () => {
      const resolved = await Promise.all(root.children.map((c) => c.component()))
      resolved.forEach((r) => expect(r.default).toBeDefined())
    })
  })

  describe('route derivation from config', () => {
    it('derives every child name from the route name prefix', () => {
      root.children.forEach((child) => {
        expect(child.name.startsWith('purchase')).toBe(true)
      })
    })

    it('gives the list route the bare prefix as its name', () => {
      const list = root.children.find((r) => r.path === '')
      expect(list.name).toBe('purchase')
    })

    it('exports a single root route', () => {
      expect(routes).toHaveLength(1)
    })
  })
})
