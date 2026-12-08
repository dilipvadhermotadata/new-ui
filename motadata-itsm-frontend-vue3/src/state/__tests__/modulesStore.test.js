import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/modules/baseModules', () => {
  return {
    default: class BaseModule {
      constructor(name, config) {
        this.name = name
        this.config = config
      }
      getName() {
        return this.name
      }
      getRouteNamePrefix() {
        return this.name
      }
    },
  }
})
vi.mock('@/modules/available-modules', () => ({
  default: [],
}))

import { useModulesStore } from '@state/modulesStore'
import BaseModule from '@/modules/baseModules'

describe('useModulesStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    store = useModulesStore()
  })

  describe('initial state', () => {
    it('has empty availableModules', () => {
      expect(store.availableModules).toEqual([])
    })

    it('has null currentModule', () => {
      expect(store.currentModule).toBeNull()
    })
  })

  describe('actions', () => {
    it('setModules sets available modules', () => {
      const mod = new BaseModule('request', {})
      store.setModules([mod])
      expect(store.availableModules).toHaveLength(1)
      expect(store.currentModule).toBeDefined()
    })

    it('setModules wraps non-BaseModule objects', () => {
      store.setModules([{ name: 'incident', config: {} }])
      expect(store.availableModules).toHaveLength(1)
    })

    it('setCurrentModule sets current module by name', () => {
      const mod = new BaseModule('request', {})
      store.setModules([mod])
      store.setCurrentModule('request')
      expect(store.currentModule).not.toBeNull()
    })

    it('setCurrentModule sets null for unknown name', () => {
      store.setCurrentModule('unknown')
      expect(store.currentModule).toBeNull()
    })

    it('getModule finds module by name', () => {
      const mod = new BaseModule('request', {})
      store.setModules([mod])
      const found = store.getModule('request')
      expect(found).toBeDefined()
      expect(found.getName()).toBe('request')
    })

    it('getModule returns undefined for unknown name', () => {
      expect(store.getModule('unknown')).toBeUndefined()
    })

    it('getModuleRoute returns route for module', () => {
      const mod = new BaseModule('request', {})
      store.setModules([mod])
      const route = store.getModuleRoute('request', 'list')
      expect(route.name).toBe('request.list')
    })

    it('getModuleRoute falls back to currentModule', () => {
      const mod = new BaseModule('request', {})
      store.setModules([mod])
      const route = store.getModuleRoute('unknown', 'list')
      expect(route.name).toBe('request.list')
    })

    it('getModuleRoute returns empty for no module', () => {
      const route = store.getModuleRoute('unknown', 'list')
      expect(route).toEqual({})
    })

    it('getModuleRoute handles empty routeName', () => {
      const mod = new BaseModule('request', {})
      store.setModules([mod])
      const route = store.getModuleRoute('request', '')
      expect(route.name).toBe('request')
    })

    it('getRoute uses current module', () => {
      const mod = new BaseModule('request', {})
      store.setModules([mod])
      const route = store.getRoute('detail', { params: { id: 1 } })
      expect(route.name).toBe('request.detail')
      expect(route.params).toEqual({ id: 1 })
    })

    it('getRoute returns empty when no current module', () => {
      expect(store.getRoute('list')).toEqual({})
    })

    it('navigate calls router.push', () => {
      const mod = new BaseModule('request', {})
      store.setModules([mod])
      const router = { push: vi.fn() }
      store.navigate(router, 'request', 'list', {})
      expect(router.push).toHaveBeenCalled()
    })

    it('replace calls router.replace', () => {
      const mod = new BaseModule('request', {})
      store.setModules([mod])
      const router = { replace: vi.fn() }
      store.replace(router, 'request', 'list', {})
      expect(router.replace).toHaveBeenCalled()
    })
  })
})
