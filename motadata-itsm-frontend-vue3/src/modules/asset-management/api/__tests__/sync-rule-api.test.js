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
vi.mock('@/data/workflow', () => ({
  transformSupportData: vi.fn((d) => ({ ...d, _support: true })),
}))
vi.mock('@/data/sync-rule', () => ({
  transformSyncRule: vi.fn((d) => ({ ...d, _rule: true })),
  transformSyncRuleForList: vi.fn((d) => ({ ...d, _list: true })),
  transformSyncRuleForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformSupportData } from '@/data/workflow'
import { transformSyncRule, transformSyncRuleForList } from '@/data/sync-rule'
import {
  getSupportDataApi,
  createSyncRuleApi,
  getSyncRuleApi,
  getSyncRulesApi,
  updateSyncRuleApi,
  bulkUpdateSyncRuleApi,
  toggleEnableApi,
  deleteSyncRuleApi,
} from '../sync-rule-api'

describe('sync-rule-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSupportDataApi', () => {
    it('builds the url from the module name only (no leading slash)', async () => {
      api.get.mockResolvedValue({})
      await getSupportDataApi('asset', 3)
      expect(api.get).toHaveBeenCalledWith('asset/workflow/supportedData')
    })

    it('ignores the parent id argument', async () => {
      api.get.mockResolvedValue({})
      await getSupportDataApi('asset', 999)
      expect(api.get.mock.calls[0][0]).toBe('asset/workflow/supportedData')
    })

    it('transforms the response', async () => {
      api.get.mockResolvedValue({ fields: [] })
      await expect(getSupportDataApi('asset')).resolves.toEqual({
        fields: [],
        _support: true,
      })
      expect(transformSupportData).toHaveBeenCalledWith({ fields: [] })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getSupportDataApi('asset')).rejects.toThrow('fetch failed')
    })
  })

  describe('createSyncRuleApi', () => {
    it('posts the server payload to the parent scoped url', async () => {
      api.post.mockResolvedValue({})
      await createSyncRuleApi('asset', 3, { name: 'rule' })
      expect(api.post).toHaveBeenCalledWith(
        'asset/3/syncrule',
        { name: 'rule', _server: true },
        { message: 'created_successfully' }
      )
    })

    it('returns the raw response without transforming it', async () => {
      api.post.mockResolvedValue({ id: 5 })
      await expect(createSyncRuleApi('asset', 3, {})).resolves.toEqual({ id: 5 })
      expect(transformSyncRule).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createSyncRuleApi('asset', 3, {})).rejects.toThrow('create failed')
    })
  })

  describe('getSyncRuleApi', () => {
    it('gets a single rule by id', async () => {
      api.get.mockResolvedValue({})
      await getSyncRuleApi(4)
      expect(api.get).toHaveBeenCalledWith('/syncrule/4')
    })

    it('transforms the response', async () => {
      api.get.mockResolvedValue({ id: 4 })
      await expect(getSyncRuleApi(4)).resolves.toEqual({ id: 4, _rule: true })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('not found'))
      await expect(getSyncRuleApi(4)).rejects.toThrow('not found')
    })
  })

  describe('getSyncRulesApi', () => {
    it('builds the url from the module name and parent id in the filter', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSyncRulesApi({ moduleName: 'asset', parentId: 3 }, 10, 0)
      expect(api.post.mock.calls[0][0]).toBe('/asset/3/syncrule/search/byqual')
    })

    it('always sends a qualification structure, empty when unfiltered', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSyncRulesApi({ moduleName: 'asset', parentId: 3 }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([])
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: { flat: [] } })
    })

    it('builds a contains qualification for name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSyncRulesApi({ moduleName: 'asset', parentId: 3, name: 'rule' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'rule',
        'string',
        'db'
      )
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSyncRulesApi({ moduleName: 'asset', parentId: 3 }, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSyncRulesApi({ moduleName: 'asset', parentId: 3 }, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the list transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getSyncRulesApi({ moduleName: 'asset', parentId: 3 }, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _list: true }], total: 2 })
      expect(transformSyncRuleForList).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getSyncRulesApi({ moduleName: 'asset', parentId: 3 }, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getSyncRulesApi({ moduleName: 'asset', parentId: 3 }, 10, 0)).rejects.toThrow(
        'search failed'
      )
    })
  })

  describe('updateSyncRuleApi', () => {
    it('patches by id with the server payload and saved message key', async () => {
      api.patch.mockResolvedValue({})
      await updateSyncRuleApi({ id: 6, name: 'rule' })
      expect(api.patch).toHaveBeenCalledWith(
        '/syncrule/6',
        { id: 6, name: 'rule', _server: true },
        { message: 'saved_successfully' }
      )
    })

    it('returns the raw response without transforming it', async () => {
      api.patch.mockResolvedValue({ id: 6 })
      await expect(updateSyncRuleApi({ id: 6 })).resolves.toEqual({ id: 6 })
      expect(transformSyncRule).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateSyncRuleApi({ id: 6 })).rejects.toThrow('update failed')
    })
  })

  describe('bulkUpdateSyncRuleApi', () => {
    it('patches an id-keyed map of objOrder taken from each item order', async () => {
      api.patch.mockResolvedValue({})
      await bulkUpdateSyncRuleApi('asset', [
        { id: 10, order: 1 },
        { id: 20, order: 2 },
      ])
      expect(api.patch).toHaveBeenCalledWith(
        'asset/syncrule/bulk/update',
        { 10: { objOrder: 1 }, 20: { objOrder: 2 } },
        { message: 'saved_successfully' }
      )
    })

    it('sends an empty map for an empty list', async () => {
      api.patch.mockResolvedValue({})
      await bulkUpdateSyncRuleApi('asset', [])
      expect(api.patch.mock.calls[0][1]).toEqual({})
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('bulk update failed'))
      await expect(bulkUpdateSyncRuleApi('asset', [])).rejects.toThrow('bulk update failed')
    })
  })

  describe('toggleEnableApi', () => {
    it('patches by id with the raw data, without a server transform', async () => {
      api.patch.mockResolvedValue({})
      await toggleEnableApi(8, { disabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/syncrule/8',
        { disabled: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 8 })
      await expect(toggleEnableApi(8, {})).resolves.toEqual({ id: 8, _rule: true })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('toggle failed'))
      await expect(toggleEnableApi(8, {})).rejects.toThrow('toggle failed')
    })
  })

  describe('deleteSyncRuleApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteSyncRuleApi(9)
      expect(api.delete).toHaveBeenCalledWith('/syncrule/9', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteSyncRuleApi(9)).rejects.toThrow('delete failed')
    })
  })
})
