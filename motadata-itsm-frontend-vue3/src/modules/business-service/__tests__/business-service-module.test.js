import { describe, it, expect, vi } from 'vitest'

const mockRoutes = vi.hoisted(() => [{ path: '/business-service', children: [] }])

vi.mock('../business-service-routes', () => ({
  default: mockRoutes,
}))

vi.mock('../config', () => ({
  default: {
    name: 'business-service',
    translationKey: 'business-service-module',
    routePrefix: 'business-service',
    routeNamePrefix: 'business-service',
    directRoutesAvailable: false,
  },
}))

vi.mock('../../baseModules', () => ({
  default: class BaseModule {
    constructor(name, config = {}) {
      this.name = name
      this.config = config
      this.routes = config.routes || []
      this.translationKey = config.translationKey || name
    }
    getName() { return this.name }
    getConfig() { return this.config }
    getTranslationKey() { return this.translationKey }
    getRoutePrefix() { return this.config.routePrefix }
    getRouteNamePrefix() { return this.config.routeNamePrefix }
    getRoutes() {
      if (this.config.directRoutesAvailable === false) return []
      return this.routes
    }
    getRoute(routeName, routeArgs = {}) {
      return {
        name: `${this.getRouteNamePrefix()}${routeName ? `.${routeName}` : ''}`,
        ...routeArgs,
      }
    }
  },
}))

import BusinessServiceModule from '../business-service.js'

describe('BusinessServiceModule', () => {
  it('instantiates without throwing', () => {
    expect(() => new BusinessServiceModule()).not.toThrow()
  })

  it('passes name "business-service" to BaseModule', () => {
    expect(new BusinessServiceModule().getName()).toBe('business-service')
  })

  it('passes the full config to BaseModule', () => {
    const mod = new BusinessServiceModule()
    const cfg = mod.getConfig()
    expect(cfg.name).toBe('business-service')
    expect(cfg.translationKey).toBe('business-service-module')
    expect(cfg.routePrefix).toBe('business-service')
    expect(cfg.routeNamePrefix).toBe('business-service')
    expect(cfg.directRoutesAvailable).toBe(false)
  })

  it('sets translationKey from config', () => {
    expect(new BusinessServiceModule().getTranslationKey()).toBe('business-service-module')
  })

  it('overrides this.routes with imported routes', () => {
    expect(new BusinessServiceModule().routes).toBe(mockRoutes)
  })

  it('getRoutes returns empty array (directRoutesAvailable: false)', () => {
    expect(new BusinessServiceModule().getRoutes()).toEqual([])
  })

  it('getRoute builds named route with business-service prefix', () => {
    expect(new BusinessServiceModule().getRoute('list')).toEqual({ name: 'business-service.list' })
  })

  it('getRoute without args returns bare routeNamePrefix', () => {
    expect(new BusinessServiceModule().getRoute()).toEqual({ name: 'business-service' })
  })

  it('getRoutePrefix returns "business-service"', () => {
    expect(new BusinessServiceModule().getRoutePrefix()).toBe('business-service')
  })

  it('getRouteNamePrefix returns "business-service"', () => {
    expect(new BusinessServiceModule().getRouteNamePrefix()).toBe('business-service')
  })
})
