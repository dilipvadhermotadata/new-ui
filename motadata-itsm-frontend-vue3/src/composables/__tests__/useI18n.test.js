import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Undo the global mock so we test the real useI18n implementation
vi.unmock('@/composables/useI18n')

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

const mockT = vi.fn((key) => key)
vi.mock('vue-i18n', () => ({
  useI18n: vi.fn(() => ({
    t: mockT,
    locale: { value: 'en' },
  })),
  createI18n: vi.fn(() => ({
    global: { locale: { value: 'en' }, t: (key) => key },
    install: vi.fn(),
  })),
}))

vi.mock('@/i18n', () => ({
  default: { global: { locale: { value: 'en' }, t: (key) => key } },
  i18n: { global: { locale: { value: 'en' }, t: (key) => key } },
  updateApplicationLocale: vi.fn(),
  setLanguageAttribute: vi.fn(),
}))

import { useI18n } from '../useI18n'
import { useModulesStore } from '@state/modulesStore'

describe('useI18n', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('returns t, tc, __t, ___t, __tc and spread original properties', () => {
    const result = useI18n()
    expect(typeof result.t).toBe('function')
    expect(typeof result.tc).toBe('function')
    expect(typeof result.__t).toBe('function')
    expect(typeof result.___t).toBe('function')
    expect(typeof result.__tc).toBe('function')
  })

  describe('t', () => {
    it('delegates to i18n.t', () => {
      const { t } = useI18n()
      t('my.key')
      expect(mockT).toHaveBeenCalledWith('my.key')
    })

    it('passes additional args to i18n.t', () => {
      const { t } = useI18n()
      t('my.key', { count: 5 })
      expect(mockT).toHaveBeenCalledWith('my.key', { count: 5 })
    })
  })

  describe('__t (module-prefixed translation)', () => {
    it('prepends module translation key when currentModule is set', () => {
      const modulesStore = useModulesStore()
      modulesStore.$patch({
        currentModule: {
          getTranslationKey: () => 'request',
        },
      })

      const { __t } = useI18n()
      __t('title')
      expect(mockT).toHaveBeenCalledWith('request.title')
    })

    it('uses raw key when no currentModule', () => {
      const modulesStore = useModulesStore()
      modulesStore.$patch({ currentModule: null })

      const { __t } = useI18n()
      __t('title')
      expect(mockT).toHaveBeenCalledWith('title')
    })

    it('uses raw key when module has no translation key', () => {
      const modulesStore = useModulesStore()
      modulesStore.$patch({
        currentModule: {
          getTranslationKey: () => null,
        },
      })

      const { __t } = useI18n()
      __t('label')
      expect(mockT).toHaveBeenCalledWith('label')
    })
  })

  describe('___t (alias for __t)', () => {
    it('works the same as __t', () => {
      const modulesStore = useModulesStore()
      modulesStore.$patch({
        currentModule: {
          getTranslationKey: () => 'change',
        },
      })

      const { ___t } = useI18n()
      ___t('form_title')
      expect(mockT).toHaveBeenCalledWith('change.form_title')
    })
  })

  describe('tc (pluralization)', () => {
    it('calls i18n.t with count option when count is a number', () => {
      const { tc } = useI18n()
      tc('items', 3)
      expect(mockT).toHaveBeenCalledWith('items', { count: 3 })
    })

    it('merges additional options with count', () => {
      const { tc } = useI18n()
      tc('items', 3, { name: 'tickets' })
      expect(mockT).toHaveBeenCalledWith('items', { name: 'tickets', count: 3 })
    })

    it('falls back to i18n.t when count is not a number', () => {
      const { tc } = useI18n()
      tc('key', 'not-a-number', { foo: 'bar' })
      expect(mockT).toHaveBeenCalledWith('key', { foo: 'bar' })
    })
  })

  describe('__tc (module-prefixed pluralization)', () => {
    it('prepends module key and calls tc', () => {
      const modulesStore = useModulesStore()
      modulesStore.$patch({
        currentModule: {
          getTranslationKey: () => 'problem',
        },
      })

      const { __tc } = useI18n()
      __tc('records', 5)
      expect(mockT).toHaveBeenCalledWith('problem.records', { count: 5 })
    })
  })
})
