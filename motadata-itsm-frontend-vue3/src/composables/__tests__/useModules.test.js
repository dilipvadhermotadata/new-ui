import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
  getCurrentUser: vi.fn(() => ({})),
}))

import { useModules } from '../useModules'
import { useModulesStore } from '@state/modulesStore'

describe('useModules', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('returns getModuleRoute, getModule, getCurrentModule, getAvailableModules, setCurrentModule', () => {
    const modules = useModules()
    expect(typeof modules.getModuleRoute).toBe('function')
    expect(typeof modules.getModule).toBe('function')
    expect(typeof modules.getCurrentModule).toBe('function')
    expect(typeof modules.getAvailableModules).toBe('function')
    expect(typeof modules.setCurrentModule).toBe('function')
  })

  it('getModuleRoute delegates to modulesStore', () => {
    const store = useModulesStore()
    const spy = vi.spyOn(store, 'getModuleRoute').mockReturnValue({ name: 'ticket.view' })

    const modules = useModules()
    const result = modules.getModuleRoute('ticket', 'view', { params: { id: 1 } })

    expect(spy).toHaveBeenCalledWith('ticket', 'view', {
      params: { id: 1 },
    })
    expect(result).toEqual({ name: 'ticket.view' })
  })

  it('getModule delegates to modulesStore', () => {
    const store = useModulesStore()
    const spy = vi.spyOn(store, 'getModule').mockReturnValue({ name: 'request' })

    const modules = useModules()
    const result = modules.getModule('request')

    expect(spy).toHaveBeenCalledWith('request')
    expect(result).toEqual({ name: 'request' })
  })

  it('getCurrentModule returns store.currentModule', () => {
    const store = useModulesStore()
    const modules = useModules()
    // Verify it returns the same reference as the store's currentModule
    expect(modules.getCurrentModule()).toBe(store.currentModule)
  })

  it('setCurrentModule delegates to modulesStore', () => {
    const store = useModulesStore()
    const spy = vi.spyOn(store, 'setCurrentModule')

    const modules = useModules()
    modules.setCurrentModule('ticket')

    expect(spy).toHaveBeenCalledWith('ticket')
  })
})
