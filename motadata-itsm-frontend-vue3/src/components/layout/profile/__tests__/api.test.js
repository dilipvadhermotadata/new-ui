import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockGet = vi.fn().mockResolvedValue({})
const mockPatch = vi.fn().mockResolvedValue({})

vi.mock('@api', () => ({
  default: {
    get: (...args) => mockGet(...args),
    patch: (...args) => mockPatch(...args),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key, params) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

import { getDelegateApprovalApi, updateDelegateApprovalApi } from '../api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('profile/api', () => {
  beforeEach(() => {
    mockGet.mockClear()
    mockPatch.mockClear()
  })

  describe('getDelegateApprovalApi', () => {
    it('calls GET /user/{refId}/delegateapproval', async () => {
      mockGet.mockResolvedValue({
        enabled: true,
        id: 1,
        userId: 10,
        startTime: 100,
        endTime: 200,
        comment: 'test',
        createdById: 5,
      })
      const result = await getDelegateApprovalApi(42)
      expect(mockGet).toHaveBeenCalledWith('/user/42/delegateapproval')
      expect(result).toEqual({
        id: 1,
        enabled: true,
        userId: 10,
        startTime: 100,
        endTime: 200,
        comment: 'test',
        createdBy: 5,
      })
    })

    it('returns empty object when not enabled', async () => {
      mockGet.mockResolvedValue({ enabled: false })
      const result = await getDelegateApprovalApi(1)
      expect(result).toEqual({})
    })
  })

  describe('updateDelegateApprovalApi', () => {
    it('calls PATCH with server-transformed data when enabled', async () => {
      mockPatch.mockResolvedValue({
        enabled: true,
        id: 1,
        userId: 10,
        startTime: 100,
        endTime: 200,
        comment: 'updated',
        createdById: 5,
      })
      const data = {
        enabled: true,
        userId: 10,
        startTime: 100,
        endTime: 200,
        comment: 'updated',
      }
      const result = await updateDelegateApprovalApi(42, data)
      expect(mockPatch).toHaveBeenCalledWith(
        '/user/42/delegateapproval',
        {
          enabled: true,
          userId: 10,
          startTime: 100,
          endTime: 200,
          comment: 'updated',
        },
        expect.any(Object)
      )
      expect(result.enabled).toBe(true)
    })

    it('sends only enabled field when not enabled', async () => {
      mockPatch.mockResolvedValue({ enabled: false })
      const data = { enabled: false }
      await updateDelegateApprovalApi(42, data)
      expect(mockPatch).toHaveBeenCalledWith(
        '/user/42/delegateapproval',
        { enabled: false },
        expect.any(Object)
      )
    })
  })
})
