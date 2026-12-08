import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
  },
}))

import api from '@api'
import { terminateSessionApi } from '../user-sessions-api.js'

describe('user-sessions-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('terminateSessionApi', () => {
    it('calls GET with the correct URL', async () => {
      api.get.mockResolvedValueOnce({})
      await terminateSessionApi(42, '192.168.1.1', 'sess-abc')
      expect(api.get).toHaveBeenCalledWith(
        '/technician/terminate/session/42',
        expect.objectContaining({
          params: { ipAddress: '192.168.1.1', sessionId: 'sess-abc' },
        })
      )
    })

    it('passes ipAddress and sessionId as query params', async () => {
      api.get.mockResolvedValueOnce({})
      await terminateSessionApi(7, '10.0.0.1', 'tok-xyz')
      const [, config] = api.get.mock.calls[0]
      expect(config.params.ipAddress).toBe('10.0.0.1')
      expect(config.params.sessionId).toBe('tok-xyz')
    })

    it('returns the API response', async () => {
      api.get.mockResolvedValueOnce({ success: true })
      const result = await terminateSessionApi(1, '127.0.0.1', 's1')
      expect(result).toEqual({ success: true })
    })

    it('propagates errors from the API', async () => {
      api.get.mockRejectedValueOnce(new Error('Network Error'))
      await expect(terminateSessionApi(1, '127.0.0.1', 's1')).rejects.toThrow('Network Error')
    })
  })
})
