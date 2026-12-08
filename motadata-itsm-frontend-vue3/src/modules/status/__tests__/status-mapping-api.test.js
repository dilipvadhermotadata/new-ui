import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, args) =>
    args ? `${key}:${JSON.stringify(args)}` : key
  ),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

import {
  getAssetCiStatusMappingApi,
  createAssetCiStatusMappingApi,
  removeAssetCiStatusMappingApi,
  updateAssetCiStatusMappingApi,
} from '../status-mapping-api'

describe('status-mapping-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAssetCiStatusMappingApi', () => {
    it('POSTs to "/{module}/statusmapping/search/byqual" with offset/size params and notify=false', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetCiStatusMappingApi('asset', 50, 10)

      const [url, body, options] = Api.post.mock.calls[0]
      expect(url).toBe('/asset/statusmapping/search/byqual')
      expect(body).toEqual({})
      expect(options.params).toEqual({ offset: 10, size: 50 })
      expect(options.notify).toBe(false)
    })

    it('defaults offset to 0 when not provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetCiStatusMappingApi('asset', 100)

      const [, , options] = Api.post.mock.calls[0]
      expect(options.params.offset).toBe(0)
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetCiStatusMappingApi('asset')

      const [, , options] = Api.post.mock.calls[0]
      expect(options.params.size).toBe(1000)
    })

    it('honors limit=0 by sending size=0 (since limit is not undefined)', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetCiStatusMappingApi('asset', 0)

      const [, , options] = Api.post.mock.calls[0]
      expect(options.params.size).toBe(0)
    })

    it('maps each objectList row through the mapping transform', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [
          { id: 1, assetStatusId: 11, ciStatusId: 21, deleteableOob: true },
          { id: 2, assetStatusId: 12, ciStatusId: 22, deleteableOob: false },
        ],
        totalCount: 2,
      })

      const result = await getAssetCiStatusMappingApi('asset', 50, 0)

      expect(result.total).toBe(2)
      expect(result.items).toHaveLength(2)
      expect(result.items[0]).toEqual({
        guid: 'mock-guid',
        id: 1,
        assetStatusId: 11,
        ciStatusId: 21,
        canDelete: true,
      })
      expect(result.items[1].canDelete).toBe(false)
    })

    it('treats a missing objectList as an empty array', async () => {
      Api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getAssetCiStatusMappingApi('asset', 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('createAssetCiStatusMappingApi', () => {
    it('POSTs to "asset-ci/statusmapping" with module-tagged payload and added message', async () => {
      Api.post.mockResolvedValueOnce({
        id: 5,
        assetStatusId: 11,
        ciStatusId: 21,
        deleteableOob: true,
      })

      await createAssetCiStatusMappingApi('asset', { assetStatusId: 11, ciStatusId: 21 })

      const [url, body, options] = Api.post.mock.calls[0]
      expect(url).toBe('asset-ci/statusmapping')
      expect(body).toEqual({ model: 'asset', assetStatusId: 11, ciStatusId: 21 })
      expect(options.message).toContain('added_successfully')
    })

    it('runs the response through the mapping transform', async () => {
      Api.post.mockResolvedValueOnce({
        id: 5,
        assetStatusId: 11,
        ciStatusId: 21,
        deleteableOob: true,
      })

      const result = await createAssetCiStatusMappingApi('cmdb', {
        assetStatusId: 11,
        ciStatusId: 21,
      })
      expect(result).toEqual({
        guid: 'mock-guid',
        id: 5,
        assetStatusId: 11,
        ciStatusId: 21,
        canDelete: true,
      })
    })
  })

  describe('removeAssetCiStatusMappingApi', () => {
    it('DELETEs "asset-ci/statusmapping/{id}" with removed message', async () => {
      Api.delete.mockResolvedValueOnce({})
      await removeAssetCiStatusMappingApi({ id: 99 })

      const [url, options] = Api.delete.mock.calls[0]
      expect(url).toBe('asset-ci/statusmapping/99')
      expect(options.message).toContain('removed_successfully')
    })
  })

  describe('updateAssetCiStatusMappingApi', () => {
    it('PATCHes "asset-ci/statusmapping/{id}" with module-tagged payload and updated message', async () => {
      Api.patch.mockResolvedValueOnce({
        id: 7,
        assetStatusId: 1,
        ciStatusId: 2,
        deleteableOob: false,
      })

      await updateAssetCiStatusMappingApi('asset', {
        id: 7,
        assetStatusId: 1,
        ciStatusId: 2,
      })

      const [url, body, options] = Api.patch.mock.calls[0]
      expect(url).toBe('asset-ci/statusmapping/7')
      expect(body).toEqual({ model: 'asset', assetStatusId: 1, ciStatusId: 2 })
      expect(options.message).toContain('updated_successfully')
    })

    it('runs the response through the mapping transform', async () => {
      Api.patch.mockResolvedValueOnce({
        id: 7,
        assetStatusId: 1,
        ciStatusId: 2,
        deleteableOob: false,
      })

      const result = await updateAssetCiStatusMappingApi('asset', {
        id: 7,
        assetStatusId: 1,
        ciStatusId: 2,
      })

      expect(result).toMatchObject({
        guid: 'mock-guid',
        id: 7,
        canDelete: false,
      })
    })
  })
})
