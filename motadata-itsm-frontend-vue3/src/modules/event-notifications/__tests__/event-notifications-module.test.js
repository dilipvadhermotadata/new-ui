import { describe, it, expect, vi } from 'vitest'

const mockRoutes = vi.hoisted(() => [{ path: '/event-notifications', children: [] }])

vi.mock('../event-notifications-routes', () => ({
  default: mockRoutes,
}))

vi.mock('../config', () => ({
  default: {
    name: 'event-notifications',
    translationKey: 'event-notifications-module',
    routePrefix: 'event-notifications',
    routeNamePrefix: 'admin.event-notifications',
    directRoutesAvailable: false,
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

import EventNotificationsModule from '../event-notifications.js'

describe('EventNotificationsModule', () => {
  it('instantiates without throwing', () => {
    expect(() => new EventNotificationsModule()).not.toThrow()
  })

  it('passes name "event-notifications" to BaseModule', () => {
    expect(new EventNotificationsModule().getName()).toBe('event-notifications')
  })

  it('passes the full config to BaseModule', () => {
    const mod = new EventNotificationsModule()
    const cfg = mod.getConfig()
    expect(cfg.name).toBe('event-notifications')
    expect(cfg.translationKey).toBe('event-notifications-module')
    expect(cfg.routePrefix).toBe('event-notifications')
    expect(cfg.routeNamePrefix).toBe('admin.event-notifications')
    expect(cfg.directRoutesAvailable).toBe(false)
  })

  it('sets translationKey from config', () => {
    expect(new EventNotificationsModule().getTranslationKey()).toBe('event-notifications-module')
  })

  it('overrides this.routes with imported routes', () => {
    expect(new EventNotificationsModule().routes).toBe(mockRoutes)
  })

  it('getRoutes returns empty array (directRoutesAvailable: false)', () => {
    expect(new EventNotificationsModule().getRoutes()).toEqual([])
  })

  it('getRoute builds named route with admin.event-notifications prefix', () => {
    expect(new EventNotificationsModule().getRoute('list')).toEqual({
      name: 'admin.event-notifications.list',
    })
  })

  it('getRoute without args returns bare routeNamePrefix', () => {
    expect(new EventNotificationsModule().getRoute()).toEqual({
      name: 'admin.event-notifications',
    })
  })

  it('getRoutePrefix returns "event-notifications"', () => {
    expect(new EventNotificationsModule().getRoutePrefix()).toBe('event-notifications')
  })

  it('getRouteNamePrefix returns "admin.event-notifications"', () => {
    expect(new EventNotificationsModule().getRouteNamePrefix()).toBe('admin.event-notifications')
  })
})
