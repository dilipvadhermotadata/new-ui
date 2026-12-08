import { describe, it, expect, vi } from 'vitest'

vi.mock('../support-portal-routes', () => ({
  default: [{ path: '/support-portal', name: 'test-route' }],
}))

vi.mock('../../baseModules', () => {
  return {
    default: class BaseModule {
      constructor(name, config) {
        this.name = name
        this.config = config
      }
    },
  }
})

import SupportPortalModule from '../support-portal'

describe('SupportPortalModule', () => {
  it('creates instance with default config', () => {
    const module = new SupportPortalModule()
    expect(module.name).toBe('support-portal')
  })

  it('sets translationKey from config', () => {
    const module = new SupportPortalModule()
    expect(module.translationKey).toBe('support-portal-module')
  })

  it('assigns routes from support-portal-routes', () => {
    const module = new SupportPortalModule()
    expect(module.routes).toBeDefined()
    expect(Array.isArray(module.routes)).toBe(true)
  })

  it('accepts custom config', () => {
    const customConfig = {
      name: 'custom-portal',
      translationKey: 'custom-key',
    }
    const module = new SupportPortalModule(customConfig)
    expect(module.name).toBe('custom-portal')
    expect(module.translationKey).toBe('custom-key')
  })

  it('falls back to name if translationKey not in config', () => {
    const customConfig = { name: 'test-name' }
    const module = new SupportPortalModule(customConfig)
    expect(module.translationKey).toBe('test-name')
  })
})
