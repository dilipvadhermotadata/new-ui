import { describe, it, expect } from 'vitest'
import StatusModule from '../status.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../status-routes'

describe('StatusModule class', () => {
  it('extends BaseModule', () => {
    const mod = new StatusModule()
    expect(mod).toBeInstanceOf(BaseModule)
  })

  it('passes config.name to BaseModule via super()', () => {
    const mod = new StatusModule()
    expect(mod.getName()).toBe('status')
    expect(mod.name).toBe('status')
  })

  it('exposes the same config object via getConfig()', () => {
    const mod = new StatusModule()
    expect(mod.getConfig()).toBe(config)
  })

  it('returns the translation key from config', () => {
    const mod = new StatusModule()
    expect(mod.getTranslationKey()).toBe('status-module')
  })

  it('returns the route prefix from config', () => {
    const mod = new StatusModule()
    expect(mod.getRoutePrefix()).toBe('status')
  })

  it('returns the route name prefix from config', () => {
    const mod = new StatusModule()
    expect(mod.getRouteNamePrefix()).toBe('admin.status')
  })

  it('keeps the imported routes on this.routes after constructor', () => {
    const mod = new StatusModule()
    expect(mod.routes).toBe(routes)
    expect(Array.isArray(mod.routes)).toBe(true)
    expect(mod.routes.length).toBeGreaterThan(0)
  })

  it('returns [] from getRoutes() because directRoutesAvailable is false', () => {
    const mod = new StatusModule()
    expect(mod.getRoutes()).toEqual([])
  })

  it('builds named routes via getRoute()', () => {
    const mod = new StatusModule()
    expect(mod.getRoute('list')).toEqual({ name: 'admin.status.list' })
    expect(mod.getRoute('')).toEqual({ name: 'admin.status' })
  })

  it('merges extra route args into getRoute() output', () => {
    const mod = new StatusModule()
    expect(mod.getRoute('list', { query: { type: 'request' } })).toEqual({
      name: 'admin.status.list',
      query: { type: 'request' },
    })
  })
})
