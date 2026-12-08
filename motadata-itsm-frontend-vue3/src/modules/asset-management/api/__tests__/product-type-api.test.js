import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, source) => ({
    field,
    op,
    value,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))
vi.mock('@/data/product-type', () => ({
  transformProductType: vi.fn((d) => ({ ...d, _transformed: true })),
  transformProductTypeForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformProductType } from '@/data/product-type'
import {
  getProductTypesApi,
  createProductTypeApi,
  updateProductTypeApi,
  deleteProductTypeApi,
} from '../product-type-api'

describe('product-type-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getProductTypesApi', () => {
    it('posts to the product type search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductTypesApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/producttype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('leaves qualDetails undefined when no filter is active', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductTypesApi({}, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds a contains qualification for the name filter', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductTypesApi({ name: 'laptop' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'laptop',
        'string',
        'db'
      )
      expect(api.post.mock.calls[0][1].qualDetails).toEqual({
        flat: [{ field: 'name', op: 'contains', value: 'laptop', type: 'string', source: 'db' }],
      })
    })

    it('builds a disabled-equals-false qualification for the enabled filter', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductTypesApi({ enabled: true }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        false,
        'boolean',
        'db'
      )
    })

    it('combines both filters in order', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductTypesApi({ name: 'laptop', enabled: true }, 10, 0)
      expect(buildFlatQualificationStructure.mock.calls[0][0]).toHaveLength(2)
      expect(buildFlatQualificationStructure.mock.calls[0][0][0].field).toBe('name')
      expect(buildFlatQualificationStructure.mock.calls[0][0][1].field).toBe('disabled')
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductTypesApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProductTypesApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getProductTypesApi({}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _transformed: true }], total: 1 })
      expect(transformProductType).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getProductTypesApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getProductTypesApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createProductTypeApi', () => {
    it('posts the server payload with the added message key', async () => {
      api.post.mockResolvedValue({})
      await createProductTypeApi({ name: 'monitor' })
      expect(api.post).toHaveBeenCalledWith(
        '/producttype',
        { name: 'monitor', _server: true },
        { message: 'added_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 4 })
      await expect(createProductTypeApi({})).resolves.toEqual({
        id: 4,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createProductTypeApi({})).rejects.toThrow('create failed')
    })
  })

  describe('updateProductTypeApi', () => {
    it('patches by id with the server payload and updated message key', async () => {
      api.patch.mockResolvedValue({})
      await updateProductTypeApi({ id: 6, name: 'monitor' })
      expect(api.patch).toHaveBeenCalledWith(
        '/producttype/6',
        { id: 6, name: 'monitor', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 6 })
      await expect(updateProductTypeApi({ id: 6 })).resolves.toEqual({
        id: 6,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateProductTypeApi({ id: 6 })).rejects.toThrow('update failed')
    })
  })

  describe('deleteProductTypeApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteProductTypeApi(9)
      expect(api.delete).toHaveBeenCalledWith('/producttype/9', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteProductTypeApi(9)).rejects.toThrow('delete failed')
    })
  })
})
