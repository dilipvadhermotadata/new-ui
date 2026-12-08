import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockAxios = vi.hoisted(() => ({
  post: vi.fn(),
}))

vi.mock('axios', () => ({
  default: mockAxios,
}))

import { getLocaleDataApi } from '../locale-api'

describe('locale-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  describe('getLocaleDataApi', () => {
    it('is a function', () => {
      expect(typeof getLocaleDataApi).toBe('function')
    })

    it('calls axios.post with correct URL and module names', async () => {
      mockAxios.post.mockResolvedValue({ data: { hello: 'Hello' } })

      await getLocaleDataApi('en', ['ticket-module'])

      expect(mockAxios.post).toHaveBeenCalledWith(
        '/api/public/frontend/lang/data/en',
        ['ticket-module']
      )
    })

    it('returns response.data on success', async () => {
      mockAxios.post.mockResolvedValue({ data: { hello: 'Hello', bye: 'Bye' } })

      const result = await getLocaleDataApi('en', ['auth-module'])

      expect(result).toEqual({ hello: 'Hello', bye: 'Bye' })
    })

    it('uses the provided locale in the URL', async () => {
      mockAxios.post.mockResolvedValue({ data: {} })

      await getLocaleDataApi('fr', ['test-module'])

      expect(mockAxios.post).toHaveBeenCalledWith(
        '/api/public/frontend/lang/data/fr',
        ['test-module']
      )
    })

    it('passes empty array as default moduleNames', async () => {
      mockAxios.post.mockResolvedValue({ data: {} })

      await getLocaleDataApi('en')

      expect(mockAxios.post).toHaveBeenCalledWith(
        '/api/public/frontend/lang/data/en',
        []
      )
    })

    it('throws and logs error when API call fails', async () => {
      const error = new Error('Network error')
      mockAxios.post.mockRejectedValue(error)

      await expect(getLocaleDataApi('en', ['mod'])).rejects.toThrow(
        'Network error'
      )
      expect(console.error).toHaveBeenCalled()
    })

    it('passes multiple module names', async () => {
      mockAxios.post.mockResolvedValue({ data: {} })

      await getLocaleDataApi('en', ['auth-module', 'ticket-module', 'asset-module'])

      expect(mockAxios.post).toHaveBeenCalledWith(
        '/api/public/frontend/lang/data/en',
        ['auth-module', 'ticket-module', 'asset-module']
      )
    })
  })
})
