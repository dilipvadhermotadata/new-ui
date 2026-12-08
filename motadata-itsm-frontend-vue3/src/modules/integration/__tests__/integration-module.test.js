import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))

import IntegrationModule from '../integration.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../integration-routes'

describe('IntegrationModule', () => {
  it('extends BaseModule', () => {
    expect(new IntegrationModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new IntegrationModule()
    expect(m.getName()).toBe('integration')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('integration-module')
    expect(m.getRoutePrefix()).toBe('integration')
    expect(m.getRouteNamePrefix()).toBe('admin.integration')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    expect(new IntegrationModule().getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes', () => {
    expect(new IntegrationModule().routes).toBe(routes)
  })

  it('builds named routes via getRoute', () => {
    expect(new IntegrationModule().getRoute('list')).toEqual({
      name: 'admin.integration.list',
    })
  })
})
