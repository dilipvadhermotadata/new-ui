import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

const mockGetSupported = vi.fn(() => Promise.resolve({ items: [] }))
const mockGetEnabled = vi.fn(() => Promise.resolve([]))
const mockGetTenantPrefs = vi.fn(() => Promise.resolve({}))
const mockUpdateTenantPrefs = vi.fn(() => Promise.resolve({}))
const mockRefreshUser = vi.fn(() => Promise.resolve())

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('../../api/language-preference-api', () => ({
  getSupportedLanguagesApi: (...a) => mockGetSupported(...a),
  getEnabledLanguagesApi: (...a) => mockGetEnabled(...a),
}))
vi.mock('@modules/organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...a) => mockGetTenantPrefs(...a),
  updateTenantPrefrencesApi: (...a) => mockUpdateTenantPrefs(...a),
}))
vi.mock('@state/auth/helpers', () => ({
  useAuthMethods: () => ({ refreshUser: (...a) => mockRefreshUser(...a) }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import LanguagePreferenceList from '../language-preference-list.vue'

describe('language-preference-list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetTenantPrefs.mockResolvedValue({})
  })

  it('mounts', () => {
    expect(shallowMountWithPlugins(LanguagePreferenceList).exists()).toBe(true)
  })

  // /tenantpreference carries enabledLanguages too, so the separate /enabled/languages GET is gone
  it('loads enabled languages and the font default from one tenant-preferences GET', async () => {
    mockGetSupported.mockResolvedValue({ items: [{ key: 'en-US', text: 'English' }] })
    mockGetTenantPrefs.mockResolvedValue({ enabledLanguages: ['en-US'], defaultFontFamily: 'lato' })
    const wrapper = shallowMountWithPlugins(LanguagePreferenceList)
    await flushPromises()
    expect(mockGetTenantPrefs).toHaveBeenCalledTimes(1)
    expect(mockGetEnabled).not.toHaveBeenCalled()
    expect(wrapper.vm.supportedLanguages).toEqual([{ key: 'en-US', text: 'English' }])
    expect(wrapper.vm.enabledLanguages).toEqual(['en-US'])
    expect(wrapper.vm.defaultFontFamily).toBe('lato')
  })

  it('keeps en-US enabled even if it is removed from the multiselect', async () => {
    mockGetSupported.mockResolvedValue({
      items: [
        { key: 'en-US', text: 'English' },
        { key: 'fr', text: 'Français' },
      ],
    })
    mockGetTenantPrefs.mockResolvedValue({ enabledLanguages: ['en-US', 'fr'] })
    const wrapper = shallowMountWithPlugins(LanguagePreferenceList)
    await flushPromises()
    expect(wrapper.vm.languageOptions.find((o) => o.key === 'en-US').disabled).toBe(true)
    wrapper.vm.enabledLanguages = ['fr']
    await flushPromises()
    expect(wrapper.vm.enabledLanguages).toEqual(['en-US', 'fr'])
  })

  it('falls back to inter when the tenant has no font default', async () => {
    const wrapper = shallowMountWithPlugins(LanguagePreferenceList)
    await flushPromises()
    // en-US is re-inserted by the base-language guard even when the tenant returns nothing
    expect(wrapper.vm.enabledLanguages).toEqual(['en-US'])
    expect(wrapper.vm.defaultFontFamily).toBe('inter')
  })

  // The section PATCH does not necessarily echo defaultFontFamily — the value just saved must stick.
  // /me carries the effective font, so a user refresh (not a local apply) is what restyles the app.
  it('save sends both fields under language_preference, keeps the saved font, and refreshes the user', async () => {
    mockUpdateTenantPrefs.mockResolvedValue({ enabledLanguages: ['en-US'] })
    const wrapper = shallowMountWithPlugins(LanguagePreferenceList)
    await flushPromises()
    wrapper.vm.defaultFontFamily = 'roboto'
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(mockUpdateTenantPrefs).toHaveBeenCalledWith(
      { enabledLanguages: ['en-US'], defaultFontFamily: 'roboto' },
      'language_preference'
    )
    expect(wrapper.vm.defaultFontFamily).toBe('roboto')
    expect(wrapper.vm.enabledLanguages).toEqual(['en-US'])
    expect(mockRefreshUser).toHaveBeenCalledTimes(1)
  })

  describe('template', () => {
    it('renders the language multiselect above the font family picker', async () => {
      const wrapper = shallowMountWithPlugins(LanguagePreferenceList)
      await flushPromises()
      const html = wrapper.html()
      const languageAt = html.indexOf('enabled-languages-picker')
      const fontAt = html.indexOf('font-family-selector')
      expect(languageAt).toBeGreaterThan(-1)
      expect(fontAt).toBeGreaterThan(languageAt)
    })

    // FlotoFormItem + custom child both need the v-model for VField validation
    it('binds the same v-model on both wrapping FlotoFormItems', async () => {
      mockGetTenantPrefs.mockResolvedValue({
        enabledLanguages: ['en-US', 'fr'],
        defaultFontFamily: 'lato',
      })
      const wrapper = shallowMountWithPlugins(LanguagePreferenceList)
      await flushPromises()
      expect(wrapper.find('#enabled-languages-picker').attributes('modelvalue')).toBe('en-US,fr')
      expect(wrapper.find('#font-family-selector').attributes('modelvalue')).toBe('lato')
      // an org default must always exist — no clear on the admin picker
      expect(
        wrapper.findComponent({ name: 'FlotoFontFamilySelector' }).attributes('allow-clear')
      ).toBe('false')
    })

    it('binds the language picker as a body-mounted multiselect over the supported list', async () => {
      mockGetSupported.mockResolvedValue({
        items: [
          { key: 'en-US', text: 'English' },
          { key: 'fr', text: 'Français' },
        ],
      })
      const wrapper = shallowMountWithPlugins(LanguagePreferenceList)
      await flushPromises()
      const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
      expect(picker.exists()).toBe(true)
      expect(picker.attributes()).toHaveProperty('multiple')
      expect(picker.attributes('get-popup-container')).toBeDefined()
      expect(wrapper.vm.languageOptions.map((o) => o.key)).toEqual(['en-US', 'fr'])
    })
  })
})
