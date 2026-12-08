import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/sso-config', () => ({
  transformSsoConfig: vi.fn((data) => data),
  transformVuexSsoConfig: vi.fn((data) => data),
  transformSsoConfigForServer: vi.fn((data) => data),
}))

import api from '@api'
import { isLoggedIn } from '@utils/auth'
import { transformSsoConfig, transformVuexSsoConfig } from '@data/sso-config'

describe('sso-config/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    api.get.mockResolvedValue({})
    api.patch.mockResolvedValue({})
  })

  describe('getSsoConfigApi', () => {
    it('calls /ssoConfig endpoint when usePublic is false (default)', async () => {
      api.get.mockResolvedValueOnce({ ssoEnabled: false })
      const { getSsoConfigApi } = await import('../api.js')
      await getSsoConfigApi()
      expect(api.get).toHaveBeenCalledWith('/ssoConfig')
    })

    it('calls /myssoconfig when usePublic=true and user is logged in', async () => {
      isLoggedIn.mockReturnValue(true)
      api.get.mockResolvedValueOnce({ ssoEnabled: false })
      const { getSsoConfigApi } = await import('../api.js')
      await getSsoConfigApi(true)
      expect(api.get).toHaveBeenCalledWith('/myssoconfig')
    })

    it('calls /public/ssoconfig/details when usePublic=true and user is not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      api.get.mockResolvedValueOnce({ ssoEnabled: false })
      const { getSsoConfigApi } = await import('../api.js')
      await getSsoConfigApi(true)
      expect(api.get).toHaveBeenCalledWith('/public/ssoconfig/details')
    })

    it('transforms response with transformVuexSsoConfig for public endpoint', async () => {
      isLoggedIn.mockReturnValue(false)
      const rawData = { ssoEnabled: true }
      api.get.mockResolvedValueOnce(rawData)
      transformVuexSsoConfig.mockReturnValueOnce({ ...rawData, transformed: true })
      const { getSsoConfigApi } = await import('../api.js')
      const result = await getSsoConfigApi(true)
      expect(transformVuexSsoConfig).toHaveBeenCalledWith(rawData)
      expect(result.transformed).toBe(true)
    })

    it('transforms response with transformSsoConfig for non-public endpoint', async () => {
      isLoggedIn.mockReturnValue(true)
      const rawData = { ssoEnabled: false }
      api.get.mockResolvedValueOnce(rawData)
      transformSsoConfig.mockReturnValueOnce({ ...rawData, transformed: true })
      const { getSsoConfigApi } = await import('../api.js')
      const result = await getSsoConfigApi(true)
      expect(transformSsoConfig).toHaveBeenCalledWith(rawData)
      expect(result.transformed).toBe(true)
    })

    it('transforms response with transformSsoConfig for admin endpoint', async () => {
      const rawData = { ssoEnabled: false }
      api.get.mockResolvedValueOnce(rawData)
      transformSsoConfig.mockReturnValueOnce({ ssoEnabled: false, isAdmin: true })
      const { getSsoConfigApi } = await import('../api.js')
      await getSsoConfigApi(false)
      expect(transformSsoConfig).toHaveBeenCalledWith(rawData)
    })
  })

  describe('updateSsoConfigApi', () => {
    it('calls PATCH /ssoConfig endpoint', async () => {
      api.patch.mockResolvedValueOnce({ ssoEnabled: true })
      const { updateSsoConfigApi } = await import('../api.js')
      await updateSsoConfigApi({ ssoEnabled: true })
      expect(api.patch).toHaveBeenCalledWith('/ssoConfig', expect.any(Object), expect.any(Object))
    })

    it('includes success message in PATCH options', async () => {
      api.patch.mockResolvedValueOnce({})
      const { updateSsoConfigApi } = await import('../api.js')
      await updateSsoConfigApi({})
      expect(api.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response with transformSsoConfig', async () => {
      api.patch.mockResolvedValueOnce({ ssoEnabled: true })
      transformSsoConfig.mockReturnValueOnce({ ssoEnabled: true, patched: true })
      const { updateSsoConfigApi } = await import('../api.js')
      const result = await updateSsoConfigApi({ ssoEnabled: true })
      expect(transformSsoConfig).toHaveBeenCalled()
      expect(result.patched).toBe(true)
    })
  })
})
