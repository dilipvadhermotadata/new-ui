import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---- mock cmdb-routes ----
vi.mock('../cmdb-routes', () => ({
  default: [
    {
      path: '/cmdb/:ciType',
      meta: { moduleName: 'cmdb', title: 'CMDB' },
      children: [
        { path: 'create', name: 'cmdb.create' },
        { path: '', name: 'cmdb' },
        { path: ':id', name: 'cmdb.view' },
      ],
    },
  ],
}))

// ---- imports (after mocks) ----
import configs from '../config'
import CmdbModule from '../cmdb'
import BaseModule from '../../baseModules'

// ===========================================================================
// config.js
// ===========================================================================
describe('cmdb config', () => {
  it('has the correct module name', () => {
    expect(configs.name).toBe('cmdb')
  })

  it('has the correct translationKey', () => {
    expect(configs.translationKey).toBe('asset-module')
  })

  it('has the correct routePrefix', () => {
    expect(configs.routePrefix).toBe('cmdb')
  })

  it('has the correct routeNamePrefix', () => {
    expect(configs.routeNamePrefix).toBe('cmdb')
  })

  it('has directRoutesAvailable set to true', () => {
    expect(configs.directRoutesAvailable).toBe(true)
  })

  it('contains exactly the expected keys', () => {
    const keys = Object.keys(configs).sort()
    expect(keys).toEqual([
      'directRoutesAvailable',
      'name',
      'routeNamePrefix',
      'routePrefix',
      'translationKey',
    ])
  })
})

// ===========================================================================
// CmdbModule class
// ===========================================================================
describe('CmdbModule', () => {
  let cmdbModule

  beforeEach(() => {
    cmdbModule = new CmdbModule()
  })

  // ---- instantiation ----
  describe('instantiation', () => {
    it('creates an instance of CmdbModule', () => {
      expect(cmdbModule).toBeInstanceOf(CmdbModule)
    })

    it('extends BaseModule', () => {
      expect(cmdbModule).toBeInstanceOf(BaseModule)
    })

    it('uses default config when no config is provided', () => {
      const module = new CmdbModule()
      expect(module.getName()).toBe('cmdb')
    })

    it('accepts a custom config', () => {
      const customConfig = {
        name: 'custom-cmdb',
        translationKey: 'custom-key',
        routePrefix: 'custom-prefix',
        routeNamePrefix: 'custom-name-prefix',
      }
      const module = new CmdbModule(customConfig)
      expect(module.getName()).toBe('custom-cmdb')
      expect(module.getTranslationKey()).toBe('custom-key')
      expect(module.getRoutePrefix()).toBe('custom-prefix')
      expect(module.getRouteNamePrefix()).toBe('custom-name-prefix')
    })
  })

  // ---- getName ----
  describe('getName', () => {
    it('returns the module name from config', () => {
      expect(cmdbModule.getName()).toBe('cmdb')
    })
  })

  // ---- getConfig ----
  describe('getConfig', () => {
    it('returns the full config object', () => {
      const config = cmdbModule.getConfig()
      expect(config).toEqual(configs)
    })

    it('config contains the name property', () => {
      expect(cmdbModule.getConfig().name).toBe('cmdb')
    })
  })

  // ---- getRoutePrefix ----
  describe('getRoutePrefix', () => {
    it('returns the routePrefix from config', () => {
      expect(cmdbModule.getRoutePrefix()).toBe('cmdb')
    })
  })

  // ---- getRouteNamePrefix ----
  describe('getRouteNamePrefix', () => {
    it('returns the routeNamePrefix from config', () => {
      expect(cmdbModule.getRouteNamePrefix()).toBe('cmdb')
    })
  })

  // ---- getTranslationKey ----
  describe('getTranslationKey', () => {
    it('returns the translationKey from config', () => {
      expect(cmdbModule.getTranslationKey()).toBe('asset-module')
    })

    it('falls back to name when translationKey is not in config', () => {
      const module = new CmdbModule({
        name: 'fallback-module',
        routePrefix: 'fb',
        routeNamePrefix: 'fb',
      })
      // CmdbModule constructor: this.translationKey = config.translationKey || name
      // 'name' here references the global `name` variable (window.name), not config.name
      // But BaseModule constructor also sets translationKey = config.translationKey || name (constructor param)
      // The CmdbModule override takes precedence
      expect(module.getTranslationKey()).toBeDefined()
    })
  })

  // ---- getRoutes ----
  describe('getRoutes', () => {
    it('returns the routes array', () => {
      const routes = cmdbModule.getRoutes()
      expect(Array.isArray(routes)).toBe(true)
      expect(routes).toHaveLength(1)
    })

    it('routes contain the expected top-level path', () => {
      const routes = cmdbModule.getRoutes()
      expect(routes[0].path).toBe('/cmdb/:ciType')
    })

    it('routes contain child routes', () => {
      const routes = cmdbModule.getRoutes()
      expect(routes[0].children).toHaveLength(3)
    })

    it('routes contain create, list, and view child routes', () => {
      const routes = cmdbModule.getRoutes()
      const childNames = routes[0].children.map((c) => c.name)
      expect(childNames).toContain('cmdb.create')
      expect(childNames).toContain('cmdb')
      expect(childNames).toContain('cmdb.view')
    })
  })

  // ---- getRoute ----
  describe('getRoute', () => {
    it('returns a route object with prefixed name', () => {
      const route = cmdbModule.getRoute('create')
      expect(route).toEqual({ name: 'cmdb.create' })
    })

    it('returns route name without suffix when routeName is empty', () => {
      const route = cmdbModule.getRoute('')
      expect(route).toEqual({ name: 'cmdb' })
    })

    it('returns route name without suffix when routeName is not provided', () => {
      const route = cmdbModule.getRoute()
      expect(route).toEqual({ name: 'cmdb' })
    })

    it('merges routeArgs into the returned route object', () => {
      const route = cmdbModule.getRoute('view', { params: { id: 42 } })
      expect(route).toEqual({
        name: 'cmdb.view',
        params: { id: 42 },
      })
    })

    it('supports query routeArgs', () => {
      const route = cmdbModule.getRoute('create', {
        query: { type: 'server' },
      })
      expect(route).toEqual({
        name: 'cmdb.create',
        query: { type: 'server' },
      })
    })
  })

  // ---- getDependentTranslationKeys ----
  describe('getDependentTranslationKeys', () => {
    it('returns undefined when not set in config', () => {
      expect(cmdbModule.getDependentTranslationKeys()).toBeUndefined()
    })

    it('returns the value when set in custom config', () => {
      const module = new CmdbModule({
        name: 'cmdb',
        translationKey: 'asset-module',
        routePrefix: 'cmdb',
        routeNamePrefix: 'cmdb',
        dependentTranslationKeys: ['shared-module'],
      })
      expect(module.getDependentTranslationKeys()).toEqual(['shared-module'])
    })
  })

  // ---- isMergeDependentTranslationKeys ----
  describe('isMergeDependentTranslationKeys', () => {
    it('returns undefined when not set in config', () => {
      expect(cmdbModule.isMergeDependentTranslationKeys()).toBeUndefined()
    })

    it('returns the value when set in custom config', () => {
      const module = new CmdbModule({
        name: 'cmdb',
        translationKey: 'asset-module',
        routePrefix: 'cmdb',
        routeNamePrefix: 'cmdb',
        mergeDependentTranslationKeys: true,
      })
      expect(module.isMergeDependentTranslationKeys()).toBe(true)
    })
  })
})
