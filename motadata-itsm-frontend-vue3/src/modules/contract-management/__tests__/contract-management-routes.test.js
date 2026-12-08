import { describe, it, expect, vi } from 'vitest'

vi.mock('../views/main.vue', () => ({ default: { name: 'Main', template: '<div />' } }))
vi.mock('../views/contract-type-list.vue', () => ({ default: { name: 'ContractTypeList', template: '<div />' } }))

import routes from '../contract-management-routes'

describe('contract-management-routes', () => {
  const [parentRoute] = routes

  it('exports exactly one parent route', () => {
    expect(routes).toHaveLength(1)
  })

  it('parent route path equals config.routePrefix', () => {
    expect(parentRoute.path).toBe('contract-management')
  })

  it('parent route has a lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('parent route redirects to contract-types child route', () => {
    expect(parentRoute.redirect).toEqual({ name: 'admin.contract-management.contract-types' })
  })

  describe('parent route meta', () => {
    it('has moduleName contract-management', () => {
      expect(parentRoute.meta.moduleName).toBe('contract-management')
    })

    it('has breadcrumbKey contract-management', () => {
      expect(parentRoute.meta.breadcrumbKey).toBe('contract-management')
    })

    it('has nonLinked:true', () => {
      expect(parentRoute.meta.nonLinked).toBe(true)
    })

    describe('titleFn', () => {
      it('is a function', () => {
        expect(typeof parentRoute.meta.titleFn).toBe('function')
      })

      it('returns string containing contract and management', () => {
        const result = parentRoute.meta.titleFn({}, (k) => k, (k) => k)
        expect(typeof result).toBe('string')
        expect(result).toContain('contract')
        expect(result).toContain('management')
      })

      it('uses pluralTranslator for contract token', () => {
        const pluralTranslator = vi.fn((k) => k)
        const translator = vi.fn((k) => k)
        parentRoute.meta.titleFn({}, translator, pluralTranslator)
        expect(pluralTranslator).toHaveBeenCalledWith('contract')
      })

      it('uses base translator for management token', () => {
        const pluralTranslator = vi.fn((k) => k)
        const translator = vi.fn((k) => k)
        parentRoute.meta.titleFn({}, translator, pluralTranslator)
        expect(translator).toHaveBeenCalledWith('management')
      })
    })
  })

  describe('child routes', () => {
    let child

    beforeEach(() => {
      child = parentRoute.children[0]
    })

    it('has exactly one child route', () => {
      expect(parentRoute.children).toHaveLength(1)
    })

    it('child path is contract-types', () => {
      expect(child.path).toBe('contract-types')
    })

    it('child name is admin.contract-management.contract-types', () => {
      expect(child.name).toBe('admin.contract-management.contract-types')
    })

    it('child has a lazy-loaded component', () => {
      expect(typeof child.component).toBe('function')
    })

    describe('child meta.breadcrumbKey (function)', () => {
      it('is a function', () => {
        expect(typeof child.meta.breadcrumbKey).toBe('function')
      })

      it('returns string containing contract_type', () => {
        const result = child.meta.breadcrumbKey({}, (k) => k, (k) => k)
        expect(typeof result).toBe('string')
        expect(result).toContain('contract_type')
      })

      it('uses pluralTranslator for contract_type', () => {
        const pluralTranslator = vi.fn((k) => k)
        child.meta.breadcrumbKey({}, vi.fn(), pluralTranslator)
        expect(pluralTranslator).toHaveBeenCalledWith('contract_type', 2)
      })
    })
  })

  describe('lazy-loaded component loaders', () => {
    it('parent component loader resolves to main.vue', async () => {
      const mod = await parentRoute.component()
      expect(mod).toBeDefined()
      expect(mod.default.name).toBe('Main')
    })

    it('child component loader resolves to contract-type-list.vue', async () => {
      const childRoute = parentRoute.children[0]
      const mod = await childRoute.component()
      expect(mod).toBeDefined()
      expect(mod.default.name).toBe('ContractTypeList')
    })
  })
})
