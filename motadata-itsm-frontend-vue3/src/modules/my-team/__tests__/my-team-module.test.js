import { describe, it, expect, vi } from 'vitest'

const mockRoutes = [{ path: '/my-team', name: 'my-team' }]

vi.mock('../my-team-routes', () => ({
  default: [{ path: '/my-team', name: 'my-team' }],
}))

vi.mock('../config', () => ({
  default: {
    name: 'my-team',
    translationKey: 'my-team-module',
    routePrefix: 'my-team',
    routeNamePrefix: 'my-team',
    directRoutesAvailable: true,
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

import MyTeamModule from '../my-team.js'

describe('MyTeamModule', () => {
  it('creates an instance with default config', () => {
    const mod = new MyTeamModule()
    expect(mod).toBeDefined()
  })

  it('passes config name "my-team" to BaseModule via super()', () => {
    const mod = new MyTeamModule()
    expect(mod.getName()).toBe('my-team')
  })

  it('sets routes from the imported Routes', () => {
    const mod = new MyTeamModule()
    expect(mod.routes).toEqual(mockRoutes)
  })

  it('overrides routes from config with imported Routes', () => {
    const mod = new MyTeamModule()
    // BaseModule would set routes from config.routes (which is undefined)
    // MyTeamModule constructor overrides this.routes with the imported Routes
    expect(mod.routes).toEqual(mockRoutes)
  })

  it('passes full config object to BaseModule', () => {
    const mod = new MyTeamModule()
    const config = mod.getConfig()
    expect(config.name).toBe('my-team')
    expect(config.translationKey).toBe('my-team-module')
    expect(config.routePrefix).toBe('my-team')
    expect(config.routeNamePrefix).toBe('my-team')
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('exposes translation key via getTranslationKey()', () => {
    const mod = new MyTeamModule()
    expect(mod.getTranslationKey()).toBe('my-team-module')
  })

  it('exposes route prefix via getRoutePrefix()', () => {
    const mod = new MyTeamModule()
    expect(mod.getRoutePrefix()).toBe('my-team')
  })

  it('exposes route name prefix via getRouteNamePrefix()', () => {
    const mod = new MyTeamModule()
    expect(mod.getRouteNamePrefix()).toBe('my-team')
  })

  it('exposes routes via getRoutes()', () => {
    const mod = new MyTeamModule()
    expect(mod.getRoutes()).toEqual(mockRoutes)
  })

  it('accepts a custom config parameter', () => {
    const customConfig = {
      name: 'custom-team',
      translationKey: 'custom',
      routePrefix: '/custom',
      routeNamePrefix: 'custom',
    }
    const mod = new MyTeamModule(customConfig)
    expect(mod.getName()).toBe('custom-team')
    expect(mod.getConfig()).toBe(customConfig)
    // Routes should still be overridden by imported Routes
    expect(mod.routes).toEqual(mockRoutes)
  })
})
