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
  buildSubQueryQualificationStructure: vi.fn((inner, field, entity, linkField, op) => ({
    inner, field, entity, linkField, op,
  })),
}))

vi.mock('@data/discovery-progress', () => ({
  transformDiscoveryProgressForList: vi.fn((d) => d),
  transformDiscoveryProgressHistoryForList: vi.fn((d) => d),
}))

import Api from '@api'
import {
  getDiscoveryProgressApi,
  getDiscoveryProgressHistoryApi,
  stopDiscoveryServiceApi,
  stopPollerDiscoveryServiceApi,
} from '../../api/discovery-progress-api'

import api from '@api'

describe('discovery-progress API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getDiscoveryProgressApi', () => {
    it('posts to /discoveryprogress/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await getDiscoveryProgressApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/discoveryprogress/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 3)
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressApi({}, undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })

    it('returns empty items array when objectList is null', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getDiscoveryProgressApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('includes qualDetails in request body', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressApi({ name: 'scan1' }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body).toHaveProperty('qualDetails')
    })

    it('applies status filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressApi({ statuses: ['completed'] }, 10, 0)
      expect(api.post).toHaveBeenCalled()
    })
  })

  describe('getDiscoveryProgressHistoryApi', () => {
    it('posts to /discoveryprogress/:id/ipaddressdetails and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ ip: '10.0.0.1' }], totalCount: 1 })
      const result = await getDiscoveryProgressHistoryApi(42, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/discoveryprogress/42/ipaddressdetails',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('omits qualDetails when no filter fields present', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(42, {}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('passes qualDetails when ipAddress filter is set', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(42, { ipAddress: '10.0.0.1' }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('passes qualDetails when ping filter is set', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(42, { ping: true }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('returns empty array when objectList is null', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getDiscoveryProgressHistoryApi(42, {}, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('stopDiscoveryServiceApi', () => {
    it('GETs /asset/discoveryservice/stop', async () => {
      api.get.mockResolvedValueOnce({})
      await stopDiscoveryServiceApi()
      expect(api.get).toHaveBeenCalledWith('/asset/discoveryservice/stop')
    })
  })

  describe('stopPollerDiscoveryServiceApi', () => {
    it('GETs /poller/discoveryservice/:id/stop', async () => {
      api.get.mockResolvedValueOnce({})
      await stopPollerDiscoveryServiceApi(5)
      expect(api.get).toHaveBeenCalledWith('/poller/discoveryservice/5/stop')
    })
  })
})
