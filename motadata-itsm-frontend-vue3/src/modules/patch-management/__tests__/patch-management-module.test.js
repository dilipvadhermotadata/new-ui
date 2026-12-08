import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))

import PatchManagementModule from '../patch-management.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'
import routes from '../patch-management-routes.js'

describe('PatchManagementModule', () => {
  it('extends BaseModule', () => {
    expect(new PatchManagementModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new PatchManagementModule()
    expect(m.getName()).toBe('patch-management')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('patch-management-module')
    expect(m.getRoutePrefix()).toBe('patch-management')
    expect(m.getRouteNamePrefix()).toBe('admin.patch-management')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    const m = new PatchManagementModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes', () => {
    const m = new PatchManagementModule()
    expect(m.routes).toBe(routes)
  })

  it('builds named routes via getRoute with admin prefix', () => {
    const m = new PatchManagementModule()
    expect(m.getRoute('patch-settings')).toEqual({ name: 'admin.patch-management.patch-settings' })
  })
})
