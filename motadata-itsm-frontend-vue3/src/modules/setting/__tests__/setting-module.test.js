import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({
  default: (loader) => loader,
}))

import AdminModule from '../setting.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../setting-routes.js'

describe('AdminModule (setting.js)', () => {
  it('extends BaseModule', () => {
    expect(new AdminModule()).toBeInstanceOf(BaseModule)
  })

  it('exposes correct module identity via getters', () => {
    const m = new AdminModule()
    expect(m.getName()).toBe('setting')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('admin-module')
    expect(m.getRoutePrefix()).toBe('setting')
    expect(m.getRouteNamePrefix()).toBe('setting')
  })

  it('returns routes from getRoutes (no directRoutesAvailable override)', () => {
    const m = new AdminModule()
    // directRoutesAvailable is undefined (not false), so getRoutes returns routes
    expect(m.getRoutes()).toBe(routes)
  })

  it('still holds raw routes on this.routes', () => {
    const m = new AdminModule()
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
    expect(m.routes.length).toBeGreaterThan(0)
  })

  it('builds named routes via getRoute', () => {
    const m = new AdminModule()
    expect(m.getRoute('list')).toEqual({ name: 'setting.list' })
    expect(m.getRoute()).toEqual({ name: 'setting' })
  })

  it('accepts custom config in constructor', () => {
    const customConfig = {
      name: 'custom-setting',
      translationKey: 'custom-translation',
      routePrefix: 'custom',
      routeNamePrefix: 'custom',
    }
    const m = new AdminModule(customConfig)
    expect(m.getName()).toBe('custom-setting')
    expect(m.getTranslationKey()).toBe('custom-translation')
  })
})
