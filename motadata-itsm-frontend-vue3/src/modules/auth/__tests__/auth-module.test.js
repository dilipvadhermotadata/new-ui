import { describe, it, expect, vi } from 'vitest'

const mockRoutes = [{ path: '/login', name: 'auth.login' }]

vi.mock('../routes/routes', () => ({
  default: [{ path: '/login', name: 'auth.login' }],
}))

vi.mock('../config', () => ({
  default: {
    name: 'auth',
    translationKey: 'auth-module',
    routePrefix: '',
    routeNamePrefix: 'auth',
  },
}))

vi.mock('../../baseModules', () => {
  return {
    default: class BaseModule {
      constructor(name, config) {
        this.name = name
        this.config = config
        this.routes = config.routes || []
        this.translationKey = config.translationKey || name
      }
      getTranslationKey() {
        return this.translationKey
      }
      getName() {
        return this.name
      }
      getConfig() {
        return this.config
      }
      getRoutePrefix() {
        return this.config.routePrefix
      }
      getRouteNamePrefix() {
        return this.config.routeNamePrefix
      }
      getRoutes() {
        return this.routes
      }
    },
  }
})

import AuthModule from '../auth'

describe('AuthModule', () => {
  it('creates an instance with default config', () => {
    const mod = new AuthModule()
    expect(mod).toBeDefined()
  })

  it('passes config name to BaseModule via super()', () => {
    const mod = new AuthModule()
    expect(mod.getName()).toBe('auth')
  })

  it('sets routes from the imported Routes', () => {
    const mod = new AuthModule()
    expect(mod.routes).toEqual(mockRoutes)
  })

  it('overrides routes from config with imported Routes', () => {
    const mod = new AuthModule()
    // BaseModule would set routes from config.routes (which is undefined)
    // AuthModule constructor overrides this.routes with the imported Routes
    expect(mod.routes).toEqual(mockRoutes)
  })

  it('passes full config object to BaseModule', () => {
    const mod = new AuthModule()
    const config = mod.getConfig()
    expect(config.name).toBe('auth')
    expect(config.translationKey).toBe('auth-module')
    expect(config.routePrefix).toBe('')
    expect(config.routeNamePrefix).toBe('auth')
  })

  it('accepts a custom config parameter', () => {
    const customConfig = {
      name: 'custom-auth',
      translationKey: 'custom',
      routePrefix: '/custom',
      routeNamePrefix: 'custom',
    }
    const mod = new AuthModule(customConfig)
    expect(mod.getName()).toBe('custom-auth')
    expect(mod.getConfig()).toBe(customConfig)
    // Routes should still be overridden by imported Routes
    expect(mod.routes).toEqual(mockRoutes)
  })
})
