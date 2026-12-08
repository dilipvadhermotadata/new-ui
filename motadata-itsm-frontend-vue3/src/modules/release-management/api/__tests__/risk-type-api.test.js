import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/release-risk-type', () => ({
  transformRiskType: vi.fn((d) => ({ ...d, _client: true })),
  transformRiskTypeForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

vi.mock('@/data/qualification', () => ({
  buildNameFilterQuery: vi.fn((name) => ({ field: 'name', val: name })),
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
}))

vi.mock('lodash/sortBy', () => ({
  default: vi.fn((arr) => arr),
}))

import Api from '@/api'
import {
  getRiskTypesApi,
  createRiskTypeApi,
  removeRiskTypeApi,
  updateRiskTypeApi,
} from '../risk-type-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('api/risk-type-api.js', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getRiskTypesApi', () => {
    it('POSTs to /release/risktype/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({})
      expect(Api.post).toHaveBeenCalledWith(
        '/release/risktype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends size and offset as query params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({}, 50, 10)
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.size).toBe(50)
      expect(opts.params.offset).toBe(10)
    })

    it('defaults size to 1000 when pageSize is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({}, undefined, 0)
      expect(Api.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('defaults offset to 0 when not provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({})
      expect(Api.post.mock.calls[0][2].params.offset).toBe(0)
    })

    it('includes qualDetails when filter.name is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({ name: 'High' })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('includes qualDetails when filter.selectedName is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({ selectedName: 'Low' })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('includes qualDetails when filter.quals is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({ quals: [{ field: 'x', val: 1 }] })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('omits qualDetails when filter has no name/selectedName/quals', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({})
      expect(Api.post.mock.calls[0][1].qualDetails).toBeUndefined()
    })

    it('returns transformed items and total', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getRiskTypesApi({})
      expect(result.items[0]._client).toBe(true)
      expect(result.total).toBe(1)
    })

    it('handles empty objectList gracefully', async () => {
      Api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getRiskTypesApi({})
      expect(result.items).toHaveLength(0)
    })
  })

  describe('createRiskTypeApi', () => {
    it('POSTs to /release/risktype with server-transformed payload', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createRiskTypeApi({ name: 'High' })
      expect(Api.post).toHaveBeenCalledWith(
        '/release/risktype',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns a client-transformed risk type', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createRiskTypeApi({ name: 'High' })
      expect(result._client).toBe(true)
    })
  })

  describe('removeRiskTypeApi', () => {
    it('DELETEs /release/risktype/{id}', async () => {
      Api.delete.mockResolvedValueOnce({})
      await removeRiskTypeApi({ id: 5 })
      expect(Api.delete).toHaveBeenCalledWith('/release/risktype/5', expect.any(Object))
    })
  })

  describe('updateRiskTypeApi', () => {
    it('PATCHes /release/risktype/{id} with server-transformed payload', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      await updateRiskTypeApi({ id: 3, name: 'Medium' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/release/risktype/3',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })

    it('returns a client-transformed risk type', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await updateRiskTypeApi({ id: 3 })
      expect(result._client).toBe(true)
    })
  })
})
