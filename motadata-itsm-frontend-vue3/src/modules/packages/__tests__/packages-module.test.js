import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({
  default: (loader) => loader,
}))

import PackagesModule from '../packages'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../packages-routes'

describe('PackagesModule', () => {
  it('extends BaseModule', () => {
    expect(new PackagesModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new PackagesModule()
    expect(m.getName()).toBe('packages')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('packages-module')
    expect(m.getRoutePrefix()).toBe('packages')
    expect(m.getRouteNamePrefix()).toBe('admin.packages')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    const m = new PackagesModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes (used by admin parent)', () => {
    const m = new PackagesModule()
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
  })

  it('builds named routes via getRoute with admin prefix', () => {
    const m = new PackagesModule()
    expect(m.getRoute('list')).toEqual({ name: 'admin.packages.list' })
    expect(m.getRoute()).toEqual({ name: 'admin.packages' })
  })
})
