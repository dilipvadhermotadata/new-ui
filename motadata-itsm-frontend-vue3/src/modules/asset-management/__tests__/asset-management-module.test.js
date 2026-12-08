import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
    REQUEST: 'request',
  },
}))

// Mock all child route imports so they don't trigger dynamic imports
vi.mock('../asset-management-routes.js', () => ({
  default: [{ path: 'asset-management', children: [] }],
}))

import AssetManagementModule from '../asset-management.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'

describe('AssetManagementModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('can be instantiated', () => {
    expect(new AssetManagementModule()).toBeInstanceOf(AssetManagementModule)
  })

  it('extends BaseModule', () => {
    expect(new AssetManagementModule()).toBeInstanceOf(BaseModule)
  })

  it('getName() returns "asset-management"', () => {
    expect(new AssetManagementModule().getName()).toBe('asset-management')
  })

  it('getTranslationKey() returns "asset-management-module"', () => {
    expect(new AssetManagementModule().getTranslationKey()).toBe('asset-management-module')
  })

  it('getRoutePrefix() returns "asset-management"', () => {
    expect(new AssetManagementModule().getRoutePrefix()).toBe('asset-management')
  })

  it('getRouteNamePrefix() returns "admin.asset-management"', () => {
    expect(new AssetManagementModule().getRouteNamePrefix()).toBe('admin.asset-management')
  })

  it('getConfig() returns the config object', () => {
    const m = new AssetManagementModule()
    const c = m.getConfig()
    expect(c.name).toBe('asset-management')
    expect(c.directRoutesAvailable).toBe(false)
  })

  it('getRoutes() returns [] because directRoutesAvailable is false', () => {
    expect(new AssetManagementModule().getRoutes()).toEqual([])
  })

  it('this.routes is an array (BaseModule default, no explicit routes assigned)', () => {
    const m = new AssetManagementModule()
    // AssetManagementModule does not assign this.routes = Routes in constructor
    // (unlike AdminModule), so BaseModule defaults it to config.routes || []
    expect(Array.isArray(m.routes)).toBe(true)
  })

  it('accepts custom config', () => {
    const custom = {
      name: 'custom-asset',
      translationKey: 'custom-asset-module',
      routePrefix: 'custom-asset',
      routeNamePrefix: 'admin.custom-asset',
      directRoutesAvailable: true,
    }
    const m = new AssetManagementModule(custom)
    expect(m.getName()).toBe('custom-asset')
    expect(m.getTranslationKey()).toBe('custom-asset-module')
  })

  it('getRoute builds a named route with prefix', () => {
    const m = new AssetManagementModule()
    expect(m.getRoute('assetType')).toEqual({ name: 'admin.asset-management.assetType' })
  })

  it('getDependentTranslationKeys returns asset-module', () => {
    const m = new AssetManagementModule()
    expect(m.getDependentTranslationKeys()).toContain('asset-module')
  })
})
