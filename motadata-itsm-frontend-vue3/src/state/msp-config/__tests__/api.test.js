import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
  },
}))

import api from '@api'

describe('msp-config/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue({})
  })

  describe('getMspApi', () => {
    it('calls GET /mspconfiguration endpoint', async () => {
      api.get.mockResolvedValueOnce({ enableMsp: false })
      const { getMspApi } = await import('../api.js')
      await getMspApi()
      expect(api.get).toHaveBeenCalledWith('/mspconfiguration')
    })

    it('returns the response data', async () => {
      const mockData = { enableMsp: true, someConfig: 'value' }
      api.get.mockResolvedValueOnce(mockData)
      const { getMspApi } = await import('../api.js')
      const result = await getMspApi()
      expect(result).toEqual(mockData)
    })

    it('returns data with enableMsp false', async () => {
      api.get.mockResolvedValueOnce({ enableMsp: false })
      const { getMspApi } = await import('../api.js')
      const result = await getMspApi()
      expect(result.enableMsp).toBe(false)
    })
  })
})
