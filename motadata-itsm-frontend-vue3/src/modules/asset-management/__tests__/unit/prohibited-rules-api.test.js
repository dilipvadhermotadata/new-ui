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

vi.mock('@data/workflow', () => ({
  transformSupportData: vi.fn((d) => d),
}))

vi.mock('@data/prohibited-rule', () => ({
  transformProhibitedRule: vi.fn((d) => d),
  transformProhibitedRuleForServer: vi.fn((d) => d),
}))

import Api from '@api'
import {
  getSupportDataApi,
  getProhibitedRulesApi,
  createProhibitedRuleApi,
  updateProhibitedRuleApi,
  deleteProhibitedRuleApi,
  scanExistingSoftwareApi,
  bulkDeleteApi,
  bulkEnableOrDisableApi,
} from '../../api/prohibited-rules-api'

import api from '@api'

describe('prohibited-rules API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSupportDataApi', () => {
    it('GETs /asset/prohibitedRule/supportedData and transforms response', async () => {
      api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }] })
      const result = await getSupportDataApi()
      expect(api.get).toHaveBeenCalledWith('/asset/prohibitedRule/supportedData')
      expect(result).toBeDefined()
    })

    it('passes qualifications from objectList to transformSupportData', async () => {
      const { transformSupportData } = await import('@data/workflow')
      api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }] })
      await getSupportDataApi()
      expect(transformSupportData).toHaveBeenCalledWith({
        qualifications: [{ id: 1 }, { id: 2 }],
      })
    })

    it('handles empty objectList', async () => {
      api.get.mockResolvedValueOnce({ objectList: null })
      await getSupportDataApi()
      const { transformSupportData } = await import('@data/workflow')
      expect(transformSupportData).toHaveBeenCalledWith({ qualifications: [] })
    })
  })

  describe('getProhibitedRulesApi', () => {
    it('posts to /asset/prohibitedRule/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await getProhibitedRulesApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/prohibitedRule/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 3)
    })

    it('omits qualDetails when no filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProhibitedRulesApi({}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('includes qualDetails when name filter provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProhibitedRulesApi({ name: 'rule1' }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProhibitedRulesApi({}, undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })
  })

  describe('createProhibitedRuleApi', () => {
    it('posts to /asset/prohibitedRule and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 5, name: 'Test Rule' })
      const result = await createProhibitedRuleApi({ name: 'Test Rule' })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/prohibitedRule',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 5)
    })
  })

  describe('updateProhibitedRuleApi', () => {
    it('patches /asset/prohibitedRule/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 7 })
      const result = await updateProhibitedRuleApi({ id: 7, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/prohibitedRule/7',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 7)
    })
  })

  describe('deleteProhibitedRuleApi', () => {
    it('calls DELETE /asset/prohibitedRule/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteProhibitedRuleApi(9)
      expect(api.delete).toHaveBeenCalledWith('/asset/prohibitedRule/9', expect.any(Object))
    })
  })

  describe('scanExistingSoftwareApi', () => {
    it('GETs /asset/prohibitedRule/runnow', async () => {
      api.get.mockResolvedValueOnce({})
      await scanExistingSoftwareApi()
      expect(api.get).toHaveBeenCalledWith('/asset/prohibitedRule/runnow', expect.any(Object))
    })

    it('uses notify: true', async () => {
      api.get.mockResolvedValueOnce({})
      await scanExistingSoftwareApi()
      const [, options] = api.get.mock.calls[0]
      expect(options.notify).toBe(true)
    })
  })

  describe('bulkDeleteApi', () => {
    it('calls DELETE /asset/bulk/delete/prohibitedrule with objectIds', async () => {
      api.delete.mockResolvedValueOnce({})
      await bulkDeleteApi([1, 2, 3])
      expect(api.delete).toHaveBeenCalledWith(
        '/asset/bulk/delete/prohibitedrule',
        expect.objectContaining({ data: { objectIds: [1, 2, 3] } })
      )
    })
  })

  describe('bulkEnableOrDisableApi', () => {
    it('patches /asset/bulk/update/prohibitedrule with objectIds and updateMap', async () => {
      api.patch.mockResolvedValueOnce({})
      await bulkEnableOrDisableApi([1, 2], true)
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/bulk/update/prohibitedrule',
        {
          objectIds: [1, 2],
          updateMap: { disabled: true },
        },
        expect.any(Object)
      )
    })

    it('sets disabled to false for enable', async () => {
      api.patch.mockResolvedValueOnce({})
      await bulkEnableOrDisableApi([1], false)
      const [, body] = api.patch.mock.calls[0]
      expect(body.updateMap.disabled).toBe(false)
    })
  })
})
