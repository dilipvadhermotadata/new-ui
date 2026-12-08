import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}))

vi.mock('@data/guided-tour.js', () => ({
  transformGuidedTour: vi.fn((data) => data),
  transformGuidedTourForServer: vi.fn((data) => data),
}))

import api from '@api'
import { transformGuidedTour, transformGuidedTourForServer } from '@data/guided-tour.js'

describe('guided-tour/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue({})
    api.patch.mockResolvedValue({})
  })

  describe('getGuidedTourApi', () => {
    it('calls GET /tourGuide endpoint', async () => {
      api.get.mockResolvedValueOnce({ setupCompleted: false })
      const { getGuidedTourApi } = await import('../api.js')
      await getGuidedTourApi()
      expect(api.get).toHaveBeenCalledWith('/tourGuide')
    })

    it('transforms response using transformGuidedTour', async () => {
      const rawData = { setupCompleted: true, setupCompletedGuides: ['intro'] }
      api.get.mockResolvedValueOnce(rawData)
      transformGuidedTour.mockReturnValueOnce({ ...rawData, transformed: true })
      const { getGuidedTourApi } = await import('../api.js')
      const result = await getGuidedTourApi()
      expect(transformGuidedTour).toHaveBeenCalledWith(rawData)
      expect(result.transformed).toBe(true)
    })

    it('returns transformed data', async () => {
      api.get.mockResolvedValueOnce({ setupCompleted: false })
      transformGuidedTour.mockReturnValueOnce({ setupCompleted: false })
      const { getGuidedTourApi } = await import('../api.js')
      const result = await getGuidedTourApi()
      expect(result).toHaveProperty('setupCompleted', false)
    })
  })

  describe('updateGuidedTourApi', () => {
    it('calls PATCH /tourGuide endpoint', async () => {
      const payload = { setupCompleted: true }
      api.patch.mockResolvedValueOnce({ setupCompleted: true })
      const { updateGuidedTourApi } = await import('../api.js')
      await updateGuidedTourApi(payload)
      expect(api.patch).toHaveBeenCalledWith(
        '/tourGuide',
        expect.any(Object)
      )
    })

    it('transforms payload for server before sending', async () => {
      const payload = { setupCompleted: true }
      api.patch.mockResolvedValueOnce({ setupCompleted: true })
      transformGuidedTourForServer.mockReturnValueOnce({ setup_completed: true })
      const { updateGuidedTourApi } = await import('../api.js')
      await updateGuidedTourApi(payload)
      expect(transformGuidedTourForServer).toHaveBeenCalledWith(payload)
    })

    it('transforms response using transformGuidedTour', async () => {
      api.patch.mockResolvedValueOnce({ setupCompleted: true })
      transformGuidedTour.mockReturnValueOnce({ setupCompleted: true, transformed: true })
      const { updateGuidedTourApi } = await import('../api.js')
      const result = await updateGuidedTourApi({})
      expect(transformGuidedTour).toHaveBeenCalled()
      expect(result.transformed).toBe(true)
    })
  })
})
