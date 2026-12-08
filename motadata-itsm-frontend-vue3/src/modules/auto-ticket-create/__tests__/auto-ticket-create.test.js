import { describe, it, expect, vi } from 'vitest'

vi.mock('../auto-ticket-create-routes', () => ({
  default: [
    {
      path: 'auto-ticket-create',
      component: {},
      meta: { moduleName: 'auto-ticket-create' },
      children: [],
    },
  ],
}))

import AutoTicketCreateModule from '../auto-ticket-create'
import config from '../config'

describe('AutoTicketCreateModule', () => {
  it('instantiates with no arguments', () => {
    const mod = new AutoTicketCreateModule()
    expect(mod).toBeInstanceOf(AutoTicketCreateModule)
  })

  it('uses config.name as the module name', () => {
    const mod = new AutoTicketCreateModule()
    expect(mod.getName()).toBe('auto-ticket-create')
  })

  it('attaches the imported routes array', () => {
    const mod = new AutoTicketCreateModule()
    expect(Array.isArray(mod.routes)).toBe(true)
    expect(mod.routes).toHaveLength(1)
  })

  it('returns empty routes from getRoutes() because directRoutesAvailable is false', () => {
    const mod = new AutoTicketCreateModule()
    // Admin-child modules expose routes via /admin tree, not at root
    expect(mod.getRoutes()).toEqual([])
  })

  it('exposes the config route prefix', () => {
    const mod = new AutoTicketCreateModule()
    expect(mod.getRoutePrefix()).toBe(config.routePrefix)
    expect(mod.getRoutePrefix()).toBe('auto-ticket-create')
  })

  it('exposes the config route name prefix', () => {
    const mod = new AutoTicketCreateModule()
    expect(mod.getRouteNamePrefix()).toBe(config.routeNamePrefix)
    expect(mod.getRouteNamePrefix()).toBe('admin.auto-ticket-create')
  })

  it('exposes the translation key', () => {
    const mod = new AutoTicketCreateModule()
    expect(mod.getTranslationKey()).toBe(config.translationKey)
  })

  it('returns the full config object', () => {
    const mod = new AutoTicketCreateModule()
    expect(mod.getConfig()).toBe(config)
  })

  it('builds route names with the prefix', () => {
    const mod = new AutoTicketCreateModule()
    expect(mod.getRoute('create').name).toBe('admin.auto-ticket-create.create')
    expect(mod.getRoute('').name).toBe('admin.auto-ticket-create')
  })

  it('passes additional args through getRoute', () => {
    const mod = new AutoTicketCreateModule()
    expect(mod.getRoute('edit', { params: { id: 42 } })).toEqual({
      name: 'admin.auto-ticket-create.edit',
      params: { id: 42 },
    })
  })
})
