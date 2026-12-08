import { describe, it, expect, vi } from 'vitest'

const mockRoutes = vi.hoisted(() => [
  { path: '/', name: 'tenant-registration', children: [] },
])

vi.mock('../tenant-registration-routes.js', () => ({
  default: mockRoutes,
}))

vi.mock('../config', () => ({
  default: {
    name: 'tenant-registration',
    translationKey: 'tenant-registration-module',
    routePrefix: '',
    routeNamePrefix: 'tenant-registration',
    directRoutesAvailable: true,
  },
}))

vi.mock('../../baseModules', () => ({
  default: class BaseModule {
    constructor(name, config = {}) {
      this.name = name
      this.config = config
      this.routes = config.routes || []
      this.translationKey = config.translationKey || name
    }
    getName() {
      return this.name
    }
    getConfig() {
      return this.config
    }
    getTranslationKey() {
      return this.translationKey
    }
    getRoutes() {
      return this.routes
    }
  },
}))

import TenantRegistrationModule from '../tenant-registration'

describe('TenantRegistrationModule', () => {
  it('instantiates without throwing when no config is supplied', () => {
    expect(() => new TenantRegistrationModule()).not.toThrow()
  })

  it('passes name "tenant-registration" to BaseModule', () => {
    const mod = new TenantRegistrationModule()
    expect(mod.getName()).toBe('tenant-registration')
  })

  it('uses translationKey from default config', () => {
    const mod = new TenantRegistrationModule()
    expect(mod.getTranslationKey()).toBe('tenant-registration-module')
  })

  it('passes the full default config to BaseModule', () => {
    const mod = new TenantRegistrationModule()
    const cfg = mod.getConfig()
    expect(cfg.name).toBe('tenant-registration')
    expect(cfg.translationKey).toBe('tenant-registration-module')
    expect(cfg.routePrefix).toBe('')
    expect(cfg.routeNamePrefix).toBe('tenant-registration')
    expect(cfg.directRoutesAvailable).toBe(true)
  })

  it('getRoutes() returns the imported routes array', () => {
    const mod = new TenantRegistrationModule()
    expect(mod.getRoutes()).toBe(mockRoutes)
  })

  it('accepts a custom config that overrides defaults', () => {
    const custom = {
      name: 'custom-tenant',
      translationKey: 'custom-translation',
      routePrefix: '/custom',
      routeNamePrefix: 'custom',
    }
    const mod = new TenantRegistrationModule(custom)
    expect(mod.getName()).toBe('custom-tenant')
    expect(mod.getConfig()).toBe(custom)
    expect(mod.getTranslationKey()).toBe('custom-translation')
  })

  it('falls back to config.name as translationKey when translationKey is absent', () => {
    const mod = new TenantRegistrationModule({ name: 'no-translation-key' })
    expect(mod.getTranslationKey()).toBe('no-translation-key')
  })
})
