import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))

import ITInfraStructureModule from '../it-infrastructure.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'
import routes from '../it-infrastructure-routes.js'

describe('ITInfraStructureModule', () => {
  it('extends BaseModule', () => {
    expect(new ITInfraStructureModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new ITInfraStructureModule()
    expect(m.getName()).toBe('it-infrastructure')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('it-infrastructure-module')
    expect(m.getRoutePrefix()).toBe('support-channels')
    expect(m.getRouteNamePrefix()).toBe('admin.it-infrastructure')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    const m = new ITInfraStructureModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes (used by admin parent)', () => {
    const m = new ITInfraStructureModule()
    expect(m.routes).toBe(routes)
  })

  it('builds named routes via getRoute with admin prefix', () => {
    const m = new ITInfraStructureModule()
    expect(m.getRoute('chat')).toEqual({ name: 'admin.it-infrastructure.chat' })
  })
})
