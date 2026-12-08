import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/priority', () => ({
  transformPriorityMatrix: vi.fn((d) => ({ ...d, _client: true })),
  transformPriorityMatrixForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import Api from '@api'
import { getPriorityMatrixsApi, updatePriorityMatrixApi } from '../request-management-api'

describe('request-management-api.js', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getPriorityMatrixsApi', () => {
    it('GETs prioritymatrix endpoint', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await getPriorityMatrixsApi()
      expect(Api.get).toHaveBeenCalledWith('prioritymatrix', expect.any(Object))
    })

    it('sends offset=0 and size=1000 as params', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await getPriorityMatrixsApi()
      const opts = Api.get.mock.calls[0][1]
      expect(opts.params.offset).toBe(0)
      expect(opts.params.size).toBe(1000)
    })

    it('returns client-transformed items', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }] })
      const result = await getPriorityMatrixsApi()
      expect(result[0]._client).toBe(true)
    })

    it('handles null objectList', async () => {
      Api.get.mockResolvedValueOnce({ objectList: null })
      const result = await getPriorityMatrixsApi()
      expect(result).toHaveLength(0)
    })
  })

  describe('updatePriorityMatrixApi', () => {
    it('PATCHes prioritymatrix/{id}', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      await updatePriorityMatrixApi({ priorityId: 2 }, 5)
      expect(Api.patch).toHaveBeenCalledWith(
        'prioritymatrix/5',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns client-transformed matrix item', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      const result = await updatePriorityMatrixApi({ priorityId: 2 }, 5)
      expect(result._client).toBe(true)
    })
  })
})
