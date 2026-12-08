import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/workflow', () => ({
  transformSupportData: vi.fn((d) => ({ ...d, _support: true })),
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
vi.mock('@data/prohibited-rule', () => ({
  transformProhibitedRule: vi.fn((d) => ({ ...d, _transformed: true })),
  transformProhibitedRuleForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import { transformSupportData } from '@data/workflow'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { transformProhibitedRule } from '@data/prohibited-rule'
import {
  getSupportDataApi,
  getProhibitedRulesApi,
  createProhibitedRuleApi,
  updateProhibitedRuleApi,
  deleteProhibitedRuleApi,
  scanExistingSoftwareApi,
  bulkDeleteApi,
  bulkEnableOrDisableApi,
} from '../prohibited-rules-api'

describe('prohibited-rules-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSupportDataApi', () => {
    it('gets the supported data url', async () => {
      api.get.mockResolvedValue({ objectList: [] })
      await getSupportDataApi()
      expect(api.get).toHaveBeenCalledWith('/asset/prohibitedRule/supportedData')
    })

    it('wraps the object list as qualifications for the support data transform', async () => {
      api.get.mockResolvedValue({ objectList: [{ id: 1 }] })
      const result = await getSupportDataApi()
      expect(transformSupportData).toHaveBeenCalledWith({ qualifications: [{ id: 1 }] })
      expect(result).toEqual({ qualifications: [{ id: 1 }], _support: true })
    })

    it('passes an empty qualification list when objectList is missing', async () => {
      api.get.mockResolvedValue({})
      await getSupportDataApi()
      expect(transformSupportData).toHaveBeenCalledWith({ qualifications: [] })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getSupportDataApi()).rejects.toThrow('fetch failed')
    })
  })

  describe('getProhibitedRulesApi', () => {
    it('posts to the prohibited rule search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProhibitedRulesApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/prohibitedRule/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('leaves qualDetails undefined when no filter is active', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProhibitedRulesApi({}, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds a contains qualification for name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProhibitedRulesApi({ name: 'rule' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'rule',
        'string',
        'db'
      )
    })

    it('builds a disabled-equals-false qualification for enabled', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProhibitedRulesApi({ enabled: true }, 10, 0)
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
      await getProhibitedRulesApi({ name: 'a', enabled: true }, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => q.field)).toEqual(['name', 'disabled'])
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProhibitedRulesApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getProhibitedRulesApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getProhibitedRulesApi({}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _transformed: true }], total: 2 })
      expect(transformProhibitedRule).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getProhibitedRulesApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getProhibitedRulesApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createProhibitedRuleApi', () => {
    it('posts the server payload with the added message key', async () => {
      api.post.mockResolvedValue({})
      await createProhibitedRuleApi({ name: 'rule' })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/prohibitedRule',
        { name: 'rule', _server: true },
        { message: 'added_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 3 })
      await expect(createProhibitedRuleApi({})).resolves.toEqual({
        id: 3,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createProhibitedRuleApi({})).rejects.toThrow('create failed')
    })
  })

  describe('updateProhibitedRuleApi', () => {
    it('patches by id with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateProhibitedRuleApi({ id: 5, name: 'rule' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/prohibitedRule/5',
        { id: 5, name: 'rule', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 5 })
      await expect(updateProhibitedRuleApi({ id: 5 })).resolves.toEqual({
        id: 5,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateProhibitedRuleApi({ id: 5 })).rejects.toThrow('update failed')
    })
  })

  describe('deleteProhibitedRuleApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteProhibitedRuleApi(7)
      expect(api.delete).toHaveBeenCalledWith('/asset/prohibitedRule/7', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteProhibitedRuleApi(7)).rejects.toThrow('delete failed')
    })
  })

  describe('scanExistingSoftwareApi', () => {
    it('gets the runnow url with a scanning-started message and notifications on', async () => {
      api.get.mockResolvedValue({})
      await scanExistingSoftwareApi()
      expect(api.get).toHaveBeenCalledWith('/asset/prohibitedRule/runnow', {
        message: 'software_rule_preference_scanning_started',
        notify: true,
      })
    })

    it('returns the raw response', async () => {
      api.get.mockResolvedValue({ started: true })
      await expect(scanExistingSoftwareApi()).resolves.toEqual({ started: true })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('scan failed'))
      await expect(scanExistingSoftwareApi()).rejects.toThrow('scan failed')
    })
  })

  describe('bulkDeleteApi', () => {
    it('sends the ids in the request body under data.objectIds', async () => {
      api.delete.mockResolvedValue({})
      await bulkDeleteApi([1, 2, 3])
      expect(api.delete).toHaveBeenCalledWith('/asset/bulk/delete/prohibitedrule', {
        data: { objectIds: [1, 2, 3] },
        message: 'deleted_successfully',
      })
    })

    it('handles an empty id list', async () => {
      api.delete.mockResolvedValue({})
      await bulkDeleteApi([])
      expect(api.delete.mock.calls[0][1].data).toEqual({ objectIds: [] })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('bulk delete failed'))
      await expect(bulkDeleteApi([1])).rejects.toThrow('bulk delete failed')
    })
  })

  describe('bulkEnableOrDisableApi', () => {
    it('patches an objectIds plus updateMap payload carrying the disabled flag', async () => {
      api.patch.mockResolvedValue({})
      await bulkEnableOrDisableApi([1, 2], true)
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/bulk/update/prohibitedrule',
        { objectIds: [1, 2], updateMap: { disabled: true } },
        { message: 'updated_successfully' }
      )
    })

    it('forwards a false flag to enable the rules', async () => {
      api.patch.mockResolvedValue({})
      await bulkEnableOrDisableApi([1], false)
      expect(api.patch.mock.calls[0][1].updateMap).toEqual({ disabled: false })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('bulk update failed'))
      await expect(bulkEnableOrDisableApi([1], true)).rejects.toThrow('bulk update failed')
    })
  })
})
