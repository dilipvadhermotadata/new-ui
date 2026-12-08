import { describe, it, expect, vi } from 'vitest'

vi.mock('../auto-task-create-routes', () => ({
  default: [
    {
      path: 'auto-task-create',
      component: {},
      meta: { moduleName: 'auto-task-create' },
      children: [],
    },
  ],
}))

import AutoTaskCreateModule from '../auto-task-create'
import config from '../config'

describe('AutoTaskCreateModule', () => {
  it('instantiates with no arguments', () => {
    const mod = new AutoTaskCreateModule()
    expect(mod).toBeInstanceOf(AutoTaskCreateModule)
  })

  it('uses config.name as the module name', () => {
    const mod = new AutoTaskCreateModule()
    expect(mod.getName()).toBe('auto-task-create')
  })

  it('attaches the imported routes array', () => {
    const mod = new AutoTaskCreateModule()
    expect(Array.isArray(mod.routes)).toBe(true)
    expect(mod.routes).toHaveLength(1)
  })

  it('returns empty routes from getRoutes() because directRoutesAvailable is false', () => {
    const mod = new AutoTaskCreateModule()
    // Admin-child modules expose routes via /admin tree, not at root
    expect(mod.getRoutes()).toEqual([])
  })

  it('exposes the config route prefix', () => {
    const mod = new AutoTaskCreateModule()
    expect(mod.getRoutePrefix()).toBe(config.routePrefix)
    expect(mod.getRoutePrefix()).toBe('auto-task-create')
  })

  it('exposes the config route name prefix', () => {
    const mod = new AutoTaskCreateModule()
    expect(mod.getRouteNamePrefix()).toBe(config.routeNamePrefix)
    expect(mod.getRouteNamePrefix()).toBe('admin.auto-task-create')
  })

  it('exposes the translation key', () => {
    const mod = new AutoTaskCreateModule()
    expect(mod.getTranslationKey()).toBe(config.translationKey)
  })

  it('returns the full config object', () => {
    const mod = new AutoTaskCreateModule()
    expect(mod.getConfig()).toBe(config)
  })

  it('builds route names with the prefix', () => {
    const mod = new AutoTaskCreateModule()
    expect(mod.getRoute('create').name).toBe('admin.auto-task-create.create')
    expect(mod.getRoute('').name).toBe('admin.auto-task-create')
  })

  it('passes additional args through getRoute', () => {
    const mod = new AutoTaskCreateModule()
    expect(mod.getRoute('edit', { params: { id: 42 } })).toEqual({
      name: 'admin.auto-task-create.edit',
      params: { id: 42 },
    })
  })
})
