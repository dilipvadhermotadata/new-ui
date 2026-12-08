import { describe, it, expect, vi } from 'vitest'

vi.mock('../views/main.vue', () => ({ default: { name: 'BusinessServiceMain', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'BusinessServiceList', template: '<div />' } }))

import routes from '../business-service-routes'

describe('business-service-routes', () => {
  const [parentRoute] = routes

  it('exports exactly one parent route', () => {
    expect(routes).toHaveLength(1)
  })

  it('parent route path equals config.routePrefix', () => {
    expect(parentRoute.path).toBe('business-service')
  })

  it('parent route has a lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('parent route meta.breadcrumbKey is organization', () => {
    expect(parentRoute.meta.breadcrumbKey).toBe('organization')
  })

  it('parent route meta.moduleName is business-service', () => {
    expect(parentRoute.meta.moduleName).toBe('business-service')
  })

  describe('child routes', () => {
    let child

    beforeEach(() => {
      child = parentRoute.children[0]
    })

    it('has exactly one child route', () => {
      expect(parentRoute.children).toHaveLength(1)
    })

    it('child path is empty string (index route)', () => {
      expect(child.path).toBe('')
    })

    it('child name matches routeNamePrefix', () => {
      expect(child.name).toBe('business-service')
    })

    it('child has a lazy-loaded component', () => {
      expect(typeof child.component).toBe('function')
    })

    it('child meta.breadcrumbKey is business_service', () => {
      expect(child.meta.breadcrumbKey).toBe('business_service')
    })

    describe('titleFn', () => {
      it('is a function', () => {
        expect(typeof child.meta.titleFn).toBe('function')
      })

      it('returns a string containing business and service', () => {
        const translator = (k) => k
        const result = child.meta.titleFn({}, translator, translator)
        expect(typeof result).toBe('string')
        expect(result).toContain('business')
        expect(result).toContain('service')
      })

      it('uses the pluralTranslator for both tokens', () => {
        const pluralTranslator = vi.fn((k) => k + '_plural')
        child.meta.titleFn({}, vi.fn((k) => k), pluralTranslator)
        expect(pluralTranslator).toHaveBeenCalledWith('business')
        expect(pluralTranslator).toHaveBeenCalledWith('service')
      })
    })
  })

  describe('lazy-loaded components', () => {
    it('parent route component factory resolves to the main view', async () => {
      const component = await parentRoute.component()
      expect(component.default.name).toBe('BusinessServiceMain')
    })

    it('child route component factory resolves to the list view', async () => {
      const child = parentRoute.children[0]
      const component = await child.component()
      expect(component.default.name).toBe('BusinessServiceList')
    })
  })
})
