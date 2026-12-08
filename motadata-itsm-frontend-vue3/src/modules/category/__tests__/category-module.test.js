import { describe, it, expect, vi } from 'vitest'

const mockRoutes = vi.hoisted(() => [{ path: '/category', children: [] }])

vi.mock('../category-routes', () => ({
  default: mockRoutes,
}))

vi.mock('../config', () => ({
  default: {
    name: 'category',
    translationKey: 'category-module',
    routePrefix: 'category',
    routeNamePrefix: 'admin.category',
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
    getName() {
      return this.name
    }
    getConfig() {
      return this.config
    }
    getTranslationKey() {
      return this.translationKey
    }
    getRoutePrefix() {
      return this.config.routePrefix
    }
    getRouteNamePrefix() {
      return this.config.routeNamePrefix
    }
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

import CategoryModule from '../category.js'

describe('CategoryModule', () => {
  it('instantiates without throwing', () => {
    expect(() => new CategoryModule()).not.toThrow()
  })

  it('passes name "category" to BaseModule', () => {
    expect(new CategoryModule().getName()).toBe('category')
  })

  it('passes the full config to BaseModule', () => {
    const mod = new CategoryModule()
    const cfg = mod.getConfig()
    expect(cfg.name).toBe('category')
    expect(cfg.translationKey).toBe('category-module')
    expect(cfg.routePrefix).toBe('category')
    expect(cfg.routeNamePrefix).toBe('admin.category')
    expect(cfg.directRoutesAvailable).toBe(false)
  })

  it('sets translationKey from config', () => {
    expect(new CategoryModule().getTranslationKey()).toBe('category-module')
  })

  it('overrides this.routes with imported routes', () => {
    expect(new CategoryModule().routes).toBe(mockRoutes)
  })

  it('getRoutes returns empty array (directRoutesAvailable: false)', () => {
    expect(new CategoryModule().getRoutes()).toEqual([])
  })

  it('getRoute builds named route with admin.category prefix', () => {
    expect(new CategoryModule().getRoute('list')).toEqual({
      name: 'admin.category.list',
    })
  })

  it('getRoute without args returns bare routeNamePrefix', () => {
    expect(new CategoryModule().getRoute()).toEqual({
      name: 'admin.category',
    })
  })

  it('getRoutePrefix returns "category"', () => {
    expect(new CategoryModule().getRoutePrefix()).toBe('category')
  })

  it('getRouteNamePrefix returns "admin.category"', () => {
    expect(new CategoryModule().getRouteNamePrefix()).toBe('admin.category')
  })
})
