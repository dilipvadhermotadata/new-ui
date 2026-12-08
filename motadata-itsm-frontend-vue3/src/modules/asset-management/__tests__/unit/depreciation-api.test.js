import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
  transformAvailableQualification: vi.fn((d) => d),
  transformBatchQualForServer: vi.fn((q, op) => ({ batch: q, op })),
}))

vi.mock('@/data/depreciation', () => ({
  transformDepreciation: vi.fn((d) => ({ ...d, transformed: true })),
  transformDepreciationForServer: vi.fn((d) => ({ ...d, server: true })),
}))

// depreciation-api.js uses 'import api from @/api' → use @api mock
import api from '@api'
import {
  getProductDepreciationApi,
  createDepreciationApi,
  updateDepreciationApi,
  getDepreciationByDerivationApi,
} from '../../api/depreciation-api'

describe('depreciation-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getProductDepreciationApi', () => {
    it('gets /asset/product/:refId/assetdepreciation/getfirst', async () => {
      api.get.mockResolvedValueOnce({ id: 1, rate: 10 })
      await getProductDepreciationApi(5)
      expect(api.get).toHaveBeenCalledWith(
        '/asset/product/5/assetdepreciation/getfirst',
        expect.objectContaining({ notify: false })
      )
    })

    it('returns transformed result', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      const result = await getProductDepreciationApi(5)
      expect(result.transformed).toBe(true)
    })

    it('returns empty object on error', async () => {
      api.get.mockRejectedValueOnce(new Error('not found'))
      const result = await getProductDepreciationApi(99)
      expect(result).toEqual({})
    })
  })

  describe('createDepreciationApi', () => {
    it('posts to /asset/:moduleName/:refId/assetdepreciation', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createDepreciationApi('computer', 10, { rate: 5 })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/computer/10/assetdepreciation',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createDepreciationApi('computer', 10, { rate: 5 })
      expect(result.transformed).toBe(true)
    })

    it('uses server-transformed data as payload', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createDepreciationApi('computer', 10, { rate: 5 })
      const payload = api.post.mock.calls[0][1]
      expect(payload.server).toBe(true)
    })
  })

  describe('updateDepreciationApi', () => {
    it('patches to /asset/assetdepreciation/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updateDepreciationApi({ id: 3, rate: 8 })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/assetdepreciation/3',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await updateDepreciationApi({ id: 3 })
      expect(result.transformed).toBe(true)
    })

    it('uses server-transformed data as payload', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updateDepreciationApi({ id: 3, rate: 8 })
      const payload = api.patch.mock.calls[0][1]
      expect(payload.server).toBe(true)
    })
  })

  describe('getDepreciationByDerivationApi', () => {
    it('gets /asset/:moduleName/assetdepreciation/byid/:refId/getByDerivation', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      await getDepreciationByDerivationApi('computer', 7, 'product_level')
      expect(api.get).toHaveBeenCalledWith(
        '/asset/computer/assetdepreciation/byid/7/getByDerivation',
        expect.objectContaining({
          params: { derivation: 'product_level' },
          notify: false,
        })
      )
    })

    it('returns transformed result', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      const result = await getDepreciationByDerivationApi('computer', 7, 'product_level')
      expect(result.transformed).toBe(true)
    })
  })
})
