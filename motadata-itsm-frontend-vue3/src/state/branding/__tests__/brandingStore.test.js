import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => v),
  getDecryptedPassword: vi.fn((v) => v),
}))

vi.mock('@data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn((name) => `/api/download/${name}`),
}))

const mockGetBrandingApi = vi.fn().mockResolvedValue({})
const mockUpdateBrandingApi = vi.fn().mockResolvedValue({})

vi.mock('../api.js', () => ({
  getBrandingApi: (...args) => mockGetBrandingApi(...args),
  updateBrandingApi: (...args) => mockUpdateBrandingApi(...args),
}))

import { useBrandingStore } from '../brandingStore.js'

describe('useBrandingStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useBrandingStore()
  })

  describe('initial state', () => {
    it('has branding as empty object when localStorage is empty', () => {
      expect(store.branding).toEqual({})
    })

    it('loads branding from localStorage when valid data exists', () => {
      window.localStorage.clear()
      const savedData = { id: 1, name: 'Saved Branding' }
      window.localStorage.setItem('branding', JSON.stringify(savedData))
      const pinia = createPinia()
      setActivePinia(pinia)
      const freshStore = useBrandingStore()
      expect(freshStore.branding).toEqual(savedData)
    })

    it('falls back to empty object when localStorage has invalid JSON', () => {
      window.localStorage.clear()
      window.localStorage.setItem('branding', 'not-valid-json{{{')
      const pinia = createPinia()
      setActivePinia(pinia)
      const freshStore = useBrandingStore()
      // getSavedState returns null on parse error, fallback is {}
      expect(freshStore.branding).toEqual({})
    })
  })

  describe('getters', () => {
    it('logo returns branding.logoSrc', () => {
      store.$patch({ branding: { logoSrc: '/api/public/download/logo' } })
      expect(store.logo).toBe('/api/public/download/logo')
    })

    it('logo returns undefined when not set', () => {
      store.$patch({ branding: {} })
      expect(store.logo).toBeUndefined()
    })

    it('darkThemeLogo returns branding.darkThemeLogoSrc', () => {
      store.$patch({ branding: { darkThemeLogoSrc: '/api/public/download/dark/theme/logo' } })
      expect(store.darkThemeLogo).toBe('/api/public/download/dark/theme/logo')
    })

    it('favicon returns branding.faviconSrc', () => {
      store.$patch({ branding: { faviconSrc: '/api/public/download/fevicon' } })
      expect(store.favicon).toBe('/api/public/download/fevicon')
    })

    it('companyFavicon returns branding.faviconSrc', () => {
      store.$patch({ branding: { faviconSrc: '/api/public/download/fevicon' } })
      expect(store.companyFavicon).toBe('/api/public/download/fevicon')
    })

    it('linkbackUrl returns branding.linkbackUrl', () => {
      store.$patch({ branding: { linkbackUrl: 'https://example.com' } })
      expect(store.linkbackUrl).toBe('https://example.com')
    })

    it('guestUserLandingPage returns branding.guestUserLandingPage', () => {
      store.$patch({ branding: { guestUserLandingPage: '/dashboard' } })
      expect(store.guestUserLandingPage).toBe('/dashboard')
    })

    it('supportPortalBackground returns undefined when no supportPortalBackground', () => {
      store.$patch({ branding: {} })
      expect(store.supportPortalBackground).toBeUndefined()
    })

    it('supportPortalBackground builds URL when refFileName is present', () => {
      store.$patch({
        branding: {
          supportPortalBackground: [{ refFileName: 'bg.jpg' }],
        },
      })
      expect(store.supportPortalBackground).toBe('/api/download/bg.jpg')
    })

    it('supportPortalBackground returns undefined when array is empty', () => {
      store.$patch({ branding: { supportPortalBackground: [] } })
      expect(store.supportPortalBackground).toBeUndefined()
    })

    it('supportPortalBackground returns undefined when refFileName is missing', () => {
      store.$patch({ branding: { supportPortalBackground: [{}] } })
      expect(store.supportPortalBackground).toBeUndefined()
    })

    it('productSetupGuideBackground returns undefined when not set', () => {
      store.$patch({ branding: {} })
      expect(store.productSetupGuideBackground).toBeUndefined()
    })

    it('productSetupGuideBackground builds URL when refFileName is present', () => {
      store.$patch({
        branding: {
          productSetupGuideBackground: [{ refFileName: 'guide.jpg' }],
        },
      })
      expect(store.productSetupGuideBackground).toBe('/api/download/guide.jpg')
    })

    it('productSetupGuideBackground returns undefined when array is empty', () => {
      store.$patch({ branding: { productSetupGuideBackground: [] } })
      expect(store.productSetupGuideBackground).toBeUndefined()
    })

    it('productSetupGuideBackground returns undefined when refFileName is missing', () => {
      store.$patch({ branding: { productSetupGuideBackground: [{}] } })
      expect(store.productSetupGuideBackground).toBeUndefined()
    })
  })

  describe('fetch action', () => {
    it('calls getBrandingApi and updates branding state', async () => {
      const mockData = { id: 1, name: 'Motadata', logoSrc: '/api/public/download/logo' }
      mockGetBrandingApi.mockResolvedValueOnce(mockData)
      await store.fetch()
      expect(mockGetBrandingApi).toHaveBeenCalled()
      expect(store.branding).toEqual(mockData)
    })

    it('saves state to localStorage after fetch', async () => {
      const mockData = { id: 1, name: 'Motadata' }
      mockGetBrandingApi.mockResolvedValueOnce(mockData)
      await store.fetch()
      expect(window.localStorage.getItem('branding')).not.toBeNull()
    })

    it('returns the fetched data', async () => {
      const mockData = { id: 1, name: 'Motadata' }
      mockGetBrandingApi.mockResolvedValueOnce(mockData)
      const result = await store.fetch()
      expect(result).toEqual(mockData)
    })

    it('passes params to getBrandingApi', async () => {
      mockGetBrandingApi.mockResolvedValueOnce({})
      await store.fetch({ mspId: 5 })
      expect(mockGetBrandingApi).toHaveBeenCalledWith({ mspId: 5 })
    })

    it('skips fetch when data already exists and force is not set', async () => {
      store.$patch({ branding: { id: 1, name: 'Motadata' } })
      await store.fetch()
      expect(mockGetBrandingApi).not.toHaveBeenCalled()
    })

    it('replaces previous data when force is true', async () => {
      store.$patch({ branding: { id: 1, name: 'Motadata' } })
      const newData = { id: 2, name: 'Updated' }
      mockGetBrandingApi.mockResolvedValueOnce(newData)
      await store.fetch({ force: true })
      expect(store.branding).toEqual(newData)
    })
  })

  describe('init action', () => {
    it('calls fetch on init', async () => {
      mockGetBrandingApi.mockResolvedValueOnce({ id: 1 })
      await store.init()
      expect(mockGetBrandingApi).toHaveBeenCalled()
    })
  })

  describe('updateBranding action', () => {
    it('calls updateBrandingApi with payload', async () => {
      const payload = { payload: { id: 1, name: 'Updated' }, msg: 'Branding' }
      const updatedData = { id: 1, name: 'Updated', logoSrc: undefined }
      mockUpdateBrandingApi.mockResolvedValueOnce(updatedData)
      await store.updateBranding(payload)
      expect(mockUpdateBrandingApi).toHaveBeenCalledWith(payload)
    })

    it('updates branding state with response from updateBrandingApi', async () => {
      const payload = { payload: { id: 1, name: 'New', logoSrc: '/logo' }, msg: '' }
      const updatedData = { id: 1, name: 'New' }
      mockUpdateBrandingApi.mockResolvedValueOnce(updatedData)
      await store.updateBranding(payload)
      expect(store.branding).toEqual(updatedData)
    })

    it('saves updated state to localStorage', async () => {
      const payload = { payload: { id: 1, name: 'New' }, msg: '' }
      mockUpdateBrandingApi.mockResolvedValueOnce({ id: 1, name: 'New' })
      await store.updateBranding(payload)
      expect(window.localStorage.getItem('branding')).not.toBeNull()
    })

    it('keeps the existing logo while the request is in flight', async () => {
      store.$patch({ branding: { id: 1, logoSrc: '/uploaded-logo.png' } })
      let resolveApi
      mockUpdateBrandingApi.mockReturnValueOnce(new Promise((r) => (resolveApi = r)))
      const pending = store.updateBranding({ payload: { id: 1, name: 'New' }, msg: '' })
      expect(store.logo).toBe('/uploaded-logo.png')
      resolveApi({ id: 1, name: 'New', logoSrc: '/uploaded-logo.png' })
      await pending
      expect(store.logo).toBe('/uploaded-logo.png')
    })

    it('returns the updated data', async () => {
      const updatedData = { id: 1, name: 'Updated' }
      mockUpdateBrandingApi.mockResolvedValueOnce(updatedData)
      const result = await store.updateBranding({ payload: { id: 1, name: 'Updated' }, msg: '' })
      expect(result).toEqual(updatedData)
    })
  })

  describe('destroy action', () => {
    it('resets branding to empty object', () => {
      store.$patch({ branding: { id: 1, name: 'Motadata' } })
      store.destroy()
      expect(store.branding).toEqual({})
    })
  })
})
