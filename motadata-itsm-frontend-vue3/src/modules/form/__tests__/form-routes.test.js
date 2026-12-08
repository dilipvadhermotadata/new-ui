import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'FormMain', template: '<div />' } }))
vi.mock('../views/builder.vue', () => ({ default: { name: 'FormBuilder', template: '<div />' } }))

vi.mock('../config', () => ({
  default: {
    name: 'form',
    translationKey: 'form-module',
    routePrefix: 'form',
    routeNamePrefix: 'form',
  },
}))

vi.mock('@/constants', () => ({
  default: {
    USER: 'user',
    ASSET: 'asset',
    PRODUCT: 'product',
    VENDOR: 'vendor',
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
    ASSET_MOVEMENT: 'asset_movement',
  },
}))

import formRoutes from '../form-routes'

describe('form-routes', () => {
  it('exports an array of routes', () => {
    expect(Array.isArray(formRoutes)).toBe(true)
    expect(formRoutes.length).toBe(1)
  })

  it('root route has path form', () => {
    expect(formRoutes[0].path).toBe('form')
  })

  it('root route has a lazy-loaded component', () => {
    expect(typeof formRoutes[0].component).toBe('function')
  })

  it('root route meta has moduleName "form"', () => {
    expect(formRoutes[0].meta.moduleName).toBe('form')
  })

  it('root route meta has nonLinked true', () => {
    expect(formRoutes[0].meta.nonLinked).toBe(true)
  })

  it('root route has children', () => {
    expect(Array.isArray(formRoutes[0].children)).toBe(true)
    expect(formRoutes[0].children.length).toBe(1)
  })

  describe('child route', () => {
    const child = formRoutes[0].children[0]

    it('has path ":moduleName"', () => {
      expect(child.path).toBe(':moduleName')
    })

    it('has name "form"', () => {
      expect(child.name).toBe('form')
    })

    it('has a lazy-loaded component', () => {
      expect(typeof child.component).toBe('function')
    })

    it('has a breadcrumbKey function in meta', () => {
      expect(typeof child.meta.breadcrumbKey).toBe('function')
    })
  })

  describe('titleFn', () => {
    const titleFn = formRoutes[0].meta.titleFn
    const translator = (key) => key
    const pluralTranslator = (key) => `${key}s`

    it('returns pluralized "user" for user moduleName', () => {
      const route = { params: { moduleName: 'user' } }
      expect(titleFn(route, translator, pluralTranslator)).toBe('users')
    })

    it('returns "supplier management" for product moduleName', () => {
      const route = { params: { moduleName: 'product' } }
      expect(titleFn(route, translator, pluralTranslator)).toBe(
        'supplier management'
      )
    })

    it('returns "supplier management" for vendor moduleName', () => {
      const route = { params: { moduleName: 'vendor' } }
      expect(titleFn(route, translator, pluralTranslator)).toBe(
        'supplier management'
      )
    })

    it('returns "request management" for feedback moduleName', () => {
      const route = { params: { moduleName: 'feedback' } }
      expect(titleFn(route, translator, pluralTranslator)).toBe(
        'request management'
      )
    })

    it('returns "asset management" for software_license moduleName', () => {
      const route = { params: { moduleName: 'software_license' } }
      expect(titleFn(route, translator, pluralTranslator)).toBe(
        'asset management'
      )
    })

    it('returns "request management" for request moduleName', () => {
      const route = { params: { moduleName: 'request' } }
      expect(titleFn(route, translator, pluralTranslator)).toBe(
        'request management'
      )
    })
  })

  describe('breadcrumbKey', () => {
    const breadcrumbKey = formRoutes[0].children[0].meta.breadcrumbKey
    const translator = (key) => key
    const pluralTranslator = (key) => `${key}s`

    it('returns "moduleName form" for non-special modules', () => {
      const route = { params: { moduleName: 'request' }, query: {} }
      expect(breadcrumbKey(route, translator, pluralTranslator)).toBe(
        'request form'
      )
    })

    it('returns "moduleName custom_fieldss" for user module', () => {
      const route = { params: { moduleName: 'user' }, query: {} }
      expect(breadcrumbKey(route, translator, pluralTranslator)).toBe(
        'user custom_fieldss'
      )
    })

    it('returns "moduleName custom_fieldss" for asset module', () => {
      const route = { params: { moduleName: 'asset' }, query: {} }
      expect(breadcrumbKey(route, translator, pluralTranslator)).toBe(
        'asset custom_fieldss'
      )
    })

    it('returns "moduleName price_fieldss" when fieldType is price for asset', () => {
      const route = {
        params: { moduleName: 'asset' },
        query: { fieldType: 'price' },
      }
      expect(breadcrumbKey(route, translator, pluralTranslator)).toBe(
        'asset price_fieldss'
      )
    })

    it('returns "moduleName custom_fieldss" for product module', () => {
      const route = { params: { moduleName: 'product' }, query: {} }
      expect(breadcrumbKey(route, translator, pluralTranslator)).toBe(
        'product custom_fieldss'
      )
    })

    it('returns "moduleName custom_fieldss" for vendor module', () => {
      const route = { params: { moduleName: 'vendor' }, query: {} }
      expect(breadcrumbKey(route, translator, pluralTranslator)).toBe(
        'vendor custom_fieldss'
      )
    })

    it('returns "moduleName custom_fieldss" for contract module', () => {
      const route = { params: { moduleName: 'contract' }, query: {} }
      expect(breadcrumbKey(route, translator, pluralTranslator)).toBe(
        'contract custom_fieldss'
      )
    })

    it('returns "moduleName custom_fieldss" for purchase module', () => {
      const route = { params: { moduleName: 'purchase' }, query: {} }
      expect(breadcrumbKey(route, translator, pluralTranslator)).toBe(
        'purchase custom_fieldss'
      )
    })

    it('returns "moduleName custom_fieldss" for asset_movement module', () => {
      const route = { params: { moduleName: 'asset_movement' }, query: {} }
      expect(breadcrumbKey(route, translator, pluralTranslator)).toBe(
        'asset_movement custom_fieldss'
      )
    })
  })

  // ── Thunk invocation: covers the `() => import(...)` arrow bodies ──────
  describe('lazy-loaded component thunk invocation', () => {
    it('parent component thunk returns a Promise when invoked', () => {
      const result = formRoutes[0].component()
      expect(result).toBeInstanceOf(Promise)
      result.catch(() => {}) // silence — stubbed view above resolves fast
    })

    it('child component thunk returns a Promise when invoked', () => {
      const result = formRoutes[0].children[0].component()
      expect(result).toBeInstanceOf(Promise)
      result.catch(() => {})
    })

    it('parent and child thunks are distinct function references', () => {
      expect(formRoutes[0].component).not.toBe(formRoutes[0].children[0].component)
    })
  })
})
