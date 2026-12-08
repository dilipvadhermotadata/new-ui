import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'generated-guid'),
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import api from '@api'
import { generateId } from '@/utils/id'
import {
  getAssetCiUniqeIdentifiersApi,
  createAssetCiUniqeIdentifierApi,
  removeAssetCiUniqeIdentifireApi,
  updateAssetCiUniqeIdentifierApi,
  getUniqeIdentifierSupportDataApi,
  bulkUpdateUniqueIdentifierApi,
} from '../asset-ci-unique-idetifier-api'

describe('asset-ci-unique-idetifier-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAssetCiUniqeIdentifiersApi', () => {
    it('builds the url from module name and parent id (no leading slash)', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetCiUniqeIdentifiersApi('asset', 3, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'asset/3/unique-indentifier/search/byqual',
        {},
        expect.any(Object)
      )
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetCiUniqeIdentifiersApi('asset', 3, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetCiUniqeIdentifiersApi('asset', 3, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps objOrder onto order and stamps a generated guid', async () => {
      api.post.mockResolvedValue({
        objectList: [{ id: 1, objOrder: 5, uniqueIdentifierFields: ['serial'] }],
        totalCount: 1,
      })
      const result = await getAssetCiUniqeIdentifiersApi('asset', 3, 10, 0)
      expect(result.items).toEqual([
        {
          guid: 'generated-guid',
          id: 1,
          order: 5,
          uniqueIdentifierFields: ['serial'],
        },
      ])
      expect(generateId).toHaveBeenCalledTimes(1)
    })

    it('drops fields outside the transform whitelist', async () => {
      api.post.mockResolvedValue({
        objectList: [{ id: 1, objOrder: 1, extraneous: 'drop-me' }],
        totalCount: 1,
      })
      const result = await getAssetCiUniqeIdentifiersApi('asset', 3, 10, 0)
      expect(result.items[0]).not.toHaveProperty('extraneous')
      expect(result.items[0]).not.toHaveProperty('objOrder')
    })

    it('returns the total from totalCount', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 9 })
      const result = await getAssetCiUniqeIdentifiersApi('asset', 3, 10, 0)
      expect(result.total).toBe(9)
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getAssetCiUniqeIdentifiersApi('asset', 3, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getAssetCiUniqeIdentifiersApi('asset', 3, 10, 0)).rejects.toThrow(
        'search failed'
      )
    })
  })

  describe('createAssetCiUniqeIdentifierApi', () => {
    it('posts only the uniqueIdentifierFields to the parent scoped url', async () => {
      api.post.mockResolvedValue({})
      await createAssetCiUniqeIdentifierApi('asset', 3, {
        id: 99,
        uniqueIdentifierFields: ['serial'],
        extraneous: 'drop-me',
      })
      expect(api.post).toHaveBeenCalledWith(
        'asset/3/unique-indentifier',
        { uniqueIdentifierFields: ['serial'] },
        { message: 'added_successfully' }
      )
    })

    it('transforms the response into the client shape', async () => {
      api.post.mockResolvedValue({ id: 7, objOrder: 2, uniqueIdentifierFields: ['name'] })
      await expect(
        createAssetCiUniqeIdentifierApi('asset', 3, { uniqueIdentifierFields: [] })
      ).resolves.toEqual({
        guid: 'generated-guid',
        id: 7,
        order: 2,
        uniqueIdentifierFields: ['name'],
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(
        createAssetCiUniqeIdentifierApi('asset', 3, { uniqueIdentifierFields: [] })
      ).rejects.toThrow('create failed')
    })
  })

  describe('removeAssetCiUniqeIdentifireApi', () => {
    it('deletes by id on the unscoped url', async () => {
      api.delete.mockResolvedValue({})
      await removeAssetCiUniqeIdentifireApi({ id: 4 })
      expect(api.delete).toHaveBeenCalledWith('unique-indentifier/4', {
        message: 'removed_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('remove failed'))
      await expect(removeAssetCiUniqeIdentifireApi({ id: 4 })).rejects.toThrow('remove failed')
    })
  })

  describe('updateAssetCiUniqeIdentifierApi', () => {
    it('patches by id sending only uniqueIdentifierFields', async () => {
      api.patch.mockResolvedValue({})
      await updateAssetCiUniqeIdentifierApi({
        id: 6,
        uniqueIdentifierFields: ['mac'],
        order: 3,
      })
      expect(api.patch).toHaveBeenCalledWith(
        'unique-indentifier/6',
        { uniqueIdentifierFields: ['mac'] },
        { message: 'updated_successfully' }
      )
    })

    it('does not send the order in the update payload', async () => {
      api.patch.mockResolvedValue({})
      await updateAssetCiUniqeIdentifierApi({ id: 6, order: 3, uniqueIdentifierFields: [] })
      expect(api.patch.mock.calls[0][1]).not.toHaveProperty('order')
      expect(api.patch.mock.calls[0][1]).not.toHaveProperty('objOrder')
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 6, objOrder: 1, uniqueIdentifierFields: ['mac'] })
      await expect(
        updateAssetCiUniqeIdentifierApi({ id: 6, uniqueIdentifierFields: [] })
      ).resolves.toEqual({
        guid: 'generated-guid',
        id: 6,
        order: 1,
        uniqueIdentifierFields: ['mac'],
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(
        updateAssetCiUniqeIdentifierApi({ id: 6, uniqueIdentifierFields: [] })
      ).rejects.toThrow('update failed')
    })
  })

  describe('getUniqeIdentifierSupportDataApi', () => {
    it('gets the supported data url', async () => {
      api.get.mockResolvedValue({})
      await getUniqeIdentifierSupportDataApi()
      expect(api.get).toHaveBeenCalledWith('unique-indentifier/supportedData')
    })

    it('returns the raw response', async () => {
      api.get.mockResolvedValue({ fields: ['serial'] })
      await expect(getUniqeIdentifierSupportDataApi()).resolves.toEqual({ fields: ['serial'] })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getUniqeIdentifierSupportDataApi()).rejects.toThrow('fetch failed')
    })
  })

  describe('bulkUpdateUniqueIdentifierApi', () => {
    it('patches an id-keyed map of objOrder taken from each item order', async () => {
      api.patch.mockResolvedValue({})
      await bulkUpdateUniqueIdentifierApi([
        { id: 10, order: 1 },
        { id: 20, order: 2 },
      ])
      expect(api.patch).toHaveBeenCalledWith(
        '/unique-indentifier/bulk/update',
        { 10: { objOrder: 1 }, 20: { objOrder: 2 } },
        { message: 'saved_successfully' }
      )
    })

    it('sends an empty map for an empty list', async () => {
      api.patch.mockResolvedValue({})
      await bulkUpdateUniqueIdentifierApi([])
      expect(api.patch.mock.calls[0][1]).toEqual({})
    })

    it('keeps the last entry when ids repeat', async () => {
      api.patch.mockResolvedValue({})
      await bulkUpdateUniqueIdentifierApi([
        { id: 10, order: 1 },
        { id: 10, order: 5 },
      ])
      expect(api.patch.mock.calls[0][1]).toEqual({ 10: { objOrder: 5 } })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('bulk update failed'))
      await expect(bulkUpdateUniqueIdentifierApi([])).rejects.toThrow('bulk update failed')
    })
  })
})
