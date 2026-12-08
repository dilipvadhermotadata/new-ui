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

import { useBrandingComposable } from '../useBranding'
import { useBrandingStore } from '@state/branding/brandingStore'
import { useAuthStore } from '@state/auth/authStore'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { useModulesStore } from '@state/modulesStore'

describe('useBrandingComposable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('returns homeRoute, companyLogo, linkbackRoute, branding', () => {
    const result = useBrandingComposable()
    expect(result).toHaveProperty('homeRoute')
    expect(result).toHaveProperty('companyLogo')
    expect(result).toHaveProperty('linkbackRoute')
    expect(result).toHaveProperty('branding')
  })

  describe('homeRoute', () => {
    it('returns dashboard route when not portal login', () => {
      const modulesStore = useModulesStore()
      const spy = vi.spyOn(modulesStore, 'getModuleRoute').mockImplementation((name) => `/mock-route/${name}`)

      // loginType must NOT be 'support-portal' for non-portal login
      const authStore = useAuthStore()
      authStore.$patch({ loginType: 'technician' })

      const { homeRoute } = useBrandingComposable()
      expect(homeRoute.value).toBe('/mock-route/dashboard')
    })

    it('returns support-portal route when portal login', () => {
      const modulesStore = useModulesStore()
      const spy = vi.spyOn(modulesStore, 'getModuleRoute').mockImplementation((name) => `/mock-route/${name}`)

      // isPortalLogin getter: loginType === 'support-portal'
      const authStore = useAuthStore()
      authStore.$patch({ loginType: 'support-portal' })

      const { homeRoute } = useBrandingComposable()
      expect(homeRoute.value).toBe('/mock-route/support-portal')
    })
  })

  describe('companyLogo', () => {
    it('returns regular logo when theme is not dark_theme', () => {
      // logo getter reads from state.branding.logoSrc
      const brandingStore = useBrandingStore()
      brandingStore.$patch({
        branding: { logoSrc: 'light-logo.png', darkThemeLogoSrc: 'dark-logo.png' },
      })

      // theme getter reads from state.preference.theme
      const preferenceStore = usePreferenceStore()
      preferenceStore.$patch({ preference: { theme: 'light_theme' } })

      const { companyLogo } = useBrandingComposable()
      expect(companyLogo.value).toBe('light-logo.png')
    })

    it('returns dark theme logo when theme is dark_theme', () => {
      const brandingStore = useBrandingStore()
      brandingStore.$patch({
        branding: { logoSrc: 'light-logo.png', darkThemeLogoSrc: 'dark-logo.png' },
      })

      const preferenceStore = usePreferenceStore()
      preferenceStore.$patch({ preference: { theme: 'dark_theme' } })

      const { companyLogo } = useBrandingComposable()
      expect(companyLogo.value).toBe('dark-logo.png')
    })
  })

  describe('linkbackRoute', () => {
    it('returns linkbackUrl when set', () => {
      // linkbackUrl getter reads from state.branding.linkbackUrl
      const brandingStore = useBrandingStore()
      brandingStore.$patch({ branding: { linkbackUrl: 'https://example.com' } })

      const { linkbackRoute } = useBrandingComposable()
      expect(linkbackRoute.value).toBe('https://example.com')
    })

    it('returns undefined when linkbackUrl is empty', () => {
      const brandingStore = useBrandingStore()
      brandingStore.$patch({ branding: { linkbackUrl: '' } })

      const { linkbackRoute } = useBrandingComposable()
      expect(linkbackRoute.value).toBeUndefined()
    })
  })

  describe('branding', () => {
    it('returns branding object from store', () => {
      const brandingStore = useBrandingStore()
      brandingStore.$patch({ branding: { companyName: 'Test Corp' } })

      const { branding } = useBrandingComposable()
      expect(branding.value).toEqual({ companyName: 'Test Corp' })
    })

    it('returns empty object when branding is null', () => {
      const brandingStore = useBrandingStore()
      brandingStore.$patch({ branding: null })

      const { branding } = useBrandingComposable()
      expect(branding.value).toEqual({})
    })
  })
})
