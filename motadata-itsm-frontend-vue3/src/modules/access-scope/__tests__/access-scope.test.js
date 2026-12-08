import { describe, it, expect, vi } from 'vitest'

vi.mock('../access-scope-routes', () => ({
  default: [
    {
      path: 'access-scope',
      component: {},
      meta: { moduleName: 'access-scope' },
      children: [],
    },
  ],
}))

import AccessScopeModule from '../access-scope.js'
import config from '../config'

describe('AccessScopeModule', () => {
  it('instantiates with no arguments', () => {
    const mod = new AccessScopeModule()
    expect(mod).toBeInstanceOf(AccessScopeModule)
  })

  it('uses config.name as the module name', () => {
    const mod = new AccessScopeModule()
    expect(mod.getName()).toBe('access-scope')
  })

  it('attaches the imported routes array', () => {
    const mod = new AccessScopeModule()
    expect(Array.isArray(mod.routes)).toBe(true)
    expect(mod.routes).toHaveLength(1)
    expect(mod.routes[0].path).toBe('access-scope')
  })

  it('returns empty routes from getRoutes() because directRoutesAvailable is false', () => {
    const mod = new AccessScopeModule()
    expect(mod.getRoutes()).toEqual([])
  })

  it('exposes the config route prefix', () => {
    const mod = new AccessScopeModule()
    expect(mod.getRoutePrefix()).toBe('access-scope')
  })

  it('exposes the admin-scoped route name prefix', () => {
    const mod = new AccessScopeModule()
    expect(mod.getRouteNamePrefix()).toBe('admin.access-scope')
  })

  it('exposes the translation key', () => {
    const mod = new AccessScopeModule()
    expect(mod.getTranslationKey()).toBe(config.translationKey)
  })

  it('returns the full config object', () => {
    const mod = new AccessScopeModule()
    expect(mod.getConfig()).toBe(config)
  })

  it('builds prefixed route names with getRoute', () => {
    const mod = new AccessScopeModule()
    expect(mod.getRoute('').name).toBe('admin.access-scope')
    expect(mod.getRoute('create').name).toBe('admin.access-scope.create')
    expect(mod.getRoute('edit').name).toBe('admin.access-scope.edit')
  })

  it('passes additional args through getRoute', () => {
    const mod = new AccessScopeModule()
    expect(mod.getRoute('edit', { params: { id: 7 } })).toEqual({
      name: 'admin.access-scope.edit',
      params: { id: 7 },
    })
  })
})
