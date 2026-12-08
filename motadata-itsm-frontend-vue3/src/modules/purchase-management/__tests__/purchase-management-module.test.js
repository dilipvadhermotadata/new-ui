import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))
vi.mock('../views/main.vue', () => ({
  default: { name: 'PurchaseManagementMain', template: '<div />' },
}))

import PurchaseManagementModule from '../purchase-management.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../purchase-management-routes'

describe('PurchaseManagementModule', () => {
  it('extends BaseModule', () => {
    expect(new PurchaseManagementModule()).toBeInstanceOf(BaseModule)
  })

  it('exposes module name via getName()', () => {
    expect(new PurchaseManagementModule().getName()).toBe('purchase-management')
  })

  it('exposes config via getConfig()', () => {
    expect(new PurchaseManagementModule().getConfig()).toBe(config)
  })

  it('exposes translationKey via getTranslationKey()', () => {
    expect(new PurchaseManagementModule().getTranslationKey()).toBe('purchase-management-module')
  })

  it('exposes routePrefix via getRoutePrefix()', () => {
    expect(new PurchaseManagementModule().getRoutePrefix()).toBe('purchase-management')
  })

  it('exposes routeNamePrefix via getRouteNamePrefix()', () => {
    expect(new PurchaseManagementModule().getRouteNamePrefix()).toBe('admin.purchase-management')
  })

  it('directRoutesAvailable is false — getRoutes returns empty array', () => {
    expect(new PurchaseManagementModule().getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes (used by admin parent)', () => {
    expect(new PurchaseManagementModule().routes).toBe(routes)
  })

  it('config.name matches module name', () => {
    expect(config.name).toBe('purchase-management')
  })

  it('config.directRoutesAvailable is false', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('instance has expected config properties', () => {
    const m = new PurchaseManagementModule()
    expect(m.config.translationKey).toBe('purchase-management-module')
    expect(m.config.routePrefix).toBe('purchase-management')
    expect(m.config.routeNamePrefix).toBe('admin.purchase-management')
  })
})
