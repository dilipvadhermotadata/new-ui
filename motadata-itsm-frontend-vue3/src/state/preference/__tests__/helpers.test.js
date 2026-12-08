import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getPreferenceApi: vi.fn().mockResolvedValue({}),
  getTenantPreferenceApi: vi.fn().mockResolvedValue({}),
  updatePreferenceApi: vi.fn().mockResolvedValue({}),
  updateTenantPreferenceApi: vi.fn().mockResolvedValue({}),
}))

import { usePreferenceComputed, usePreferenceMethods } from '../helpers.js'
import { usePreferenceStore } from '../preferenceStore.js'

describe('Preference Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('usePreferenceComputed', () => {
    it('appliedTheme ref is reactive', () => {
      const store = usePreferenceStore()
      const { appliedTheme } = usePreferenceComputed()
      store.setAppliedTheme('black')
      expect(appliedTheme.value).toBe('black')
    })

    it('loading ref is reactive', () => {
      const store = usePreferenceStore()
      const { loading } = usePreferenceComputed()
      expect(loading.value).toBe(false)
      store.$patch({ preference: { ...store.preference, loading: true } })
      expect(loading.value).toBe(true)
    })

    it('myAllowedModules ref updates reactively', () => {
      const store = usePreferenceStore()
      const { myAllowedModules } = usePreferenceComputed()
      expect(myAllowedModules.value).toEqual([])
      store.$patch({ preference: { ...store.preference, myAllowedModules: ['request'] } })
      expect(myAllowedModules.value).toEqual(['request'])
    })

    it('theme ref is reactive', () => {
      const store = usePreferenceStore()
      const { theme } = usePreferenceComputed()
      expect(theme.value).toBe('auto')
      store.$patch({ preference: { ...store.preference, theme: 'black' } })
      expect(theme.value).toBe('black')
    })

    it('chatEnabled ref is reactive', () => {
      const store = usePreferenceStore()
      const { chatEnabled } = usePreferenceComputed()
      expect(chatEnabled.value).toBe(false)
      store.$patch({ preference: { ...store.preference, supportChat: true } })
      expect(chatEnabled.value).toBe(true)
    })

    it('isDetailTourGuideCompleted ref is reactive', () => {
      const store = usePreferenceStore()
      const { isDetailTourGuideCompleted } = usePreferenceComputed()
      expect(isDetailTourGuideCompleted.value).toBe(false)
      store.$patch({ preference: { ...store.preference, isDetailTourGuideCompleted: true } })
      expect(isDetailTourGuideCompleted.value).toBe(true)
    })

    it('exposes all expected computed properties', () => {
      const computed = usePreferenceComputed()
      expect(computed).toHaveProperty('appliedTheme')
      expect(computed).toHaveProperty('loading')
      expect(computed).toHaveProperty('preferences')
      expect(computed).toHaveProperty('myAllowedModules')
      expect(computed).toHaveProperty('defaultLayout')
      expect(computed).toHaveProperty('favouriteItems')
      expect(computed).toHaveProperty('pageSize')
      expect(computed).toHaveProperty('defaultSearchId')
      expect(computed).toHaveProperty('defaultListingColumns')
      expect(computed).toHaveProperty('tenantPrefrences')
      expect(computed).toHaveProperty('getSingleTenantPrefrence')
      expect(computed).toHaveProperty('maxAllowedFileSize')
      expect(computed).toHaveProperty('shortcutEnabled')
      expect(computed).toHaveProperty('chatEnabled')
      expect(computed).toHaveProperty('theme')
      expect(computed).toHaveProperty('isSetupCompleted')
      expect(computed).toHaveProperty('attachmentPassword')
      expect(computed).toHaveProperty('allowConversationSaveInDraft')
      expect(computed).toHaveProperty('userPreferences')
      expect(computed).toHaveProperty('preferenceLoading')
    })

    it('userPreferences is alias for preferences', () => {
      const computed = usePreferenceComputed()
      expect(computed.userPreferences).toBe(computed.preferences)
    })

    it('preferenceLoading is alias for loading', () => {
      const computed = usePreferenceComputed()
      expect(computed.preferenceLoading).toBe(computed.loading)
    })

    it('isSetupCompleted ref is reactive', () => {
      const store = usePreferenceStore()
      const { isSetupCompleted } = usePreferenceComputed()
      expect(isSetupCompleted.value).toBe(false)
      store.$patch({ preference: { ...store.preference, isSetupCompleted: true } })
      expect(isSetupCompleted.value).toBe(true)
    })
  })

  describe('usePreferenceMethods', () => {
    it('exposes updatePreference function', () => {
      const methods = usePreferenceMethods()
      expect(typeof methods.updatePreference).toBe('function')
    })

    it('exposes updateModulePreference function', () => {
      const methods = usePreferenceMethods()
      expect(typeof methods.updateModulePreference).toBe('function')
    })

    it('exposes both tour-guide markers', () => {
      const methods = usePreferenceMethods()
      expect(typeof methods.markAdminTourGuideSeen).toBe('function')
      expect(typeof methods.markDetailTourGuideSeen).toBe('function')
    })

    it('exposes fetchPreferences function', () => {
      const methods = usePreferenceMethods()
      expect(typeof methods.fetchPreferences).toBe('function')
    })

    it('exposes fetchTenantPreferences function', () => {
      const methods = usePreferenceMethods()
      expect(typeof methods.fetchTenantPreferences).toBe('function')
    })

    it('exposes initPreference function', () => {
      const methods = usePreferenceMethods()
      expect(typeof methods.initPreference).toBe('function')
    })

    it('exposes destroyPreference function', () => {
      const methods = usePreferenceMethods()
      expect(typeof methods.destroyPreference).toBe('function')
    })

    it('destroyPreference clears modulePreferences', () => {
      const store = usePreferenceStore()
      store.$patch({
        preference: {
          ...store.preference,
          modulePreferences: { request: { pageSize: 50 } },
        },
      })
      const { destroyPreference } = usePreferenceMethods()
      destroyPreference()
      expect(store.preference.modulePreferences).toEqual({})
    })

    it('fetchPreferences calls getPreferenceApi', async () => {
      const { getPreferenceApi } = await import('../api.js')
      getPreferenceApi.mockResolvedValueOnce({ pageSize: 20 })
      const { fetchPreferences } = usePreferenceMethods()
      await fetchPreferences()
      expect(getPreferenceApi).toHaveBeenCalled()
    })
  })
})
