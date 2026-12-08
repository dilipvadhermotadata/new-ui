import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}))

vi.mock('@src/data/preference', () => ({
  transformPreference: vi.fn((data) => data),
  transformPreferenceForServer: vi.fn((data) => data),
  transformTenantPreference: vi.fn((data) => data),
  transformTenantPreferenceForServer: vi.fn((data) => data),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

import api from '@api'
import { isLoggedIn } from '@utils/auth'
import { transformPreference, transformTenantPreference } from '@src/data/preference'

describe('preference/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    api.get.mockResolvedValue({})
    api.patch.mockResolvedValue({})
  })

  describe('getPreferenceApi', () => {
    it('calls GET user/preference endpoint', async () => {
      api.get.mockResolvedValueOnce({ pageSize: 20 })
      const { getPreferenceApi } = await import('../api.js')
      await getPreferenceApi()
      expect(api.get).toHaveBeenCalledWith('/user/preference')
    })

    it('transforms the response using transformPreference', async () => {
      const rawData = { pageSize: 25, theme: 'dark' }
      api.get.mockResolvedValueOnce(rawData)
      transformPreference.mockReturnValueOnce({ pageSize: 25, theme: 'dark', transformed: true })
      const { getPreferenceApi } = await import('../api.js')
      const result = await getPreferenceApi()
      expect(transformPreference).toHaveBeenCalledWith(rawData)
      expect(result.transformed).toBe(true)
    })

    it('returns transformed data', async () => {
      api.get.mockResolvedValueOnce({ theme: 'auto' })
      transformPreference.mockReturnValueOnce({ theme: 'auto' })
      const { getPreferenceApi } = await import('../api.js')
      const result = await getPreferenceApi()
      expect(result).toHaveProperty('theme', 'auto')
    })
  })

  describe('getTenantPreferenceApi', () => {
    it('calls GET /tenantpreference when logged in', async () => {
      api.get.mockResolvedValueOnce({})
      const { getTenantPreferenceApi } = await import('../api.js')
      await getTenantPreferenceApi()
      expect(api.get).toHaveBeenCalledWith('/tenantpreference', expect.any(Object))
    })

    it('calls GET /public/tenantpreference when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      api.get.mockResolvedValueOnce({})
      const { getTenantPreferenceApi } = await import('../api.js')
      await getTenantPreferenceApi()
      expect(api.get).toHaveBeenCalledWith('/public/tenantpreference', expect.any(Object))
    })

    it('transforms response using transformTenantPreference', async () => {
      const rawData = { maxFileSize: { value: 10 } }
      api.get.mockResolvedValueOnce(rawData)
      transformTenantPreference.mockReturnValueOnce(rawData)
      const { getTenantPreferenceApi } = await import('../api.js')
      await getTenantPreferenceApi()
      expect(transformTenantPreference).toHaveBeenCalledWith(rawData)
    })

    it('passes params to the GET request', async () => {
      api.get.mockResolvedValueOnce({})
      const { getTenantPreferenceApi } = await import('../api.js')
      await getTenantPreferenceApi({ page: 1 })
      expect(api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: { page: 1 } })
      )
    })
  })

  describe('updateTenantPreferenceApi', () => {
    it('calls PATCH tenantpreference endpoint', async () => {
      api.patch.mockResolvedValueOnce({})
      const { updateTenantPreferenceApi } = await import('../api.js')
      await updateTenantPreferenceApi({ maxFileSize: { value: 20 } })
      expect(api.patch).toHaveBeenCalledWith(
        'tenantpreference',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('includes success message in PATCH options', async () => {
      api.patch.mockResolvedValueOnce({})
      const { updateTenantPreferenceApi } = await import('../api.js')
      await updateTenantPreferenceApi({})
      expect(api.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('updatePreferenceApi', () => {
    it('drops the success toast when silent', async () => {
      api.patch.mockResolvedValueOnce({})
      const { updatePreferenceApi } = await import('../api.js')
      await updatePreferenceApi({ pageSize: 20 }, { silent: true })
      expect(api.patch).toHaveBeenCalledWith('user/preference', expect.any(Object), undefined)
    })

    it('calls PATCH user/preference endpoint', async () => {
      api.patch.mockResolvedValueOnce({})
      const { updatePreferenceApi } = await import('../api.js')
      await updatePreferenceApi({ pageSize: 20 })
      expect(api.patch).toHaveBeenCalledWith(
        'user/preference',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms response using transformPreference', async () => {
      api.patch.mockResolvedValueOnce({ pageSize: 30 })
      transformPreference.mockReturnValueOnce({ pageSize: 30 })
      const { updatePreferenceApi } = await import('../api.js')
      const result = await updatePreferenceApi({ pageSize: 30 })
      expect(transformPreference).toHaveBeenCalled()
      expect(result).toHaveProperty('pageSize', 30)
    })
  })

  describe('updateAdminTourGuideApi', () => {
    it('saves through the silent preference patch with no toast options', async () => {
      api.patch.mockResolvedValueOnce({ tour: true })
      transformPreference.mockReturnValueOnce({ tour: true })
      const { updateAdminTourGuideApi } = await import('../api.js')
      const result = await updateAdminTourGuideApi({ tour: true })
      expect(api.patch).toHaveBeenCalledWith('user/preference', { tour: true }, undefined)
      expect(result).toEqual({ tour: true })
    })
  })
})
