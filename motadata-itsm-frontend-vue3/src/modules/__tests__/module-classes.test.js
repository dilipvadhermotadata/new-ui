import { describe, it, expect, vi } from 'vitest'

// ============================================================
// Mock route imports for each module as empty arrays
// ============================================================
vi.mock('@/modules/asset/asset-routes', () => ({ default: [] }))
vi.mock('@/modules/form/form-routes', () => ({ default: [] }))
vi.mock('@/modules/patch/patch-routes', () => ({ default: [] }))
vi.mock('@/modules/cmdb/cmdb-routes', () => ({ default: [] }))
vi.mock('@/modules/admin/admin-routes', () => ({ default: [] }))

// ============================================================
// Mock config imports with actual config values
// ============================================================
vi.mock('@/modules/asset/config', () => ({
  default: {
    name: 'asset',
    translationKey: 'asset-module',
    routePrefix: 'asset',
    routeNamePrefix: 'asset',
    directRoutesAvailable: true,
  },
}))

vi.mock('@/modules/form/config', () => ({
  default: {
    name: 'form',
    translationKey: 'form-module',
    routePrefix: 'form',
    routeNamePrefix: 'form',
  },
}))

vi.mock('@/modules/patch/config', () => ({
  default: {
    name: 'patch',
    translationKey: 'patch-module',
    routePrefix: 'patch',
    routeNamePrefix: 'patch',
    directRoutesAvailable: true,
  },
}))

vi.mock('@/modules/cmdb/config', () => ({
  default: {
    name: 'cmdb',
    translationKey: 'asset-module',
    routePrefix: 'cmdb',
    routeNamePrefix: 'cmdb',
    directRoutesAvailable: true,
  },
}))

vi.mock('@/modules/admin/config', () => ({
  default: {
    name: 'admin',
    translationKey: 'admin-module',
    routePrefix: 'admin',
    routeNamePrefix: 'admin',
  },
}))

// ============================================================
// Import classes under test
// ============================================================
import BaseModule from '@/modules/baseModules'
import AssetModule from '@/modules/asset/asset'
import FormModule from '@/modules/form/form'
import PatchModule from '@/modules/patch/patch'
import CmdbModule from '@/modules/cmdb/cmdb'
import AdminModule from '@/modules/admin/admin'

// ============================================================
// BaseModule Tests
// ============================================================
describe('BaseModule', () => {
  describe('constructor with defaults', () => {
    it('creates an instance with just a name', () => {
      const mod = new BaseModule('test')
      expect(mod).toBeInstanceOf(BaseModule)
      expect(mod.name).toBe('test')
      expect(mod.config).toEqual({})
      expect(mod.routes).toEqual([])
      expect(mod.translationKey).toBe('test')
    })
  })

  describe('constructor with custom config', () => {
    it('creates an instance with full config', () => {
      const config = {
        translationKey: 'custom-key',
        routePrefix: 'custom-prefix',
        routeNamePrefix: 'custom-route',
        routes: [{ path: '/test' }],
        dependentTranslationKeys: ['dep-key-1', 'dep-key-2'],
        mergeDependentTranslationKeys: true,
      }
      const mod = new BaseModule('custom', config)
      expect(mod.name).toBe('custom')
      expect(mod.config).toEqual(config)
      expect(mod.routes).toEqual([{ path: '/test' }])
      expect(mod.translationKey).toBe('custom-key')
    })

    it('uses name as translationKey when not provided in config', () => {
      const mod = new BaseModule('fallback-name', { routePrefix: 'fb' })
      expect(mod.translationKey).toBe('fallback-name')
    })

    it('uses empty array for routes when not provided in config', () => {
      const mod = new BaseModule('no-routes', { translationKey: 'nr' })
      expect(mod.routes).toEqual([])
    })
  })

  describe('getName()', () => {
    it('returns the module name', () => {
      const mod = new BaseModule('my-module')
      expect(mod.getName()).toBe('my-module')
    })
  })

  describe('getTranslationKey()', () => {
    it('returns the translation key', () => {
      const mod = new BaseModule('mod', { translationKey: 'mod-key' })
      expect(mod.getTranslationKey()).toBe('mod-key')
    })
  })

  describe('getDependentTranslationKeys()', () => {
    it('returns dependent translation keys from config', () => {
      const keys = ['key-a', 'key-b']
      const mod = new BaseModule('mod', { dependentTranslationKeys: keys })
      expect(mod.getDependentTranslationKeys()).toEqual(['key-a', 'key-b'])
    })

    it('returns undefined when not set in config', () => {
      const mod = new BaseModule('mod')
      expect(mod.getDependentTranslationKeys()).toBeUndefined()
    })
  })

  describe('isMergeDependentTranslationKeys()', () => {
    it('returns true when set in config', () => {
      const mod = new BaseModule('mod', { mergeDependentTranslationKeys: true })
      expect(mod.isMergeDependentTranslationKeys()).toBe(true)
    })

    it('returns false when set to false in config', () => {
      const mod = new BaseModule('mod', {
        mergeDependentTranslationKeys: false,
      })
      expect(mod.isMergeDependentTranslationKeys()).toBe(false)
    })

    it('returns undefined when not set in config', () => {
      const mod = new BaseModule('mod')
      expect(mod.isMergeDependentTranslationKeys()).toBeUndefined()
    })
  })

  describe('getConfig()', () => {
    it('returns the full config object', () => {
      const config = { routePrefix: 'rp', routeNamePrefix: 'rnp' }
      const mod = new BaseModule('mod', config)
      expect(mod.getConfig()).toEqual(config)
    })
  })

  describe('getRoutePrefix()', () => {
    it('returns the route prefix from config', () => {
      const mod = new BaseModule('mod', { routePrefix: 'my-prefix' })
      expect(mod.getRoutePrefix()).toBe('my-prefix')
    })

    it('returns undefined when not set', () => {
      const mod = new BaseModule('mod')
      expect(mod.getRoutePrefix()).toBeUndefined()
    })
  })

  describe('getRouteNamePrefix()', () => {
    it('returns the route name prefix from config', () => {
      const mod = new BaseModule('mod', { routeNamePrefix: 'my-route' })
      expect(mod.getRouteNamePrefix()).toBe('my-route')
    })

    it('returns undefined when not set', () => {
      const mod = new BaseModule('mod')
      expect(mod.getRouteNamePrefix()).toBeUndefined()
    })
  })

  describe('getRoutes()', () => {
    it('returns the routes array', () => {
      const routes = [{ path: '/a' }, { path: '/b' }]
      const mod = new BaseModule('mod', { routes })
      expect(mod.getRoutes()).toEqual(routes)
    })
  })

  describe('getRoute()', () => {
    const mod = new BaseModule('mod', { routeNamePrefix: 'prefix' })

    it('returns route with routeName appended', () => {
      expect(mod.getRoute('view')).toEqual({ name: 'prefix.view' })
    })

    it('returns route with only prefix when routeName is empty', () => {
      expect(mod.getRoute('')).toEqual({ name: 'prefix' })
    })

    it('merges additional route args', () => {
      expect(mod.getRoute('edit', { params: { id: 1 } })).toEqual({
        name: 'prefix.edit',
        params: { id: 1 },
      })
    })

    it('merges query args', () => {
      expect(mod.getRoute('list', { query: { page: 2 } })).toEqual({
        name: 'prefix.list',
        query: { page: 2 },
      })
    })
  })
})

// ============================================================
// Helper to run shared module tests
// ============================================================
function describeModuleClass(
  moduleName,
  ModuleClass,
  expectedConfig,
  ParentClass = BaseModule
) {
  describe(`${moduleName}`, () => {
    let instance

    it('constructor creates instance successfully', () => {
      instance = new ModuleClass()
      expect(instance).toBeInstanceOf(ModuleClass)
      expect(instance).toBeInstanceOf(ParentClass)
    })

    it(`getName() returns '${expectedConfig.name}'`, () => {
      instance = new ModuleClass()
      expect(instance.getName()).toBe(expectedConfig.name)
    })

    it(`getRoutePrefix() returns '${expectedConfig.routePrefix}'`, () => {
      instance = new ModuleClass()
      expect(instance.getRoutePrefix()).toBe(expectedConfig.routePrefix)
    })

    it(`getRouteNamePrefix() returns '${expectedConfig.routeNamePrefix}'`, () => {
      instance = new ModuleClass()
      expect(instance.getRouteNamePrefix()).toBe(
        expectedConfig.routeNamePrefix
      )
    })

    it(`getTranslationKey() returns '${expectedConfig.translationKey}'`, () => {
      instance = new ModuleClass()
      expect(instance.getTranslationKey()).toBe(expectedConfig.translationKey)
    })

    it('getConfig() returns expected config', () => {
      instance = new ModuleClass()
      const config = instance.getConfig()
      expect(config.name).toBe(expectedConfig.name)
      expect(config.translationKey).toBe(expectedConfig.translationKey)
      expect(config.routePrefix).toBe(expectedConfig.routePrefix)
      expect(config.routeNamePrefix).toBe(expectedConfig.routeNamePrefix)
    })

    it(`getRoute('view') returns { name: '${expectedConfig.routeNamePrefix}.view' }`, () => {
      instance = new ModuleClass()
      expect(instance.getRoute('view')).toEqual({
        name: `${expectedConfig.routeNamePrefix}.view`,
      })
    })

    it(`getRoute('') returns { name: '${expectedConfig.routeNamePrefix}' }`, () => {
      instance = new ModuleClass()
      expect(instance.getRoute('')).toEqual({
        name: expectedConfig.routeNamePrefix,
      })
    })

    it("getRoute('edit', { params: { id: 1 } }) merges args", () => {
      instance = new ModuleClass()
      expect(instance.getRoute('edit', { params: { id: 1 } })).toEqual({
        name: `${expectedConfig.routeNamePrefix}.edit`,
        params: { id: 1 },
      })
    })

    it('getRoutes() returns an array', () => {
      instance = new ModuleClass()
      expect(Array.isArray(instance.getRoutes())).toBe(true)
    })
  })
}

// ============================================================
// AssetModule Tests
// ============================================================
describeModuleClass('AssetModule', AssetModule, {
  name: 'asset',
  translationKey: 'asset-module',
  routePrefix: 'asset',
  routeNamePrefix: 'asset',
  directRoutesAvailable: true,
})

// ============================================================
// FormModule Tests
// ============================================================
describeModuleClass('FormModule', FormModule, {
  name: 'form',
  translationKey: 'form-module',
  routePrefix: 'form',
  routeNamePrefix: 'form',
})

// ============================================================
// PatchModule Tests
// ============================================================
describeModuleClass('PatchModule', PatchModule, {
  name: 'patch',
  translationKey: 'patch-module',
  routePrefix: 'patch',
  routeNamePrefix: 'patch',
  directRoutesAvailable: true,
})

// ============================================================
// CmdbModule Tests
// ============================================================
describeModuleClass('CmdbModule', CmdbModule, {
  name: 'cmdb',
  translationKey: 'asset-module',
  routePrefix: 'cmdb',
  routeNamePrefix: 'cmdb',
  directRoutesAvailable: true,
})

// ============================================================
// AdminModule Tests
// ============================================================
describeModuleClass('AdminModule', AdminModule, {
  name: 'admin',
  translationKey: 'admin-module',
  routePrefix: 'admin',
  routeNamePrefix: 'admin',
})
