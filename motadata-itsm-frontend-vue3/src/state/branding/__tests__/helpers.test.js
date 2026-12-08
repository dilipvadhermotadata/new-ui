import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => v),
  getDecryptedPassword: vi.fn((v) => v),
}))

vi.mock('@data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn((name) => `/api/download/${name}`),
}))

vi.mock('../api.js', () => ({
  getBrandingApi: vi.fn().mockResolvedValue({}),
  updateBrandingApi: vi.fn().mockResolvedValue({}),
}))

import { useBrandingComputed, useBrandingMethods } from '../helpers.js'
import { useBrandingStore } from '../brandingStore.js'

describe('Branding Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useBrandingComputed', () => {
    it('exposes branding as a plain object from the store', () => {
      const { branding } = useBrandingComputed()
      expect(branding).toEqual({})
    })

    it('motadataCompanyLogo ref is reactive to store logo getter', () => {
      const store = useBrandingStore()
      const { motadataCompanyLogo } = useBrandingComputed()
      expect(motadataCompanyLogo.value).toBeUndefined()
      store.$patch({ branding: { logoSrc: '/api/public/download/logo' } })
      expect(motadataCompanyLogo.value).toBe('/api/public/download/logo')
    })

    it('companyFavicon ref is reactive to store favicon getter', () => {
      const store = useBrandingStore()
      const { companyFavicon } = useBrandingComputed()
      expect(companyFavicon.value).toBeUndefined()
      store.$patch({ branding: { faviconSrc: '/favicon.ico' } })
      expect(companyFavicon.value).toBe('/favicon.ico')
    })

    it('darkThemeLogo ref is reactive', () => {
      const store = useBrandingStore()
      const { darkThemeLogo } = useBrandingComputed()
      expect(darkThemeLogo.value).toBeUndefined()
      store.$patch({ branding: { darkThemeLogoSrc: '/dark-logo.png' } })
      expect(darkThemeLogo.value).toBe('/dark-logo.png')
    })

    it('linkbackUrl ref is reactive', () => {
      const store = useBrandingStore()
      const { linkbackUrl } = useBrandingComputed()
      expect(linkbackUrl.value).toBeUndefined()
      store.$patch({ branding: { linkbackUrl: 'https://motadata.com' } })
      expect(linkbackUrl.value).toBe('https://motadata.com')
    })

    it('guestUserLandingPage ref is reactive', () => {
      const store = useBrandingStore()
      const { guestUserLandingPage } = useBrandingComputed()
      expect(guestUserLandingPage.value).toBeUndefined()
      store.$patch({ branding: { guestUserLandingPage: '/home' } })
      expect(guestUserLandingPage.value).toBe('/home')
    })

    it('exposes all expected computed properties', () => {
      const computed = useBrandingComputed()
      expect(computed).toHaveProperty('branding')
      expect(computed).toHaveProperty('motadataCompanyLogo')
      expect(computed).toHaveProperty('companyFavicon')
      expect(computed).toHaveProperty('darkThemeLogo')
      expect(computed).toHaveProperty('supportPortalBackground')
      expect(computed).toHaveProperty('productSetupGuideBackground')
      expect(computed).toHaveProperty('linkbackUrl')
      expect(computed).toHaveProperty('guestUserLandingPage')
    })
  })

  describe('useBrandingMethods', () => {
    it('exposes updateBranding function', () => {
      const methods = useBrandingMethods()
      expect(typeof methods.updateBranding).toBe('function')
    })

    it('exposes fetchBranding function', () => {
      const methods = useBrandingMethods()
      expect(typeof methods.fetchBranding).toBe('function')
    })

    it('fetchBranding updates the store branding', async () => {
      const { getBrandingApi } = await import('../api.js')
      getBrandingApi.mockResolvedValueOnce({ id: 1, name: 'Motadata' })
      const store = useBrandingStore()
      const { fetchBranding } = useBrandingMethods()
      await fetchBranding()
      expect(store.branding).toEqual({ id: 1, name: 'Motadata' })
    })

    it('updateBranding calls updateBrandingApi', async () => {
      const { updateBrandingApi } = await import('../api.js')
      updateBrandingApi.mockResolvedValueOnce({ id: 1, name: 'Updated' })
      const { updateBranding } = useBrandingMethods()
      await updateBranding({ payload: { id: 1, name: 'Updated' }, msg: '' })
      expect(updateBrandingApi).toHaveBeenCalled()
    })
  })
})
