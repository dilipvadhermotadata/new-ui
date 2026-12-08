import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}))

vi.mock('@data/attachment', () => ({
  transformAttachment: vi.fn((a) => a),
  buildImageUrlFromRefFileName: vi.fn((name) => `/api/download/${name}`),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('moment', () => {
  const momentFn = () => ({ unix: () => 1234567890 })
  return { default: momentFn }
})

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

import api from '@api'
import { isPortalLogin } from '@utils/auth'

describe('branding/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isPortalLogin.mockReturnValue(false)
  })

  describe('getBrandingApi', () => {
    it('calls /branding endpoint for non-portal users', async () => {
      api.get.mockResolvedValueOnce({ id: 1, name: 'Test' })
      const { getBrandingApi } = await import('../api.js')
      await getBrandingApi()
      expect(api.get).toHaveBeenCalledWith(expect.stringContaining('branding'), expect.any(Object))
    })

    it('calls public/branding endpoint for portal users', async () => {
      isPortalLogin.mockReturnValue(true)
      api.get.mockResolvedValueOnce({ id: 1, name: 'Test' })
      const { getBrandingApi } = await import('../api.js')
      await getBrandingApi()
      expect(api.get).toHaveBeenCalledWith(expect.stringContaining('branding'), expect.any(Object))
    })

    it('passes notify: false option', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      const { getBrandingApi } = await import('../api.js')
      await getBrandingApi()
      expect(api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ notify: false })
      )
    })

    it('transforms the response data', async () => {
      api.get.mockResolvedValueOnce({
        id: 1,
        name: 'Motadata',
        themeColorPalette: JSON.stringify({ primary: '#000' }),
      })
      const { getBrandingApi } = await import('../api.js')
      const result = await getBrandingApi()
      expect(result).toHaveProperty('id', 1)
      expect(result).toHaveProperty('name', 'Motadata')
      expect(result).toHaveProperty('themeColorPalette')
    })

    it('handles branding with logo', async () => {
      api.get.mockResolvedValueOnce({
        id: 1,
        logo: { id: 10, refFileName: 'logo.png' },
      })
      const { getBrandingApi } = await import('../api.js')
      const result = await getBrandingApi()
      expect(result.logo).toBeDefined()
      expect(result.logoSrc).toBe('/api/public/download/logo?v=logo.png')
    })

    it('handles branding without logo', async () => {
      api.get.mockResolvedValueOnce({ id: 1, logo: null })
      const { getBrandingApi } = await import('../api.js')
      const result = await getBrandingApi()
      expect(result.logo).toBeUndefined()
      expect(result.logoSrc).toBeUndefined()
    })

    it('parses themeColorPalette as JSON', async () => {
      const palette = { primary: '#099dd9', secondary: '#eee' }
      api.get.mockResolvedValueOnce({
        id: 1,
        themeColorPalette: JSON.stringify(palette),
      })
      const { getBrandingApi } = await import('../api.js')
      const result = await getBrandingApi()
      expect(result.themeColorPalette).toEqual(palette)
    })

    it('sets empty string for themeColorPalette when absent', async () => {
      api.get.mockResolvedValueOnce({ id: 1, themeColorPalette: null })
      const { getBrandingApi } = await import('../api.js')
      const result = await getBrandingApi()
      expect(result.themeColorPalette).toBe('')
    })

    it('passes extra params to the API', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      const { getBrandingApi } = await import('../api.js')
      await getBrandingApi({ mspId: 5 })
      expect(api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: { mspId: 5 } })
      )
    })
  })

  describe('updateBrandingApi', () => {
    it('calls PATCH /branding endpoint', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, name: 'Updated' })
      const { updateBrandingApi } = await import('../api.js')
      await updateBrandingApi({
        payload: {
          id: 1,
          name: 'Updated',
          helpViewType: 'url',
          helpViewUrlLink: '',
          helpViewAttachment: [],
          helpViewTypeForTechnician: 'url',
          helpViewUrlLinkForTechnician: '',
          helpViewAttachmentForTechnician: [],
        },
        msg: 'Branding',
      })
      expect(api.patch).toHaveBeenCalledWith('/branding', expect.any(Object), expect.any(Object))
    })

    it('transforms response data', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, name: 'New Name' })
      const { updateBrandingApi } = await import('../api.js')
      const result = await updateBrandingApi({
        payload: {
          id: 1,
          name: 'New Name',
          helpViewType: 'url',
          helpViewUrlLink: '',
          helpViewAttachment: [],
          helpViewTypeForTechnician: 'url',
          helpViewUrlLinkForTechnician: '',
          helpViewAttachmentForTechnician: [],
        },
        msg: 'Branding',
      })
      expect(result).toHaveProperty('id', 1)
      expect(result).toHaveProperty('name', 'New Name')
    })
  })
})
