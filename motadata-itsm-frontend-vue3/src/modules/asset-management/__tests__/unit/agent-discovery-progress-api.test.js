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
  transformBatchQualForServer: vi.fn((q, op) => ({ batch: q, op })),
}))

vi.mock('@/data/agent-progress', () => ({
  transformAgentProgressForList: vi.fn((d) => ({ ...d, transformed: true })),
  transformAgentProgressHistoryForList: vi.fn((d) => ({ ...d, historyTransformed: true })),
}))

import api from '@api'
import {
  getAgentDiscoveryProgressApi,
  getDiscoveryProgressHistoryApi,
  stopAgentNetworkScanApi,
  scanHistoryStopAgentNetworkScanApi,
} from '../../api/agent-discovery-progress-api'

describe('agent-discovery-progress-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAgentDiscoveryProgressApi', () => {
    it('posts to /agentprogress/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await getAgentDiscoveryProgressApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/agentprogress/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 3)
    })

    it('maps objectList through transformAgentProgressForList', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getAgentDiscoveryProgressApi({}, 10, 0)
      expect(result.items).toHaveLength(2)
      result.items.forEach((item) => expect(item.transformed).toBe(true))
    })

    it('returns empty items when objectList is absent', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getAgentDiscoveryProgressApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('defaults offset to 0 and size to 1000 when not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({}, undefined, undefined)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.offset).toBe(0)
      expect(config.params.size).toBe(1000)
    })

    it('passes limit and offset through params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({}, 25, 50)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(25)
      expect(config.params.offset).toBe(50)
    })

    it('includes qualDetails in body', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({ statuses: ['active'] }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body).toHaveProperty('qualDetails')
    })

    it('sets notify to false', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({}, 10, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.notify).toBe(false)
    })
  })

  describe('getDiscoveryProgressHistoryApi', () => {
    it('posts to /agentprogress/:id/ipaddressdetails and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 5 }], totalCount: 1 })
      const result = await getDiscoveryProgressHistoryApi(42, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/agentprogress/42/ipaddressdetails',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('maps objectList through transformAgentProgressHistoryForList', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getDiscoveryProgressHistoryApi(1, {}, 10, 0)
      result.items.forEach((item) => expect(item.historyTransformed).toBe(true))
    })

    it('returns empty items when objectList is absent', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getDiscoveryProgressHistoryApi(1, {}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('sets qualDetails to undefined when filter has no relevant fields', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(1, {}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('sets qualDetails when filter has ipAddress', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(1, { ipAddress: '192.168.1.1' }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('sets qualDetails when filter has status key', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(1, { status: true }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('defaults offset/size correctly', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(1, {}, undefined, undefined)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.offset).toBe(0)
      expect(config.params.size).toBe(1000)
    })
  })

  describe('stopAgentNetworkScanApi', () => {
    it('posts to /agentnetwork/stop/execution', async () => {
      api.post.mockResolvedValueOnce({})
      await stopAgentNetworkScanApi()
      expect(api.post).toHaveBeenCalledWith('/agentnetwork/stop/execution')
    })
  })

  describe('scanHistoryStopAgentNetworkScanApi', () => {
    it('posts to /agentnetwork/stop/poller/execution/:id', async () => {
      api.post.mockResolvedValueOnce({})
      await scanHistoryStopAgentNetworkScanApi(7)
      expect(api.post).toHaveBeenCalledWith('/agentnetwork/stop/poller/execution/7')
    })
  })
})
