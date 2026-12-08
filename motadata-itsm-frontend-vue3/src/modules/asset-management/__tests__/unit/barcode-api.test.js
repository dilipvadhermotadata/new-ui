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

vi.mock('@data/barcode', () => ({
  transformBarcode: vi.fn((d) => ({ ...d, transformed: true })),
  transformBarcodeForServer: vi.fn((d) => ({ ...d, server: true })),
  transformBarcodeConfigurationForServer: vi.fn((d) => ({ ...d, configServer: true })),
  transformBarcodeConfiguration: vi.fn((d) => ({ ...d, configTransformed: true })),
}))

// barcode-api.js imports from '@api' (not '@/api')
import api from '@api'
import {
  getBarcodesApi,
  downloadReprintApi,
  getBarcodeConfigurationApi,
  getBarcodeDetailsByAssetIdsApi,
  createBarcodeConfigurationApi,
} from '../../api/barcode-api'

describe('barcode-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getBarcodesApi', () => {
    it('posts to /barcodeprefixhistory/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getBarcodesApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/barcodeprefixhistory/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('returns mapped items through transformBarcode', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getBarcodesApi({}, 10, 0)
      expect(result.items).toHaveLength(2)
      result.items.forEach((item) => expect(item.transformed).toBe(true))
    })

    it('includes sort_by param when sortedColumn is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getBarcodesApi({}, 10, 0, 'name:asc')
      expect(api.post).toHaveBeenCalledWith(
        '/barcodeprefixhistory/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'name:asc' }),
        })
      )
    })

    it('handles null objectList', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getBarcodesApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('uses defaults when limit/offset not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getBarcodesApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/barcodeprefixhistory/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })
  })

  describe('downloadReprintApi', () => {
    it('posts to /reprint/barcode/:id', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await downloadReprintApi({ id: 5, name: 'test' })
      expect(api.post).toHaveBeenCalledWith(
        '/reprint/barcode/5',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await downloadReprintApi({ id: 5 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('getBarcodeConfigurationApi', () => {
    it('gets /barcodeformatconfig', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      await getBarcodeConfigurationApi()
      expect(api.get).toHaveBeenCalledWith('/barcodeformatconfig')
    })

    it('returns raw response', async () => {
      api.get.mockResolvedValueOnce({ format: 'QR' })
      const result = await getBarcodeConfigurationApi()
      expect(result).toEqual({ format: 'QR' })
    })
  })

  describe('getBarcodeDetailsByAssetIdsApi', () => {
    it('posts to /:moduleName/barcodeDetailsByAssetIds', async () => {
      api.post.mockResolvedValueOnce({ data: [] })
      await getBarcodeDetailsByAssetIdsApi('asset', [1, 2, 3])
      expect(api.post).toHaveBeenCalledWith('/asset/barcodeDetailsByAssetIds', [1, 2, 3])
    })

    it('uses the provided moduleName in the URL', async () => {
      api.post.mockResolvedValueOnce({})
      await getBarcodeDetailsByAssetIdsApi('computer', [10])
      expect(api.post).toHaveBeenCalledWith('/computer/barcodeDetailsByAssetIds', [10])
    })
  })

  describe('createBarcodeConfigurationApi', () => {
    it('patches to /barcodeformatconfig', async () => {
      api.patch.mockResolvedValueOnce({ format: 'QR' })
      await createBarcodeConfigurationApi({ format: 'QR' })
      expect(api.patch).toHaveBeenCalledWith(
        '/barcodeformatconfig',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed config', async () => {
      api.patch.mockResolvedValueOnce({ format: 'QR' })
      const result = await createBarcodeConfigurationApi({ format: 'QR' })
      expect(result.configTransformed).toBe(true)
    })
  })
})
