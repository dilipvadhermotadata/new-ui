import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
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
vi.mock('@/data/agent-progress', () => ({
  transformAgentProgressForList: vi.fn((d) => ({ ...d, _progress: true })),
  transformAgentProgressHistoryForList: vi.fn((d) => ({ ...d, _history: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import {
  transformAgentProgressForList,
  transformAgentProgressHistoryForList,
} from '@/data/agent-progress'
import {
  getAgentDiscoveryProgressApi,
  getDiscoveryProgressHistoryApi,
  stopAgentNetworkScanApi,
  scanHistoryStopAgentNetworkScanApi,
} from '../agent-discovery-progress-api'

describe('agent-discovery-progress-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAgentDiscoveryProgressApi', () => {
    it('posts to the agent progress search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/agentprogress/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('always sends a qualification structure, empty when unfiltered', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({}, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([])
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: { flat: [] } })
    })

    it('builds an in qualification for statuses', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({ statuses: ['RUNNING'] }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'status',
        'in',
        ['RUNNING'],
        'enum',
        'db'
      )
    })

    it('builds an equal qualification for ipAddress', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({ ipAddress: '10.0.0.1' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'ipAddress',
        'equal',
        '10.0.0.1',
        'string',
        'db'
      )
    })

    it('wraps platform in an array as a listEnum', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({ platform: 'windows' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'platform',
        'in',
        ['windows'],
        'listEnum',
        'db'
      )
    })

    it('builds a boolean status qualification when the status key is present', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({ status: false }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'status',
        'equal',
        false,
        'boolean',
        'db'
      )
    })

    it('keys the status qualification off presence, not truthiness', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({}, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([])
    })

    it('builds an in qualification for pollerId when the key is present', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({ pollerId: [1, 2] }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'pollerId',
        'in',
        [1, 2],
        'long',
        'db'
      )
    })

    it('combines every filter in declaration order', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi(
        {
          statuses: ['RUNNING'],
          ipAddress: '10.0.0.1',
          platform: 'linux',
          status: true,
          pollerId: [1],
        },
        10,
        0
      )
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => `${q.field}:${q.op}`)).toEqual([
        'status:in',
        'ipAddress:equal',
        'platform:in',
        'status:equal',
        'pollerId:in',
      ])
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentDiscoveryProgressApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the progress transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 4 })
      const result = await getAgentDiscoveryProgressApi({}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _progress: true }], total: 4 })
      expect(transformAgentProgressForList).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getAgentDiscoveryProgressApi({}, 10, 0)
      expect(result.items).toEqual([])
      expect(transformAgentProgressForList).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getAgentDiscoveryProgressApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('getDiscoveryProgressHistoryApi', () => {
    it('posts to the ip address details url built from the id', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(5, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/agentprogress/5/ipaddressdetails',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('leaves qualDetails undefined when no recognised filter is set', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(5, {}, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds a qualification when ipAddress is set', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(5, { ipAddress: '10.0.0.1' }, 10, 0)
      expect(api.post.mock.calls[0][1].qualDetails).toEqual({
        flat: [
          {
            field: 'ipAddress',
            op: 'equal',
            value: '10.0.0.1',
            type: 'string',
            source: 'db',
          },
        ],
      })
    })

    it('builds a qualification when the status key is present', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(5, { status: false }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([
        { field: 'status', op: 'equal', value: false, type: 'boolean', source: 'db' },
      ])
    })

    it('builds an empty qualification when only type is set, since type has no qual', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(5, { type: 'agent' }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([])
      expect(api.post.mock.calls[0][1].qualDetails).toEqual({ flat: [] })
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(5, {}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(5, {}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the history transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getDiscoveryProgressHistoryApi(5, {}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _history: true }], total: 2 })
      expect(transformAgentProgressHistoryForList).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getDiscoveryProgressHistoryApi(5, {}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('history failed'))
      await expect(getDiscoveryProgressHistoryApi(5, {}, 10, 0)).rejects.toThrow('history failed')
    })
  })

  describe('stopAgentNetworkScanApi', () => {
    it('posts to the stop execution url with no body', async () => {
      api.post.mockResolvedValue({})
      await stopAgentNetworkScanApi()
      expect(api.post).toHaveBeenCalledWith('/agentnetwork/stop/execution')
      expect(api.post.mock.calls[0]).toHaveLength(1)
    })

    it('returns the raw response', async () => {
      api.post.mockResolvedValue({ stopped: true })
      await expect(stopAgentNetworkScanApi()).resolves.toEqual({ stopped: true })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('stop failed'))
      await expect(stopAgentNetworkScanApi()).rejects.toThrow('stop failed')
    })
  })

  describe('scanHistoryStopAgentNetworkScanApi', () => {
    it('posts to the poller-scoped stop url', async () => {
      api.post.mockResolvedValue({})
      await scanHistoryStopAgentNetworkScanApi(12)
      expect(api.post).toHaveBeenCalledWith('/agentnetwork/stop/poller/execution/12')
    })

    it('returns the raw response', async () => {
      api.post.mockResolvedValue({ stopped: true })
      await expect(scanHistoryStopAgentNetworkScanApi(12)).resolves.toEqual({ stopped: true })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('stop failed'))
      await expect(scanHistoryStopAgentNetworkScanApi(12)).rejects.toThrow('stop failed')
    })
  })
})
