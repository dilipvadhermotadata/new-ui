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
vi.mock('@/data/discovery-preference-rule.js', () => ({
  transformDiscoveryPreferenceRule: vi.fn((d) => ({ ...d, _transformed: true })),
  transformDiscoveryPreferenceRuleForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformDiscoveryPreferenceRule } from '@/data/discovery-preference-rule.js'
import {
  getDiscoveryPreferenceRulesApi,
  createDiscoveryPreferenceRuleApi,
  updateDiscoveryPreferenceRuleApi,
  deleteDiscoveryPreferenceRuleApi,
} from '../discovery-preference-rules-api'

describe('discovery-preference-rules-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getDiscoveryPreferenceRulesApi', () => {
    it('posts to the discovery preference search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryPreferenceRulesApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/discovery-preference/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('leaves qualDetails undefined when no filter is active', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryPreferenceRulesApi({}, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds a contains qualification for name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryPreferenceRulesApi({ name: 'rule' }, 10, 0)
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
      await getDiscoveryPreferenceRulesApi({ enabled: true }, 10, 0)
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
      await getDiscoveryPreferenceRulesApi({ name: 'a', enabled: true }, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => q.field)).toEqual(['name', 'disabled'])
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryPreferenceRulesApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryPreferenceRulesApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getDiscoveryPreferenceRulesApi({}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _transformed: true }], total: 2 })
      expect(transformDiscoveryPreferenceRule).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getDiscoveryPreferenceRulesApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getDiscoveryPreferenceRulesApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createDiscoveryPreferenceRuleApi', () => {
    it('posts the server payload with the added message key', async () => {
      api.post.mockResolvedValue({})
      await createDiscoveryPreferenceRuleApi({ name: 'rule' })
      expect(api.post).toHaveBeenCalledWith(
        '/discovery-preference',
        { name: 'rule', _server: true },
        { message: 'added_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 3 })
      await expect(createDiscoveryPreferenceRuleApi({})).resolves.toEqual({
        id: 3,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createDiscoveryPreferenceRuleApi({})).rejects.toThrow('create failed')
    })
  })

  describe('updateDiscoveryPreferenceRuleApi', () => {
    it('patches by id with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateDiscoveryPreferenceRuleApi({ id: 5, name: 'rule' })
      expect(api.patch).toHaveBeenCalledWith(
        '/discovery-preference/5',
        { id: 5, name: 'rule', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 5 })
      await expect(updateDiscoveryPreferenceRuleApi({ id: 5 })).resolves.toEqual({
        id: 5,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateDiscoveryPreferenceRuleApi({ id: 5 })).rejects.toThrow('update failed')
    })
  })

  describe('deleteDiscoveryPreferenceRuleApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteDiscoveryPreferenceRuleApi(7)
      expect(api.delete).toHaveBeenCalledWith('/discovery-preference/7', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteDiscoveryPreferenceRuleApi(7)).rejects.toThrow('delete failed')
    })
  })
})
