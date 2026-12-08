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

describe('field-mapping/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue([])
  })

  describe('getFieldMappingApi', () => {
    it('calls GET /fieldmapping/user/{moduleName} endpoint', async () => {
      api.get.mockResolvedValueOnce([{ id: 1 }])
      const { getFieldMappingApi } = await import('../api.js')
      await getFieldMappingApi('request')
      expect(api.get).toHaveBeenCalledWith('/fieldmapping/user/request', expect.any(Object))
    })

    it('calls correct endpoint for different modules', async () => {
      api.get.mockResolvedValueOnce([])
      const { getFieldMappingApi } = await import('../api.js')
      await getFieldMappingApi('problem')
      expect(api.get).toHaveBeenCalledWith('/fieldmapping/user/problem', expect.any(Object))
    })

    it('passes additionalUrlParams as query params', async () => {
      api.get.mockResolvedValueOnce([])
      const { getFieldMappingApi } = await import('../api.js')
      await getFieldMappingApi('request', { groupId: 5 })
      expect(api.get).toHaveBeenCalledWith(
        '/fieldmapping/user/request',
        expect.objectContaining({ params: { groupId: 5 } })
      )
    })

    it('uses empty params when additionalUrlParams not provided', async () => {
      api.get.mockResolvedValueOnce([])
      const { getFieldMappingApi } = await import('../api.js')
      await getFieldMappingApi('change')
      expect(api.get).toHaveBeenCalledWith(
        '/fieldmapping/user/change',
        expect.objectContaining({ params: {} })
      )
    })

    it('returns the API response data', async () => {
      const mockData = [{ fieldName: 'status', mappedField: 'State' }]
      api.get.mockResolvedValueOnce(mockData)
      const { getFieldMappingApi } = await import('../api.js')
      const result = await getFieldMappingApi('request')
      expect(result).toEqual(mockData)
    })
  })
})
