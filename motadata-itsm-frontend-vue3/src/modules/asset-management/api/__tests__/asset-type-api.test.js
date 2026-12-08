import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
const { tcSpy } = vi.hoisted(() => ({ tcSpy: vi.fn((key) => key) }))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => tcSpy),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
vi.mock('@/data/asset-type', () => ({
  transformAssetType: vi.fn((d) => ({ ...d, _transformed: true })),
  transformAssetTypeForServer: vi.fn((d) => ({ ...d, _server: true })),
}))
vi.mock('@/data/qualification', () => ({
  buildNameFilterQuery: vi.fn((name) => ({ nameQuery: name })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))

import api from '@api'
import { isPortalLogin } from '@/utils/auth'
import { buildNameFilterQuery, buildFlatQualificationStructure } from '@/data/qualification'
import { transformAssetType } from '@/data/asset-type'
import {
  searchAssetTypesApi,
  createAssetTypeApi,
  createAssetTypesApi,
  removeAssetTypeApi,
  updateAssetTypeApi,
  updateAssetTypesApi,
  getAssetTypeApi,
  getAssetTypeConfigInfoApi,
} from '../asset-type-api'

describe('asset-type-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('searchAssetTypesApi', () => {
    it('builds the url from module name and type', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetTypesApi('asset', 'assettype', {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/assettype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends an empty body when no name, selectedName or quals are given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetTypesApi('asset', 'assettype', {}, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({})
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds a name qualification', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetTypesApi('asset', 'assettype', { name: 'laptop' }, 10, 0)
      expect(buildNameFilterQuery).toHaveBeenCalledWith('laptop')
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ nameQuery: 'laptop' }])
    })

    it('builds a selectedName qualification', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetTypesApi('asset', 'assettype', { selectedName: 'server' }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ nameQuery: 'server' }])
    })

    it('spreads caller-supplied quals after the name filters', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetTypesApi('asset', 'assettype', { name: 'a', quals: [{ custom: 1 }] }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([
        { nameQuery: 'a' },
        { custom: 1 },
      ])
    })

    it('builds a qualification from quals alone', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetTypesApi('asset', 'assettype', { quals: [{ custom: 1 }] }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ custom: 1 }])
    })

    it('drops falsy entries from the qualification list', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetTypesApi('asset', 'assettype', { quals: [] }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([])
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetTypesApi('asset', 'assettype', {}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetTypesApi('asset', 'assettype', {}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('merges extra params into the params object', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetTypesApi('asset', 'assettype', {}, 10, 0, { includeDisabled: true })
      expect(api.post.mock.calls[0][2].params).toEqual({
        offset: 0,
        size: 10,
        includeDisabled: true,
      })
    })

    it('sorts by objOrder before transforming', async () => {
      api.post.mockResolvedValue({
        objectList: [
          { id: 'c', objOrder: 3 },
          { id: 'a', objOrder: 1 },
          { id: 'b', objOrder: 2 },
        ],
        totalCount: 3,
      })
      const result = await searchAssetTypesApi('asset', 'assettype', {}, 10, 0)
      expect(result.items.map((i) => i.id)).toEqual(['a', 'b', 'c'])
    })

    it('transforms every item and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1, objOrder: 1 }], totalCount: 7 })
      const result = await searchAssetTypesApi('asset', 'assettype', {}, 10, 0)
      expect(result).toEqual({
        items: [{ id: 1, objOrder: 1, _transformed: true }],
        total: 7,
      })
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await searchAssetTypesApi('asset', 'assettype', {}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(searchAssetTypesApi('asset', 'assettype', {}, 10, 0)).rejects.toThrow(
        'search failed'
      )
    })
  })

  describe('createAssetTypeApi', () => {
    it('posts the server payload to the module and type url', async () => {
      api.post.mockResolvedValue({})
      await createAssetTypeApi('asset', 'assettype', { name: 'laptop' })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/assettype',
        { name: 'laptop', _server: true },
        { message: 'added_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await expect(createAssetTypeApi('asset', 'assettype', {})).resolves.toEqual({
        id: 1,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createAssetTypeApi('asset', 'assettype', {})).rejects.toThrow('create failed')
    })
  })

  describe('createAssetTypesApi', () => {
    it('posts the raw array to the bulk create url', async () => {
      api.post.mockResolvedValue([])
      await createAssetTypesApi('asset', 'assettype', [{ name: 'a' }])
      expect(api.post).toHaveBeenCalledWith('/asset/assettype/bulk/create', [{ name: 'a' }], {
        message: 'added_successfully',
      })
    })

    it('transforms every item of the returned array', async () => {
      api.post.mockResolvedValue([{ id: 1 }, { id: 2 }])
      await expect(createAssetTypesApi('asset', 'assettype', [])).resolves.toEqual([
        { id: 1, _transformed: true },
        { id: 2, _transformed: true },
      ])
      expect(transformAssetType).toHaveBeenNthCalledWith(1, { id: 1 }, 0, [{ id: 1 }, { id: 2 }])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('bulk create failed'))
      await expect(createAssetTypesApi('asset', 'assettype', [])).rejects.toThrow(
        'bulk create failed'
      )
    })
  })

  describe('removeAssetTypeApi', () => {
    it('deletes by id with the removed message key', async () => {
      api.delete.mockResolvedValue({})
      await removeAssetTypeApi('asset', 'assettype', { id: 4 })
      expect(api.delete).toHaveBeenCalledWith('/asset/assettype/4', {
        message: 'removed_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('remove failed'))
      await expect(removeAssetTypeApi('asset', 'assettype', { id: 4 })).rejects.toThrow(
        'remove failed'
      )
    })
  })

  describe('updateAssetTypeApi', () => {
    it('patches by id with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateAssetTypeApi('asset', 'assettype', { id: 5, name: 'x' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/assettype/5',
        { id: 5, name: 'x', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 5 })
      await expect(updateAssetTypeApi('asset', 'assettype', { id: 5 })).resolves.toEqual({
        id: 5,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateAssetTypeApi('asset', 'assettype', { id: 5 })).rejects.toThrow(
        'update failed'
      )
    })
  })

  describe('updateAssetTypesApi', () => {
    it('patches an id-keyed map of name and 1-based objOrder', async () => {
      api.patch.mockResolvedValue({})
      await updateAssetTypesApi('asset', 'assettype', [
        { id: 10, name: 'first' },
        { id: 20, name: 'second' },
      ])
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/assettype/bulk/update',
        {
          10: { name: 'first', objOrder: 1 },
          20: { name: 'second', objOrder: 2 },
        },
        { message: 'updated_successfully' }
      )
    })

    it('sends an empty map for an empty list', async () => {
      api.patch.mockResolvedValue({})
      await updateAssetTypesApi('asset', 'assettype', [])
      expect(api.patch.mock.calls[0][1]).toEqual({})
    })

    it('does not transform the response', async () => {
      api.patch.mockResolvedValue({ ok: true })
      await expect(updateAssetTypesApi('asset', 'assettype', [])).resolves.toEqual({ ok: true })
      expect(transformAssetType).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('bulk update failed'))
      await expect(updateAssetTypesApi('asset', 'assettype', [])).rejects.toThrow(
        'bulk update failed'
      )
    })
  })

  describe('getAssetTypeApi', () => {
    it('gets a single asset type by id', async () => {
      api.get.mockResolvedValue({})
      await getAssetTypeApi('asset', 'assettype', 3)
      expect(api.get).toHaveBeenCalledWith('/asset/assettype/3')
    })

    it('transforms the response', async () => {
      api.get.mockResolvedValue({ id: 3 })
      await expect(getAssetTypeApi('asset', 'assettype', 3)).resolves.toEqual({
        id: 3,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('not found'))
      await expect(getAssetTypeApi('asset', 'assettype', 3)).rejects.toThrow('not found')
    })
  })

  // The resource label is chosen by a `type === 'assettype'` ternary in every
  // mutating call. The message key is the same either way, so the branch is only
  // observable through the resource argument handed to the translator.
  describe('resource label per type', () => {
    it('labels a create as an asset type', async () => {
      api.post.mockResolvedValue({})
      await createAssetTypeApi('asset', 'assettype', {})
      expect(tcSpy).toHaveBeenCalledWith('asset_type')
    })

    it('labels a create as a ci type for any other type', async () => {
      api.post.mockResolvedValue({})
      await createAssetTypeApi('cmdb', 'citype', {})
      expect(tcSpy).toHaveBeenCalledWith('ci_type')
    })

    it('labels a bulk create as plural asset types', async () => {
      api.post.mockResolvedValue([])
      await createAssetTypesApi('asset', 'assettype', [])
      expect(tcSpy).toHaveBeenCalledWith('asset_type', 2)
    })

    it('labels a bulk create as plural ci types', async () => {
      api.post.mockResolvedValue([])
      await createAssetTypesApi('cmdb', 'citype', [])
      expect(tcSpy).toHaveBeenCalledWith('ci_type', 2)
    })

    it('labels a remove per type', async () => {
      api.delete.mockResolvedValue({})
      await removeAssetTypeApi('asset', 'assettype', { id: 1 })
      expect(tcSpy).toHaveBeenCalledWith('asset_type')
      tcSpy.mockClear()
      await removeAssetTypeApi('cmdb', 'citype', { id: 1 })
      expect(tcSpy).toHaveBeenCalledWith('ci_type')
    })

    it('labels an update per type', async () => {
      api.patch.mockResolvedValue({})
      await updateAssetTypeApi('asset', 'assettype', { id: 1 })
      expect(tcSpy).toHaveBeenCalledWith('asset_type')
      tcSpy.mockClear()
      await updateAssetTypeApi('cmdb', 'citype', { id: 1 })
      expect(tcSpy).toHaveBeenCalledWith('ci_type')
    })

    it('labels a bulk update as plural per type', async () => {
      api.patch.mockResolvedValue({})
      await updateAssetTypesApi('asset', 'assettype', [])
      expect(tcSpy).toHaveBeenCalledWith('asset_type', 2)
      tcSpy.mockClear()
      await updateAssetTypesApi('cmdb', 'citype', [])
      expect(tcSpy).toHaveBeenCalledWith('ci_type', 2)
    })

    it('builds the url from whichever type is given', async () => {
      api.post.mockResolvedValue({})
      await createAssetTypeApi('cmdb', 'citype', {})
      expect(api.post.mock.calls[0][0]).toBe('/cmdb/citype')
    })
  })

  describe('getAssetTypeConfigInfoApi', () => {
    it('gets the config info url', async () => {
      api.get.mockResolvedValue({})
      await getAssetTypeConfigInfoApi('asset', 'assettype', 3)
      expect(api.get).toHaveBeenCalledWith('/asset/assettype/3/configinfo')
    })

    it('uses the /cportal asset type and CI type twins on the support portal', async () => {
      isPortalLogin.mockReturnValue(true)
      await getAssetTypeConfigInfoApi('asset', 'assettype', 3)
      await getAssetTypeConfigInfoApi('cmdb', 'citype', 4)
      await searchAssetTypesApi('asset', 'assettype', {}, 10, 0)
      await searchAssetTypesApi('cmdb', 'citype', {}, 10, 0)
      isPortalLogin.mockReturnValue(false)
      expect(api.get).toHaveBeenCalledWith('/cportal/asset/assettype/3/configinfo')
      expect(api.get).toHaveBeenCalledWith('/cmdb/cportal/citype/4/configinfo')
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/asset/assettype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(api.post).toHaveBeenCalledWith(
        '/cmdb/cportal/citype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns the raw response without transforming it', async () => {
      api.get.mockResolvedValue({ fields: [] })
      await expect(getAssetTypeConfigInfoApi('asset', 'assettype', 3)).resolves.toEqual({
        fields: [],
      })
      expect(transformAssetType).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('config failed'))
      await expect(getAssetTypeConfigInfoApi('asset', 'assettype', 3)).rejects.toThrow(
        'config failed'
      )
    })
  })
})
