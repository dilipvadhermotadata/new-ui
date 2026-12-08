import { describe, it, expect, vi } from 'vitest'

const mockRoutes = vi.hoisted(() => [{ path: '/user-sessions', children: [] }])

vi.mock('../user-sessions-routes', () => ({
  default: mockRoutes,
}))

vi.mock('../config', () => ({
  default: {
    name: 'user-sessions',
    translationKey: 'user-sessions-module',
    routePrefix: 'user-sessions',
    routeNamePrefix: 'user-sessions',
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
    getRoutePrefix() {
      return this.config.routePrefix
    }
    getRouteNamePrefix() {
      return this.config.routeNamePrefix
    }
    getRoutes() {
      if (this.config.directRoutesAvailable === false) return []
      return this.routes
    }
    getRoute(routeName, routeArgs = {}) {
      return {
        name: `${this.getRouteNamePrefix()}${routeName ? `.${routeName}` : ''}`,
        ...routeArgs,
      }
    }
  },
}))

import UserSessionsModule from '../user-sessions.js'

describe('UserSessionsModule', () => {
  it('instantiates without throwing', () => {
    expect(() => new UserSessionsModule()).not.toThrow()
  })

  it('passes name "user-sessions" to BaseModule', () => {
    expect(new UserSessionsModule().getName()).toBe('user-sessions')
  })

  it('passes the full config to BaseModule', () => {
    const mod = new UserSessionsModule()
    const cfg = mod.getConfig()
    expect(cfg.name).toBe('user-sessions')
    expect(cfg.translationKey).toBe('user-sessions-module')
    expect(cfg.routePrefix).toBe('user-sessions')
    expect(cfg.routeNamePrefix).toBe('user-sessions')
    expect(cfg.directRoutesAvailable).toBe(true)
  })

  it('sets translationKey from config', () => {
    expect(new UserSessionsModule().getTranslationKey()).toBe('user-sessions-module')
  })

  it('overrides this.routes with imported routes (class field)', () => {
    expect(new UserSessionsModule().routes).toBe(mockRoutes)
  })

  it('getRoutes returns routes (directRoutesAvailable: true)', () => {
    expect(new UserSessionsModule().getRoutes()).toBe(mockRoutes)
  })

  it('getRoute builds named route with routeNamePrefix', () => {
    expect(new UserSessionsModule().getRoute('list')).toEqual({ name: 'user-sessions.list' })
  })

  it('getRoute without args returns bare routeNamePrefix', () => {
    expect(new UserSessionsModule().getRoute()).toEqual({ name: 'user-sessions' })
  })

  it('getRoutePrefix returns "user-sessions"', () => {
    expect(new UserSessionsModule().getRoutePrefix()).toBe('user-sessions')
  })

  it('getRouteNamePrefix returns "user-sessions"', () => {
    expect(new UserSessionsModule().getRouteNamePrefix()).toBe('user-sessions')
  })

  it('falls back to config.name when translationKey is absent', () => {
    const mod = new UserSessionsModule({
      name: 'user-sessions',
      routePrefix: 'user-sessions',
      routeNamePrefix: 'user-sessions',
      directRoutesAvailable: true,
    })
    expect(mod.getTranslationKey()).toBe('user-sessions')
  })
})
