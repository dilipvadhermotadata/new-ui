import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))

import OrganizationModule from '../organization'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../organization-routes'

describe('OrganizationModule', () => {
  it('extends BaseModule', () => {
    expect(new OrganizationModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new OrganizationModule()
    expect(m.getName()).toBe('organization')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('organization-module')
    expect(m.getRoutePrefix()).toBe('organization')
    expect(m.getRouteNamePrefix()).toBe('admin.organization')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    const m = new OrganizationModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes (used by admin parent)', () => {
    const m = new OrganizationModule()
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
  })

  it('builds named routes via getRoute with admin prefix', () => {
    const m = new OrganizationModule()
    expect(m.getRoute('department')).toEqual({ name: 'admin.organization.department' })
  })
})
