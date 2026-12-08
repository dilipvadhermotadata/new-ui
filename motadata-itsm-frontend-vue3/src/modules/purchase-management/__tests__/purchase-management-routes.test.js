import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({
  default: { name: 'PurchaseManagementMain', template: '<div />' },
}))
vi.mock('../views/gl-code-list.vue', () => ({
  default: { name: 'GlCodeList', template: '<div />' },
}))
vi.mock('../views/cost-center-list.vue', () => ({
  default: { name: 'CostCenterList', template: '<div />' },
}))
vi.mock('../views/address-list.vue', () => ({
  default: { name: 'AddressList', template: '<div />' },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import routes from '../purchase-management-routes'

describe('purchase-management/purchase-management-routes.js', () => {
  const root = routes[0]
  const t = (key) => key
  const tc = (key) => key

  it('exports an array with one root route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('root path is "purchase-management"', () => {
    expect(root.path).toBe('purchase-management')
  })

  it('root redirects to "admin.purchase-management.gl-code"', () => {
    expect(root.redirect).toEqual({ name: 'admin.purchase-management.gl-code' })
  })

  it('root meta.moduleName is "purchase-management"', () => {
    expect(root.meta.moduleName).toBe('purchase-management')
  })

  it('root meta.nonLinked is true', () => {
    expect(root.meta.nonLinked).toBe(true)
  })

  describe('titleFn', () => {
    it('returns "purchase management"', () => {
      expect(root.meta.titleFn({}, t, tc)).toBe('purchase management')
    })
  })

  describe('children', () => {
    it('has 3 children: gl-code, cost-center, address', () => {
      expect(root.children).toHaveLength(3)
    })

    it('gl-code child has correct name', () => {
      expect(root.children.find((c) => c.path === 'gl-code').name).toBe(
        'admin.purchase-management.gl-code'
      )
    })

    it('cost-center child has correct name', () => {
      expect(root.children.find((c) => c.path === 'cost-center').name).toBe(
        'admin.purchase-management.cost-center'
      )
    })

    it('address child has correct name', () => {
      expect(root.children.find((c) => c.path === 'address').name).toBe(
        'admin.purchase-management.address'
      )
    })

    it('gl-code breadcrumbKey returns "gl_code"', () => {
      expect(root.children.find((c) => c.path === 'gl-code').meta.breadcrumbKey({}, t, tc)).toBe(
        'gl_code'
      )
    })

    it('cost-center breadcrumbKey returns "cost_center"', () => {
      expect(
        root.children.find((c) => c.path === 'cost-center').meta.breadcrumbKey({}, t, tc)
      ).toBe('cost_center')
    })

    it('address breadcrumbKey returns "address"', () => {
      expect(root.children.find((c) => c.path === 'address').meta.breadcrumbKey({}, t, tc)).toBe(
        'address'
      )
    })

    it('gl-code component is a function (lazy-loaded)', () => {
      expect(typeof root.children.find((c) => c.path === 'gl-code').component).toBe('function')
    })

    it('cost-center component is a function (lazy-loaded)', () => {
      expect(typeof root.children.find((c) => c.path === 'cost-center').component).toBe('function')
    })

    it('address component is a function (lazy-loaded)', () => {
      expect(typeof root.children.find((c) => c.path === 'address').component).toBe('function')
    })

    it('gl-code component resolves to a module when invoked', async () => {
      const mod = await root.children.find((c) => c.path === 'gl-code').component()
      expect(mod).toBeDefined()
      expect(mod.default).toBeDefined()
    })

    it('cost-center component resolves to a module when invoked', async () => {
      const mod = await root.children.find((c) => c.path === 'cost-center').component()
      expect(mod).toBeDefined()
      expect(mod.default).toBeDefined()
    })

    it('address component resolves to a module when invoked', async () => {
      const mod = await root.children.find((c) => c.path === 'address').component()
      expect(mod).toBeDefined()
      expect(mod.default).toBeDefined()
    })
  })

  describe('root', () => {
    it('component is a function (lazy-loaded)', () => {
      expect(typeof root.component).toBe('function')
    })

    it('component resolves to a module when invoked', async () => {
      const mod = await root.component()
      expect(mod).toBeDefined()
      expect(mod.default).toBeDefined()
    })

    it('titleFn uses both translator and pluralTranslator', () => {
      const result = root.meta.titleFn(
        {},
        (k) => `t:${k}`,
        (k) => `tc:${k}`
      )
      expect(result).toContain('tc:purchase')
      expect(result).toContain('t:management')
    })
  })
})
