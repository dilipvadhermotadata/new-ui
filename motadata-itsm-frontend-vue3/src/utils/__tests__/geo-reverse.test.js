import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/modules/asset/asset-api.js', () => ({
  getGeolocationNameApi: vi.fn(),
}))

import { isUnknown, reverseGeocode } from '@utils/geo-reverse'
import { getGeolocationNameApi } from '@/modules/asset/asset-api.js'

describe('geo-reverse', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('isUnknown', () => {
    it('is true for empty, null and undefined names', () => {
      expect(isUnknown('')).toBe(true)
      expect(isUnknown(null)).toBe(true)
      expect(isUnknown(undefined)).toBe(true)
    })

    it('is true for "unknown" regardless of case and surrounding whitespace', () => {
      expect(isUnknown('unknown')).toBe(true)
      expect(isUnknown('Unknown')).toBe(true)
      expect(isUnknown('  UNKNOWN  ')).toBe(true)
    })

    it('is false for a real place name', () => {
      expect(isUnknown('New York')).toBe(false)
    })
  })

  describe('reverseGeocode', () => {
    it('resolves the server-provided name from the main-server endpoint', async () => {
      getGeolocationNameApi.mockResolvedValue('Paris, France')
      const name = await reverseGeocode(48.85, 2.35)
      expect(getGeolocationNameApi).toHaveBeenCalledWith(48.85, 2.35)
      expect(name).toBe('Paris, France')
    })

    it('returns an empty string when the server returns nothing', async () => {
      getGeolocationNameApi.mockResolvedValue(undefined)
      expect(await reverseGeocode(1, 2)).toBe('')
    })

    it('swallows API errors and returns an empty string', async () => {
      getGeolocationNameApi.mockRejectedValue(new Error('network down'))
      expect(await reverseGeocode(1, 2)).toBe('')
    })
  })
})
