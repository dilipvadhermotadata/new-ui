import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import ChatManagerModule from '../chat-manager'
import BaseModule from '../../baseModules'
import configs from '../config'

describe('ChatManagerModule', () => {
  it('is a class that can be instantiated', () => {
    const mod = new ChatManagerModule()
    expect(mod).toBeInstanceOf(ChatManagerModule)
  })

  it('extends BaseModule', () => {
    const mod = new ChatManagerModule()
    expect(mod).toBeInstanceOf(BaseModule)
  })

  it('uses default config when no config is provided', () => {
    const mod = new ChatManagerModule()
    expect(mod.name).toBe(configs.name)
    expect(mod.config).toEqual(configs)
  })

  it('accepts a custom config', () => {
    const custom = {
      name: 'custom-chat',
      translationKey: 'custom-key',
      routePrefix: 'custom-prefix',
      routeNamePrefix: 'custom-route',
      directRoutesAvailable: false,
    }
    const mod = new ChatManagerModule(custom)
    expect(mod.name).toBe('custom-chat')
    expect(mod.config).toEqual(custom)
  })

  it('has routes property set to the chat-manager routes', () => {
    const mod = new ChatManagerModule()
    expect(mod.routes).toBeDefined()
    expect(Array.isArray(mod.routes)).toBe(true)
    expect(mod.routes.length).toBeGreaterThan(0)
  })

  describe('inherited BaseModule methods', () => {
    let mod

    beforeEach(() => {
      mod = new ChatManagerModule()
    })

    it('getName returns the module name', () => {
      expect(mod.getName()).toBe('chat-manager')
    })

    it('getTranslationKey returns the translation key', () => {
      expect(mod.getTranslationKey()).toBe('chat-manager-module')
    })

    it('getConfig returns the full config object', () => {
      expect(mod.getConfig()).toEqual(configs)
    })

    it('getRoutePrefix returns the route prefix', () => {
      expect(mod.getRoutePrefix()).toBe('chat-manager')
    })

    it('getRouteNamePrefix returns the route name prefix', () => {
      expect(mod.getRouteNamePrefix()).toBe('chat-manager')
    })

    it('getRoutes returns the routes array', () => {
      const routes = mod.getRoutes()
      expect(Array.isArray(routes)).toBe(true)
      expect(routes.length).toBeGreaterThan(0)
    })

    it('getRoute builds a route object with the name prefix', () => {
      const route = mod.getRoute('list')
      expect(route).toEqual({ name: 'chat-manager.list' })
    })

    it('getRoute with empty string returns just the prefix', () => {
      const route = mod.getRoute('')
      expect(route).toEqual({ name: 'chat-manager' })
    })

    it('getRoute passes through additional route args', () => {
      const route = mod.getRoute('detail', { params: { id: 1 } })
      expect(route).toEqual({
        name: 'chat-manager.detail',
        params: { id: 1 },
      })
    })
  })
})
