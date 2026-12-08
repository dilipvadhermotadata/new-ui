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

vi.mock('@data/software-license-type', () => ({
  transformSoftwareLicenseType: vi.fn((d) => d),
}))

import Api from '@api'
import {
  getSoftwareLicenseTypesApi,
  getSoftwareLicenseTypeApi,
} from '../../api/software-license-type-api'

import api from '@api'

describe('software-license-type API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSoftwareLicenseTypesApi', () => {
    it('posts to /asset/softwarelicencetype/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, objOrder: 1 }, { id: 2, objOrder: 2 }],
        totalCount: 2,
      })
      const result = await getSoftwareLicenseTypesApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwarelicencetype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 2)
    })

    it('omits qualDetails when no name or selectedName', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSoftwareLicenseTypesApi({}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body).not.toHaveProperty('qualDetails')
    })

    it('includes qualDetails when name is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSoftwareLicenseTypesApi({ name: 'Enterprise' }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body).toHaveProperty('qualDetails')
    })

    it('includes qualDetails when selectedName is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSoftwareLicenseTypesApi({ selectedName: 'OEM' }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body).toHaveProperty('qualDetails')
    })

    it('defaults pageSize to 1000 when not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSoftwareLicenseTypesApi({}, undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })

    it('uses notify: false', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSoftwareLicenseTypesApi({}, 10, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.notify).toBe(false)
    })

    it('sorts results by objOrder', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [
          { id: 2, objOrder: 2 },
          { id: 1, objOrder: 1 },
          { id: 3, objOrder: 3 },
        ],
        totalCount: 3,
      })
      const result = await getSoftwareLicenseTypesApi({}, 10, 0)
      // After sortBy, order should be ascending by objOrder (ids: 1, 2, 3)
      expect(result.items[0]).toHaveProperty('objOrder', 1)
      expect(result.items[1]).toHaveProperty('objOrder', 2)
      expect(result.items[2]).toHaveProperty('objOrder', 3)
    })

    it('handles empty objectList', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getSoftwareLicenseTypesApi({}, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('getSoftwareLicenseTypeApi', () => {
    it('GETs /asset/softwarelicencetype/:id and transforms response', async () => {
      api.get.mockResolvedValueOnce({ id: 3, name: 'Volume' })
      const result = await getSoftwareLicenseTypeApi(3)
      expect(api.get).toHaveBeenCalledWith('/asset/softwarelicencetype/3')
      expect(result).toHaveProperty('id', 3)
      expect(result).toHaveProperty('name', 'Volume')
    })
  })
})
