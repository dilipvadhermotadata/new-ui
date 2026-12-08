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

vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((d) => d),
}))

import Api from '@api'
import { getMandatoryAssetsApi } from '../../api/mandatory-software-api'

import api from '@api'

describe('mandatory-software API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getMandatoryAssetsApi', () => {
    it('posts to /:moduleName/mandatory and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 5 })
      const result = await getMandatoryAssetsApi('software', null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/software/mandatory',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 5)
    })

    it('includes qualDetails when qualifications are provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const quals = { qualDetails: [{ field: 'name', op: 'contains', value: 'test' }] }
      await getMandatoryAssetsApi('software', quals, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body).toHaveProperty('qualDetails', quals)
    })

    it('omits qualDetails when qualifications is null/undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('software', null, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body).not.toHaveProperty('qualDetails')
    })

    it('returns empty items when objectList is null', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getMandatoryAssetsApi('software', null, 10, 0)
      expect(result.items).toEqual([])
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('software', null, undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })

    it('uses correct offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('software', null, 10, 50)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.offset).toBe(50)
    })

    it('works with different module names', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('asset', null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/mandatory',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('passes notification option with error message', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('software', null, 10, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config).toHaveProperty('notification')
      expect(config.notification).toHaveProperty('error')
    })
  })
})
