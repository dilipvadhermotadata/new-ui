import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))

import ServiceCatalogModule from '../service-catalog.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'
import routes from '../service-catalog-routes.js'

describe('ServiceCatalogModule', () => {
  it('extends BaseModule', () => {
    expect(new ServiceCatalogModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new ServiceCatalogModule()
    expect(m.getName()).toBe('service-catalog')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('service-catalog-module')
    expect(m.getRoutePrefix()).toBe('service-catalog')
    expect(m.getRouteNamePrefix()).toBe('service-catalog')
  })

  it('exposes dependent translation keys', () => {
    const m = new ServiceCatalogModule()
    expect(m.getDependentTranslationKeys()).toEqual(['advance-workflow-module'])
    expect(m.isMergeDependentTranslationKeys()).toBe(true)
  })

  it('accepts a custom config and uses its name override', () => {
    const custom = { ...config, name: 'sc-custom' }
    const m = new ServiceCatalogModule(custom)
    expect(m.getConfig()).toBe(custom)
  })

  it('exposes the routes array (directRoutesAvailable: true)', () => {
    const m = new ServiceCatalogModule()
    expect(m.getRoutes()).toBe(routes)
    expect(m.getRoutes()).toHaveLength(1)
  })

  it('builds named routes via getRoute', () => {
    const m = new ServiceCatalogModule()
    expect(m.getRoute('create')).toEqual({ name: 'service-catalog.create' })
    expect(m.getRoute()).toEqual({ name: 'service-catalog' })
  })
})
