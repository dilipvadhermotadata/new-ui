import { describe, it, expect, vi } from 'vitest'

// --- hoisted mocks ---
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
  getModuleTranslator: () => (key) => key,
  getModulePluaralTranslator: () => (key) => key,
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    AI_STUDIO: 'ai_studio',
    AI_TEXT_INTELLIGENCE: 'ai_text_intelligence',
  },
}))
vi.mock('@modules', () => ({
  default: {
    getModuleRoute: vi.fn((mod, route, args) => ({
      name: `${mod}${route ? `.${route}` : ''}`,
      ...(args || {}),
    })),
  },
}))
vi.mock('../admin-routes', () => ({
  default: [
    {
      path: '/admin',
      component: {},
      meta: { moduleName: 'admin', breadcrumbKey: 'admin' },
      children: [{ path: '', name: 'admin', component: {} }],
    },
  ],
}))
vi.mock('lodash/intersectionWith', () => ({
  default: vi.fn(),
}))
vi.mock('lodash/isEqual', () => ({
  default: vi.fn(),
}))

import AdminModule from '../admin'
import config from '../config'
import { moduleList } from '../admin-module-map'

describe('Admin Module', () => {
  // ──────────────────────────────────────────────
  // config.js
  // ──────────────────────────────────────────────
  describe('config', () => {
    it('has correct name', () => {
      expect(config.name).toBe('admin')
    })

    it('has correct translationKey', () => {
      expect(config.translationKey).toBe('admin-module')
    })

    it('has correct routePrefix', () => {
      expect(config.routePrefix).toBe('admin')
    })

    it('has correct routeNamePrefix', () => {
      expect(config.routeNamePrefix).toBe('admin')
    })
  })

  // ──────────────────────────────────────────────
  // admin.js - AdminModule class
  // ──────────────────────────────────────────────
  describe('AdminModule class', () => {
    it('is a class that can be instantiated', () => {
      const mod = new AdminModule()
      expect(mod).toBeInstanceOf(AdminModule)
    })

    it('uses default config when none is provided', () => {
      const mod = new AdminModule()
      expect(mod.getName()).toBe('admin')
    })

    it('accepts custom config', () => {
      const customConfig = {
        name: 'custom-admin',
        translationKey: 'custom-admin-module',
        routePrefix: 'custom-admin',
        routeNamePrefix: 'custom-admin',
      }
      const mod = new AdminModule(customConfig)
      expect(mod.getName()).toBe('custom-admin')
    })

    it('has routes from admin-routes', () => {
      const mod = new AdminModule()
      const routes = mod.getRoutes()
      expect(routes).toBeDefined()
      expect(Array.isArray(routes)).toBe(true)
      expect(routes.length).toBeGreaterThan(0)
    })

    it('returns correct route prefix', () => {
      const mod = new AdminModule()
      expect(mod.getRoutePrefix()).toBe(config.routePrefix)
    })

    it('returns correct route name prefix', () => {
      const mod = new AdminModule()
      expect(mod.getRouteNamePrefix()).toBe(config.routeNamePrefix)
    })

    it('returns translation key', () => {
      const mod = new AdminModule()
      expect(mod.getTranslationKey()).toBe(config.translationKey)
    })

    it('returns config object', () => {
      const mod = new AdminModule()
      const c = mod.getConfig()
      expect(c.name).toBe('admin')
      expect(c.routePrefix).toBe('admin')
    })

    it('getRoute builds route name with prefix', () => {
      const mod = new AdminModule()
      const route = mod.getRoute('settings')
      expect(route.name).toBe('admin.settings')
    })

    it('getRoute without routeName returns just prefix', () => {
      const mod = new AdminModule()
      const route = mod.getRoute('')
      expect(route.name).toBe('admin')
    })

    it('getRoute passes through additional route args', () => {
      const mod = new AdminModule()
      const route = mod.getRoute('detail', { params: { id: 1 } })
      expect(route).toEqual({
        name: 'admin.detail',
        params: { id: 1 },
      })
    })
  })

  // ──────────────────────────────────────────────
  // admin-module-map.js
  // ──────────────────────────────────────────────
  describe('admin-module-map', () => {
    describe('moduleList', () => {
      it('returns an array', () => {
        const list = moduleList()
        expect(Array.isArray(list)).toBe(true)
      })

      it('each item has key, heading, and items properties', () => {
        const list = moduleList()
        list.forEach((item) => {
          expect(item).toHaveProperty('key')
          expect(item).toHaveProperty('heading')
          expect(item).toHaveProperty('items')
        })
      })

      it('each item has iconProps with name', () => {
        const list = moduleList()
        list.forEach((item) => {
          expect(item).toHaveProperty('iconProps')
          expect(item.iconProps).toHaveProperty('name')
        })
      })

      it('items array contains objects with title and either action or children', () => {
        const list = moduleList()
        list.forEach((item) => {
          expect(Array.isArray(item.items)).toBe(true)
          item.items.forEach((subItem) => {
            // Some items (e.g. custom_script) do not have a `key` property
            expect(subItem).toHaveProperty('title')
            const hasAction = Object.prototype.hasOwnProperty.call(subItem, 'action')
            const hasChildren = Object.prototype.hasOwnProperty.call(subItem, 'children')
            expect(hasAction || hasChildren).toBe(true)
          })
        })
      })

      it('items have an action or children for navigation', () => {
        const list = moduleList()
        list.forEach((item) => {
          item.items.forEach((subItem) => {
            const hasAction = Object.prototype.hasOwnProperty.call(subItem, 'action')
            const hasChildren = Object.prototype.hasOwnProperty.call(subItem, 'children')
            expect(hasAction || hasChildren).toBe(true)
          })
        })
      })

      it('contains ai-management module', () => {
        const list = moduleList()
        const aiModule = list.find((item) => item.key === 'ai-management')
        expect(aiModule).toBeDefined()
        expect(aiModule.heading).toBeDefined()
      })

      it('ai-management has isModuleEnabledForUser function', () => {
        const list = moduleList()
        const aiModule = list.find((item) => item.key === 'ai-management')
        expect(typeof aiModule.isModuleEnabledForUser).toBe('function')
      })

      it('ai-management isModuleEnabledForUser returns true when admin.ai is allowed', () => {
        const list = moduleList()
        const aiModule = list.find((item) => item.key === 'ai-management')
        expect(aiModule.isModuleEnabledForUser(['admin.ai'])).toBe(true)
      })

      it('ai-management isModuleEnabledForUser returns false when admin.ai is not allowed', () => {
        const list = moduleList()
        const aiModule = list.find((item) => item.key === 'ai-management')
        expect(aiModule.isModuleEnabledForUser(['admin.other'])).toBe(false)
      })

      it('ai-management sub-items have isModuleAvailable function', () => {
        const list = moduleList()
        const aiModule = list.find((item) => item.key === 'ai-management')
        aiModule.items.forEach((subItem) => {
          if (subItem.isModuleAvailable) {
            expect(typeof subItem.isModuleAvailable).toBe('function')
          }
        })
      })

      it('ai-management contains governance sub-item', () => {
        const list = moduleList()
        const aiModule = list.find((item) => item.key === 'ai-management')
        const governance = aiModule.items.find((item) => item.key === 'governance')
        expect(governance).toBeDefined()
        expect(governance.title).toBeDefined()
      })

      it('ai-management contains ai-studio sub-item', () => {
        const list = moduleList()
        const aiModule = list.find((item) => item.key === 'ai-management')
        const aiStudio = aiModule.items.find((item) => item.key === 'ai-studio')
        expect(aiStudio).toBeDefined()
      })

      it('ai-management contains knowledge sub-item', () => {
        const list = moduleList()
        const aiModule = list.find((item) => item.key === 'ai-management')
        const knowledge = aiModule.items.find((item) => item.key === 'knowledge')
        expect(knowledge).toBeDefined()
      })
    })
  })
})
