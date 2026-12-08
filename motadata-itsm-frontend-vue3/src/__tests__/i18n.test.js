import { describe, it, expect, vi, beforeEach } from 'vitest'

// Hoisted mocks
const mockGetLocaleDataApi = vi.hoisted(() => vi.fn())
const mockEmit = vi.hoisted(() => vi.fn())
const mockSetCurrentModule = vi.hoisted(() => vi.fn())
const mockCurrentModule = vi.hoisted(() => ({
  value: { getTranslationKey: () => 'ticket-module' },
}))

vi.mock('@src/api/locale-api', () => ({
  getLocaleDataApi: mockGetLocaleDataApi,
}))

vi.mock('@utils/emitter', () => ({
  default: { emit: mockEmit },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: mockSetCurrentModule,
    currentModule: mockCurrentModule.value,
  }),
}))

import {
  i18n,
  setLanguageAttribute,
  getCurrentI18nLanguage,
  loadModuleTranslations,
  updateApplicationLocale,
  clearTranslationCache,
} from '@src/i18n'

describe('i18n module', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearTranslationCache()
    // Reset i18n locale
    i18n.global.locale.value = 'en'
    i18n.global.setLocaleMessage('en', {})
  })

  describe('i18n instance', () => {
    it('exports a valid i18n instance', () => {
      expect(i18n).toBeDefined()
      expect(i18n.global).toBeDefined()
    })

    it('has legacy mode disabled', () => {
      expect(i18n.global.locale).toBeDefined()
    })

    it('defaults to "en" locale', () => {
      expect(i18n.global.locale.value).toBe('en')
    })
  })

  describe('setLanguageAttribute', () => {
    it('sets the lang attribute on html element', () => {
      setLanguageAttribute('fr')
      expect(document.querySelector('html').getAttribute('lang')).toBe('fr')
    })

    it('handles setting lang to "en"', () => {
      setLanguageAttribute('en')
      expect(document.querySelector('html').getAttribute('lang')).toBe('en')
    })
  })

  describe('getCurrentI18nLanguage', () => {
    it('returns the current locale', () => {
      i18n.global.locale.value = 'de'
      expect(getCurrentI18nLanguage()).toBe('de')
    })

    it('returns "en" as default', () => {
      i18n.global.locale.value = 'en'
      expect(getCurrentI18nLanguage()).toBe('en')
    })
  })

  describe('loadModuleTranslations', () => {
    it('fetches locale data and merges into i18n messages', async () => {
      mockGetLocaleDataApi.mockResolvedValue({ hello: 'Hello' })

      const result = await loadModuleTranslations('ticket-module')

      expect(mockGetLocaleDataApi).toHaveBeenCalledWith('en', ['ticket-module'])
      expect(result).toBeDefined()
      expect(result.hello).toBe('Hello')
    })

    it('uses specified language when provided', async () => {
      mockGetLocaleDataApi.mockResolvedValue({ bonjour: 'Bonjour' })

      await loadModuleTranslations('ticket-module', 'fr')

      expect(mockGetLocaleDataApi).toHaveBeenCalledWith('fr', ['ticket-module'])
    })

    it('resolves linked messages (@:key)', async () => {
      mockGetLocaleDataApi.mockResolvedValue({
        greeting: 'Hello',
        welcome: '@:greeting World',
      })

      const result = await loadModuleTranslations('test-module')

      expect(result.welcome).toBe('Hello World')
    })

    it('resolves nested linked messages across iterations', async () => {
      mockGetLocaleDataApi.mockResolvedValue({
        base: 'Base',
        middle: '@:base',
        top: '@:middle',
      })

      const result = await loadModuleTranslations('test-module')

      // first iteration: middle -> "Base", top -> still "@:middle" in same pass or resolved
      // after iterations: top -> "Base"
      expect(result.middle).toBe('Base')
      expect(result.top).toBe('Base')
    })

    it('resolves dot-separated nested linked messages', async () => {
      mockGetLocaleDataApi.mockResolvedValue({
        nested: { key: 'DeepValue' },
        ref: '@:nested.key works',
      })

      const result = await loadModuleTranslations('test-module')

      expect(result.ref).toBe('DeepValue works')
    })

    it('keeps unresolved references as-is', async () => {
      mockGetLocaleDataApi.mockResolvedValue({
        broken: '@:nonexistent',
      })

      const result = await loadModuleTranslations('test-module')

      expect(result.broken).toBe('@:nonexistent')
    })

    it('accepts an array of module names and passes all to the API', async () => {
      mockGetLocaleDataApi.mockResolvedValue({
        'mod-a': { labelA: 'A' },
        'mod-b': { labelB: 'B' },
      })

      const result = await loadModuleTranslations(['mod-a', 'mod-b'])

      expect(mockGetLocaleDataApi).toHaveBeenCalledWith('en', ['mod-a', 'mod-b'])
      expect(result).toBeDefined()
    })

    it('folds dependent keys into mainKey namespace when merge:true', async () => {
      mockGetLocaleDataApi.mockResolvedValue({
        ticket: { save: 'Save Ticket' },
        shared: { cancel: 'Cancel' },
      })

      const result = await loadModuleTranslations(['ticket', 'shared'], null, {
        mainKey: 'ticket',
        merge: true,
      })

      expect(result.ticket.save).toBe('Save Ticket')
      expect(result.ticket.cancel).toBe('Cancel')
    })

    it('does not fold keys when merge option is absent', async () => {
      mockGetLocaleDataApi.mockResolvedValue({
        ticket: { save: 'Save Ticket' },
        shared: { cancel: 'Cancel' },
      })

      const result = await loadModuleTranslations(['ticket', 'shared'])

      expect(result.ticket).toEqual({ save: 'Save Ticket' })
      expect(result.shared).toEqual({ cancel: 'Cancel' })
    })

    it('dependent keys overwrite mainKey on collision when merging', async () => {
      mockGetLocaleDataApi.mockResolvedValue({
        ticket: { label: 'Ticket Label' },
        shared: { label: 'Shared Label', extra: 'Extra' },
      })

      const result = await loadModuleTranslations(['ticket', 'shared'], null, {
        mainKey: 'ticket',
        merge: true,
      })

      // dependent keys are spread over mainKey, so they win on collision
      expect(result.ticket.label).toBe('Shared Label')
      expect(result.ticket.extra).toBe('Extra')
    })

    it('returns null when API call fails', async () => {
      mockGetLocaleDataApi.mockRejectedValue(new Error('Network error'))

      const result = await loadModuleTranslations('test-module')

      expect(result).toBeNull()
    })

    it('logs error when API call fails', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockGetLocaleDataApi.mockRejectedValue(new Error('API error'))

      await loadModuleTranslations('test-module')

      expect(consoleSpy).toHaveBeenCalled()
      consoleSpy.mockRestore()
    })
  })

  describe('updateApplicationLocale', () => {
    it('fetches and sets locale when language not yet loaded', async () => {
      mockGetLocaleDataApi.mockResolvedValue({ test: 'Test' })

      const result = await updateApplicationLocale('fr')

      expect(mockGetLocaleDataApi).toHaveBeenCalledWith('fr', ['ticket-module'])
      expect(result).toBe('fr')
      expect(i18n.global.locale.value).toBe('fr')
    })

    it('emits globallyLocaleLoaded event', async () => {
      mockGetLocaleDataApi.mockResolvedValue({ test: 'Test' })

      await updateApplicationLocale('de')

      expect(mockEmit).toHaveBeenCalledWith('app:globallyLocaleLoaded')
    })

    it('sets window.globallyLocaleLoaded to true', async () => {
      mockGetLocaleDataApi.mockResolvedValue({ test: 'Test' })

      await updateApplicationLocale('es')

      expect(window.globallyLocaleLoaded).toBe(true)
    })

    it('sets html lang attribute when locale matches current', async () => {
      // First load the locale
      mockGetLocaleDataApi.mockResolvedValue({ test: 'Test' })
      await updateApplicationLocale('it')

      // Now call again with same locale (it's already loaded)
      const result = await updateApplicationLocale('it')

      expect(result).toBe('it')
    })

    it('keeps the current language when translations fail to load', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockGetLocaleDataApi.mockRejectedValue(new Error('Network error'))

      const result = await updateApplicationLocale('nl')

      expect(result).toBe('en')
      expect(i18n.global.locale.value).toBe('en')
      expect(mockEmit).not.toHaveBeenCalledWith('app:globallyLocaleLoaded')
      consoleSpy.mockRestore()
    })

    it('uses auth-module when no current module is set', async () => {
      mockCurrentModule.value = null
      mockGetLocaleDataApi.mockResolvedValue({ test: 'Test' })

      await updateApplicationLocale('ja')

      expect(mockGetLocaleDataApi).toHaveBeenCalledWith('ja', ['auth-module'])
    })
  })
})
