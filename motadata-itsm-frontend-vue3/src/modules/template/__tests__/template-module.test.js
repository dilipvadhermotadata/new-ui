import { describe, it, expect, beforeEach, vi } from 'vitest'

// Routes are stubbed so the module test never pulls the view import chain.
vi.mock('../template-routes', () => ({
  default: [{ path: 'templates', name: 'stub-route', children: [] }],
}))

import TemplatesModule from '../template.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'
import routes from '../template-routes'

describe('TemplatesModule', () => {
  let module

  beforeEach(() => {
    vi.clearAllMocks()
    module = new TemplatesModule()
  })

  describe('construction', () => {
    it('extends BaseModule', () => {
      expect(module).toBeInstanceOf(BaseModule)
      expect(module).toBeInstanceOf(TemplatesModule)
    })

    it('takes its name from the config', () => {
      expect(module.getName()).toBe('templates')
      expect(module.getName()).toBe(config.name)
    })

    it('exposes the config object itself', () => {
      expect(module.getConfig()).toBe(config)
    })

    it('stores the raw route array', () => {
      expect(module.routes).toBe(routes)
    })
  })

  describe('translation keys', () => {
    it('returns the configured translation key', () => {
      expect(module.getTranslationKey()).toBe('templates-module')
      expect(module.getTranslationKey()).toBe(config.translationKey)
    })

    it('has no dependent translation keys configured', () => {
      expect(module.getDependentTranslationKeys()).toBeUndefined()
    })

    it('does not opt into merging dependent translation keys', () => {
      expect(module.isMergeDependentTranslationKeys()).toBeUndefined()
    })
  })

  describe('route prefixes', () => {
    it('returns the configured route prefix', () => {
      expect(module.getRoutePrefix()).toBe(config.routePrefix)
    })

    it('returns the admin-scoped route name prefix', () => {
      expect(module.getRouteNamePrefix()).toBe('admin.templates')
    })
  })

  describe('getRoutes', () => {
    // directRoutesAvailable is false: this is an admin child module, so its
    // routes are mounted under /admin rather than returned as top-level routes.
    it('reports no top-level routes', () => {
      expect(config.directRoutesAvailable).toBe(false)
      expect(module.getRoutes()).toEqual([])
    })

    it('still keeps the raw routes available on the instance', () => {
      expect(module.routes).toEqual(routes)
      expect(module.routes.length).toBeGreaterThan(0)
    })
  })

  describe('getRoute', () => {
    it('prefixes a named route', () => {
      expect(module.getRoute('list')).toEqual({ name: 'admin.templates.list' })
    })

    it('returns the bare prefix when no name is given', () => {
      expect(module.getRoute()).toEqual({ name: 'admin.templates' })
      expect(module.getRoute('')).toEqual({ name: 'admin.templates' })
    })

    it('merges extra route arguments', () => {
      expect(module.getRoute('view', { params: { id: 7 } })).toEqual({
        name: 'admin.templates.view',
        params: { id: 7 },
      })
    })

    it('lets route arguments override the generated name', () => {
      expect(module.getRoute('view', { name: 'custom' })).toEqual({ name: 'custom' })
    })
  })

  describe('independence between instances', () => {
    it('builds equivalent instances each time', () => {
      const other = new TemplatesModule()
      expect(other).not.toBe(module)
      expect(other.getName()).toBe(module.getName())
      expect(other.getRoutes()).toEqual(module.getRoutes())
    })
  })
})
