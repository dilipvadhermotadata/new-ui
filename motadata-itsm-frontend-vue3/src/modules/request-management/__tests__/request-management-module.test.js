/**
 * Test type: Unit
 * Covers: request-management.js — BaseModule wiring + identity getters
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))

import RequestManagementModule from '../request-management.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../request-management-routes'

describe('RequestManagementModule', () => {
  it('extends BaseModule', () => {
    expect(new RequestManagementModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new RequestManagementModule()
    expect(m.getName()).toBe('request-management')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('request-management-module')
    expect(m.getRoutePrefix()).toBe('request-management')
    expect(m.getRouteNamePrefix()).toBe('admin.request-management')
  })

  it('returns an empty array from getRoutes (directRoutesAvailable: false)', () => {
    expect(new RequestManagementModule().getRoutes()).toEqual([])
  })

  it('still holds the raw routes on this.routes (used by the admin parent)', () => {
    expect(new RequestManagementModule().routes).toBe(routes)
  })

  it('builds named routes via getRoute', () => {
    expect(new RequestManagementModule().getRoute('source')).toEqual({
      name: 'admin.request-management.source',
    })
  })
})
