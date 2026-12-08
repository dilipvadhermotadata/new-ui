import { describe, it, expect, vi } from 'vitest'

vi.mock('../views/main.vue', () => ({
  default: { name: 'AiManagementMain', template: '<div />' },
}))

import AiManagementModule from '../ai-management.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'
import routes from '../ai-management-routes.js'

describe('AiManagementModule', () => {
  it('extends BaseModule', () => {
    expect(new AiManagementModule()).toBeInstanceOf(BaseModule)
  })

  it('uses the default config and exposes module identity via getters', () => {
    const m = new AiManagementModule()
    expect(m.getName()).toBe('ai-management')
    expect(m.getConfig()).toBe(config)
    expect(m.getTranslationKey()).toBe('ai-management-module')
    expect(m.getRoutePrefix()).toBe('ai')
    expect(m.getRouteNamePrefix()).toBe('admin.ai-management')
  })

  it('returns empty array from getRoutes (directRoutesAvailable: false)', () => {
    const m = new AiManagementModule()
    expect(m.getRoutes()).toEqual([])
  })

  it('still holds raw routes on this.routes (used by admin parent)', () => {
    const m = new AiManagementModule()
    expect(m.routes).toBe(routes)
    expect(Array.isArray(m.routes)).toBe(true)
  })

  it('builds named routes via getRoute with admin prefix', () => {
    const m = new AiManagementModule()
    expect(m.getRoute()).toEqual({ name: 'admin.ai-management' })
  })
})
