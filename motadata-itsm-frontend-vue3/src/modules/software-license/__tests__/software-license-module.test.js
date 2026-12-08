/**
 * Test type: Unit (module wrapper)
 * Covers: software-license.js module entry — exports/registration sanity
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@router/lazy-loader', () => ({
  default: (loader) => loader,
}))

vi.mock('../views/main.vue', () => ({
  default: { name: 'SoftwareLicenseMain', template: '<div />' },
}))

import SoftwareLicenseModule from '../software-license.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../software-license-routes.js'

describe('SoftwareLicenseModule', () => {
  it('extends BaseModule', () => {
    expect(new SoftwareLicenseModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new SoftwareLicenseModule()
    expect(m.getName()).toBe('software-license')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('software-license-module')
    expect(m.getRoutePrefix()).toBe('software-license')
    expect(m.getRouteNamePrefix()).toBe('software-license')
  })

  it('exposes the routes array (directRoutesAvailable: true)', () => {
    const m = new SoftwareLicenseModule()
    expect(m.getRoutes()).toBe(routes)
    expect(Array.isArray(m.getRoutes())).toBe(true)
    expect(m.getRoutes().length).toBeGreaterThan(0)
  })

  it('builds named routes via getRoute', () => {
    const m = new SoftwareLicenseModule()
    expect(m.getRoute('view')).toEqual({ name: 'software-license.view' })
    expect(m.getRoute()).toEqual({ name: 'software-license' })
    expect(m.getRoute('view', { params: { id: 5 } })).toEqual({
      name: 'software-license.view',
      params: { id: 5 },
    })
  })

  it('accepts a custom config in constructor', () => {
    const customConfig = {
      name: 'custom-license',
      translationKey: 'custom-key',
      routePrefix: 'custom',
      routeNamePrefix: 'custom',
      directRoutesAvailable: true,
    }
    const m = new SoftwareLicenseModule(customConfig)
    expect(m.getName()).toBe('custom-license')
    expect(m.getConfig()).toBe(customConfig)
  })
})
