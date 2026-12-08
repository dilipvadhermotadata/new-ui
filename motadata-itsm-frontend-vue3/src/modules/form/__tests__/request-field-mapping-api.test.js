import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const { mockGetRootTranslator, mockGetRootPluaralTranslator } = vi.hoisted(() => ({
  mockGetRootTranslator: vi.fn(() => (key) => key),
  mockGetRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: mockGetRootTranslator,
  getRootPluaralTranslator: mockGetRootPluaralTranslator,
}))

import { getFieldMappingApi, updateFieldMappingApi } from '../request-field-mapping-api'

describe('request-field-mapping-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getFieldMappingApi', () => {
    it('GETs /fieldmapping/{source}/{destination} with params', async () => {
      mockApi.get.mockResolvedValue({})
      await getFieldMappingApi('user', 'requester', { extra: 'x' })
      expect(mockApi.get).toHaveBeenCalledWith('/fieldmapping/user/requester', {
        params: { extra: 'x' },
      })
    })

    it('defaults additionalUrlParams to empty object', async () => {
      mockApi.get.mockResolvedValue({})
      await getFieldMappingApi('user', 'requester')
      expect(mockApi.get.mock.calls[0][1]).toEqual({ params: {} })
    })
  })

  describe('updateFieldMappingApi', () => {
    it('PATCHes /fieldmapping/{id} with notify true by default', async () => {
      mockApi.patch.mockResolvedValue({})
      await updateFieldMappingApi({ id: 5, mappings: [] })
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/fieldmapping/5',
        { id: 5, mappings: [] },
        expect.objectContaining({ notify: true, message: expect.any(String) })
      )
    })

    it('respects showMessage=false', async () => {
      mockApi.patch.mockResolvedValue({})
      await updateFieldMappingApi({ id: 5 }, false)
      expect(mockApi.patch.mock.calls[0][2].notify).toBe(false)
    })
  })
})
