import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/barcode', () => ({
  transformBarcode: vi.fn((d) => ({ ...d, _barcode: true })),
  transformBarcodeForServer: vi.fn((d) => ({ ...d, _barcodeServer: true })),
  transformBarcodeConfiguration: vi.fn((d) => ({ ...d, _config: true })),
  transformBarcodeConfigurationForServer: vi.fn((d) => ({ ...d, _configServer: true })),
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, source) => ({
    field,
    op,
    value,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { transformBarcode } from '@data/barcode'
import {
  getBarcodesApi,
  downloadReprintApi,
  getBarcodeConfigurationApi,
  getBarcodeDetailsByAssetIdsApi,
  createBarcodeConfigurationApi,
} from '../barcode-api'

describe('barcode-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getBarcodesApi', () => {
    it('posts to the barcode prefix history search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getBarcodesApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/barcodeprefixhistory/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('always sends a qualDetails structure, empty when no name filter', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getBarcodesApi({}, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([])
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: { flat: [] } })
    })

    it('builds a contains qualification for the name filter', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getBarcodesApi({ name: 'PRT' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'PRT',
        'string',
        'db'
      )
      expect(api.post.mock.calls[0][1].qualDetails).toEqual({
        flat: [{ field: 'name', op: 'contains', value: 'PRT', type: 'string', source: 'db' }],
      })
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getBarcodesApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getBarcodesApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('adds sort_by only when a sorted column is given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getBarcodesApi({}, 10, 0, 'name')
      expect(api.post.mock.calls[0][2].params.sort_by).toBe('name')
    })

    it('omits sort_by when no sorted column is given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getBarcodesApi({}, 10, 0)
      expect(api.post.mock.calls[0][2].params).not.toHaveProperty('sort_by')
    })

    it('maps items through transformBarcode and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 4 })
      const result = await getBarcodesApi({}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _barcode: true }], total: 4 })
      expect(transformBarcode).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getBarcodesApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getBarcodesApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('downloadReprintApi', () => {
    it('posts to the reprint url built from the id', async () => {
      api.post.mockResolvedValue({})
      await downloadReprintApi({ id: 12 })
      expect(api.post).toHaveBeenCalledWith(
        '/reprint/barcode/12',
        { id: 12, _barcodeServer: true },
        { message: 'downloaded_success' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 12 })
      await expect(downloadReprintApi({ id: 12 })).resolves.toEqual({
        id: 12,
        _barcode: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('reprint failed'))
      await expect(downloadReprintApi({ id: 12 })).rejects.toThrow('reprint failed')
    })
  })

  describe('getBarcodeConfigurationApi', () => {
    it('gets the barcode format config url', async () => {
      api.get.mockResolvedValue({})
      await getBarcodeConfigurationApi()
      expect(api.get).toHaveBeenCalledWith('/barcodeformatconfig')
    })

    it('returns the raw response without transforming it', async () => {
      api.get.mockResolvedValue({ format: 'CODE128' })
      await expect(getBarcodeConfigurationApi()).resolves.toEqual({ format: 'CODE128' })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getBarcodeConfigurationApi()).rejects.toThrow('fetch failed')
    })
  })

  describe('getBarcodeDetailsByAssetIdsApi', () => {
    it('posts the asset id set to the module scoped url', async () => {
      api.post.mockResolvedValue([])
      await getBarcodeDetailsByAssetIdsApi('asset', [1, 2, 3])
      expect(api.post).toHaveBeenCalledWith('/asset/barcodeDetailsByAssetIds', [1, 2, 3])
    })

    it('returns the raw response', async () => {
      api.post.mockResolvedValue([{ id: 1 }])
      await expect(getBarcodeDetailsByAssetIdsApi('asset', [1])).resolves.toEqual([{ id: 1 }])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('lookup failed'))
      await expect(getBarcodeDetailsByAssetIdsApi('asset', [1])).rejects.toThrow('lookup failed')
    })
  })

  describe('createBarcodeConfigurationApi', () => {
    it('patches the barcode format config with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await createBarcodeConfigurationApi({ format: 'CODE39' })
      expect(api.patch).toHaveBeenCalledWith(
        '/barcodeformatconfig',
        { format: 'CODE39', _configServer: true },
        { message: 'added_successfully' }
      )
    })

    it('transforms the response with the configuration transform', async () => {
      api.patch.mockResolvedValue({ format: 'CODE39' })
      await expect(createBarcodeConfigurationApi({})).resolves.toEqual({
        format: 'CODE39',
        _config: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('save failed'))
      await expect(createBarcodeConfigurationApi({})).rejects.toThrow('save failed')
    })
  })
})
