import { describe, it, expect, vi } from 'vitest'

vi.mock('../change-management-routes', () => ({
  default: [
    {
      path: 'change-management',
      component: {},
      meta: { moduleName: 'change-management' },
      children: [],
    },
  ],
}))

import ChangeManagementModule from '../change-management'
import config from '../config'

describe('ChangeManagementModule', () => {
  it('instantiates with no arguments', () => {
    const mod = new ChangeManagementModule()
    expect(mod).toBeInstanceOf(ChangeManagementModule)
  })

  it('uses config.name as the module name', () => {
    const mod = new ChangeManagementModule()
    expect(mod.getName()).toBe('change-management')
  })

  it('attaches the imported routes array', () => {
    const mod = new ChangeManagementModule()
    expect(Array.isArray(mod.routes)).toBe(true)
    expect(mod.routes).toHaveLength(1)
    expect(mod.routes[0].path).toBe('change-management')
  })

  it('returns empty routes from getRoutes() because directRoutesAvailable is false', () => {
    const mod = new ChangeManagementModule()
    expect(mod.getRoutes()).toEqual([])
  })

  it('exposes the config route prefix', () => {
    const mod = new ChangeManagementModule()
    expect(mod.getRoutePrefix()).toBe(config.routePrefix)
    expect(mod.getRoutePrefix()).toBe('change-management')
  })

  it('exposes the config route name prefix', () => {
    const mod = new ChangeManagementModule()
    expect(mod.getRouteNamePrefix()).toBe(config.routeNamePrefix)
    expect(mod.getRouteNamePrefix()).toBe('admin.change-management')
  })

  it('exposes the translation key', () => {
    const mod = new ChangeManagementModule()
    expect(mod.getTranslationKey()).toBe(config.translationKey)
  })

  it('returns the full config object', () => {
    const mod = new ChangeManagementModule()
    expect(mod.getConfig()).toBe(config)
  })

  it('builds prefixed route names with getRoute', () => {
    const mod = new ChangeManagementModule()
    expect(mod.getRoute('risk-type').name).toBe('admin.change-management.risk-type')
    expect(mod.getRoute('change-type').name).toBe('admin.change-management.change-type')
    expect(mod.getRoute('').name).toBe('admin.change-management')
  })

  it('passes additional args through getRoute', () => {
    const mod = new ChangeManagementModule()
    expect(mod.getRoute('reason-type', { params: { id: 5 } })).toEqual({
      name: 'admin.change-management.reason-type',
      params: { id: 5 },
    })
  })
})
