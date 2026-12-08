import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))

import ReportsModule from '../reports'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../reports-routes'

describe('ReportsModule', () => {
  it('extends BaseModule', () => {
    expect(new ReportsModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new ReportsModule()
    expect(m.getName()).toBe('reports')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('reports-module')
    expect(m.getRoutePrefix()).toBe('reports')
    expect(m.getRouteNamePrefix()).toBe('reports')
  })

  it('accepts a custom config and uses its name', () => {
    const custom = { ...config, name: 'reports-custom' }
    const m = new ReportsModule(custom)
    expect(m.getName()).toBe('reports-custom')
    expect(m.getConfig()).toBe(custom)
  })

  it('exposes the routes array (directRoutesAvailable: true)', () => {
    const m = new ReportsModule()
    expect(m.getRoutes()).toBe(routes)
    expect(m.getRoutes()).toHaveLength(1)
  })

  it('builds named routes via getRoute', () => {
    const m = new ReportsModule()
    expect(m.getRoute('create')).toEqual({ name: 'reports.create' })
    expect(m.getRoute()).toEqual({ name: 'reports' })
  })
})
