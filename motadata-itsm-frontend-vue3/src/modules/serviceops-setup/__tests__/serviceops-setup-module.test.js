/**
 * Test type: Unit (module class)
 * Covers: ServiceOpsSetupModule class, getter methods, route exposure
 */
import { describe, it, expect } from 'vitest'

import ServiceOpsSetupModule from '../serviceops-setup.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'
import routes from '../routes/routes.js'

describe('ServiceOpsSetupModule', () => {
  it('extends BaseModule', () => {
    expect(new ServiceOpsSetupModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new ServiceOpsSetupModule()
    expect(m.getName()).toBe('serviceops-setup')
    expect(m.getConfig()).toBe(config)
    // translationKey falls back to the module name (no translationKey in config)
    expect(m.getTranslationKey()).toBe('serviceops-setup')
    // routeNamePrefix is set in config
    expect(m.getRouteNamePrefix()).toBe('serviceops-setup')
  })

  it('accepts a custom config and uses its overrides', () => {
    const custom = { ...config, name: 'sos-custom' }
    const m = new ServiceOpsSetupModule(custom)
    expect(m.getConfig()).toBe(custom)
    expect(m.getName()).toBe('sos-custom')
  })

  it('exposes the routes array (directRoutesAvailable not false)', () => {
    const m = new ServiceOpsSetupModule()
    expect(m.getRoutes()).toBe(routes)
    expect(m.getRoutes()).toHaveLength(1)
  })

  it('stores routes on this.routes directly', () => {
    expect(new ServiceOpsSetupModule().routes).toBe(routes)
  })

  it('builds named routes via getRoute', () => {
    const m = new ServiceOpsSetupModule()
    expect(m.getRoute()).toEqual({ name: 'serviceops-setup' })
    expect(m.getRoute('wizard')).toEqual({ name: 'serviceops-setup.wizard' })
  })
})
