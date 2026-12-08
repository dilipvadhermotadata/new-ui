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

vi.mock('@data/discovery-preference-rule.js', () => ({
  transformDiscoveryPreferenceRule: vi.fn((d) => d),
  transformDiscoveryPreferenceRuleForServer: vi.fn((d) => d),
}))

import Api from '@api'
import {
  getDiscoveryPreferenceRulesApi,
  createDiscoveryPreferenceRuleApi,
  updateDiscoveryPreferenceRuleApi,
  deleteDiscoveryPreferenceRuleApi,
} from '../../api/discovery-preference-rules-api'

import api from '@api'

describe('discovery-preference-rules API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getDiscoveryPreferenceRulesApi', () => {
    it('posts to /discovery-preference/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getDiscoveryPreferenceRulesApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/discovery-preference/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('omits qualDetails when filter has no name or enabled', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryPreferenceRulesApi({}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('passes qualDetails when filter has name', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryPreferenceRulesApi({ name: 'test' }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryPreferenceRulesApi({}, undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })

    it('uses provided offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryPreferenceRulesApi({}, 10, 20)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.offset).toBe(20)
    })
  })

  describe('createDiscoveryPreferenceRuleApi', () => {
    it('posts to /discovery-preference and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 1, name: 'New Rule' })
      const result = await createDiscoveryPreferenceRuleApi({ name: 'New Rule' })
      expect(api.post).toHaveBeenCalledWith(
        '/discovery-preference',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 1)
    })
  })

  describe('updateDiscoveryPreferenceRuleApi', () => {
    it('patches /discovery-preference/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 5, name: 'Updated Rule' })
      const result = await updateDiscoveryPreferenceRuleApi({ id: 5, name: 'Updated Rule' })
      expect(api.patch).toHaveBeenCalledWith(
        '/discovery-preference/5',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 5)
    })
  })

  describe('deleteDiscoveryPreferenceRuleApi', () => {
    it('calls DELETE /discovery-preference/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteDiscoveryPreferenceRuleApi(7)
      expect(api.delete).toHaveBeenCalledWith(
        '/discovery-preference/7',
        expect.any(Object)
      )
    })
  })
})
