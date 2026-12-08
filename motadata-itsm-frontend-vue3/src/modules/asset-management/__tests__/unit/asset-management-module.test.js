import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))
vi.mock('@constants', () => ({ default: { CMDB: 'cmdb' } }))

import AssetManagementModule from '../../asset-management.js'
import BaseModule from '../../../baseModules'
import config from '../../config'

describe('AssetManagementModule', () => {
  it('extends BaseModule', () => {
    expect(new AssetManagementModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new AssetManagementModule()
    expect(m.getName()).toBe('asset-management')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('asset-management-module')
    expect(m.getRoutePrefix()).toBe('asset-management')
    expect(m.getRouteNamePrefix()).toBe('admin.asset-management')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    expect(new AssetManagementModule().getRoutes()).toEqual([])
  })

  it('does not register top-level routes — admin parent imports asset-management-routes.js directly', () => {
    expect(new AssetManagementModule().routes).toEqual([])
  })

  it('builds named routes via getRoute', () => {
    expect(new AssetManagementModule().getRoute('list')).toEqual({
      name: 'admin.asset-management.list',
    })
  })

  it('accepts a custom config in constructor', () => {
    const custom = { ...config, name: 'asset-management-custom' }
    const m = new AssetManagementModule(custom)
    expect(m.getName()).toBe('asset-management-custom')
    expect(m.getConfig()).toBe(custom)
  })
})
