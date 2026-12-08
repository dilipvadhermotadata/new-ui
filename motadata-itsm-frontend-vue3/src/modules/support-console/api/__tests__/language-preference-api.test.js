import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn() },
}))

let portalLoginValue = false
vi.mock('@utils/auth', () => ({
  isLoggedIn: () => true,
  isPortalLogin: () => portalLoginValue,
}))

import api from '@api'
import { getSupportedLanguagesApi, getEnabledLanguagesApi } from '../language-preference-api'

describe('language-preference-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    portalLoginValue = false
  })

  describe('getSupportedLanguagesApi', () => {
    it('GETs /supported/languages', async () => {
      api.get.mockResolvedValueOnce([])
      await getSupportedLanguagesApi()
      expect(api.get).toHaveBeenCalledWith('/supported/languages')
    })

    it('transforms response to {key, text} pairs', async () => {
      api.get.mockResolvedValueOnce([
        { key: 'en', value: 'English' },
        { key: 'es', value: 'Spanish' },
      ])
      const result = await getSupportedLanguagesApi()
      expect(result).toEqual({
        items: [
          { key: 'en', text: 'English' },
          { key: 'es', text: 'Spanish' },
        ],
      })
    })
  })

  describe('getEnabledLanguagesApi', () => {
    it('GETs /enabled/languages', async () => {
      api.get.mockResolvedValueOnce([])
      await getEnabledLanguagesApi()
      expect(api.get).toHaveBeenCalledWith('/enabled/languages')
    })

    it('GETs /cportal/enabled/languages for a support portal login', async () => {
      portalLoginValue = true
      api.get.mockResolvedValueOnce([])
      await getEnabledLanguagesApi()
      expect(api.get).toHaveBeenCalledWith('/cportal/enabled/languages')
    })
  })
})
