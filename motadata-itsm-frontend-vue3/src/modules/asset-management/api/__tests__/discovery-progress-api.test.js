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
  buildSubQueryQualificationStructure: vi.fn((qual, idKey, table, fkKey, op) => ({
    sub: { qual, idKey, table, fkKey, op },
  })),
  transformBatchQualForServer: vi.fn((quals, operator) => ({ batch: quals, operator })),
}))
vi.mock('@/data/discovery-progress', () => ({
  transformDiscoveryProgressForList: vi.fn((d) => ({ ...d, _progress: true })),
  transformDiscoveryProgressHistoryForList: vi.fn((d) => ({ ...d, _history: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
  buildSubQueryQualificationStructure,
  transformBatchQualForServer,
} from '@/data/qualification'
import {
  transformDiscoveryProgressForList,
  transformDiscoveryProgressHistoryForList,
} from '@/data/discovery-progress'
import {
  getDiscoveryProgressApi,
  getDiscoveryProgressHistoryApi,
  stopDiscoveryServiceApi,
  stopPollerDiscoveryServiceApi,
} from '../discovery-progress-api'

describe('discovery-progress-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getDiscoveryProgressApi', () => {
    it('posts to the discovery progress search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/discoveryprogress/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('always sends a qualification structure, empty when unfiltered', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressApi({}, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([])
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: { flat: [] } })
    })

    it('builds an or-batched name qualification across network name and sub query', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressApi({ name: 'scan-1' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'networkName',
        'contains',
        'scan-1',
        'string',
        'db'
      )
      expect(buildSubQueryQualificationStructure).toHaveBeenCalledWith(
        { field: 'name', op: 'contains', value: 'scan-1', type: 'string', source: 'db' },
        'id',
        'netowrk',
        'networkId',
        'contains'
      )
      expect(transformBatchQualForServer).toHaveBeenCalledWith(expect.any(Array), 'or')
    })

    it('builds an in qualification for statuses', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressApi({ statuses: ['RUNNING'] }, 10, 0)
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
      await getDiscoveryProgressApi({ ipAddress: '10.0.0.1' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'ipAddress',
        'equal',
        '10.0.0.1',
        'string',
        'db'
      )
    })

    it('builds a contains qualification for cloudAssetName', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressApi({ cloudAssetName: 'vm-1' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'cloudAssetName',
        'contains',
        'vm-1',
        'string',
        'db'
      )
    })

    it('builds a discovered qualification keyed off presence, not truthiness', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressApi({ discovered: false }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'discovered',
        'equal',
        false,
        'boolean',
        'db'
      )
    })

    it('maps the ping filter onto the icmp field', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressApi({ ping: true }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'icmp',
        'equal',
        true,
        'boolean',
        'db'
      )
    })

    it('builds an in qualification for pollerId', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressApi({ pollerId: [1, 2] }, 10, 0)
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
      await getDiscoveryProgressApi(
        {
          name: 'a',
          statuses: ['RUNNING'],
          ipAddress: '10.0.0.1',
          cloudAssetName: 'vm',
          discovered: true,
          ping: true,
          pollerId: [1],
        },
        10,
        0
      )
      const quals = buildFlatQualificationStructure.mock.calls.at(-1)[0]
      expect(quals).toHaveLength(7)
      expect(quals.slice(1).map((q) => q.field)).toEqual([
        'status',
        'ipAddress',
        'cloudAssetName',
        'discovered',
        'icmp',
        'pollerId',
      ])
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the progress transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 4 })
      const result = await getDiscoveryProgressApi({}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _progress: true }], total: 4 })
      expect(transformDiscoveryProgressForList).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getDiscoveryProgressApi({}, 10, 0)
      expect(result.items).toEqual([])
      expect(transformDiscoveryProgressForList).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getDiscoveryProgressApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('getDiscoveryProgressHistoryApi', () => {
    it('posts to the ip address details url built from the id', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(5, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/discoveryprogress/5/ipaddressdetails',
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

    it('does not build a qualification for a name filter alone', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(5, { name: 'scan' }, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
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

    it('builds a qualification when cloudAssetName is set', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(5, { cloudAssetName: 'vm' }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalled()
    })

    it('builds a qualification when the ping key is present', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(5, { ping: false }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([
        { field: 'icmp', op: 'equal', value: false, type: 'boolean', source: 'db' },
      ])
    })

    it('builds a qualification when the discovered key is present', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(5, { discovered: false }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([
        { field: 'discovered', op: 'equal', value: false, type: 'boolean', source: 'db' },
      ])
    })

    it('builds a qualification when the pollerId key is present', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getDiscoveryProgressHistoryApi(5, { pollerId: [3] }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([
        { field: 'pollerId', op: 'in', value: [3], type: 'long', source: 'db' },
      ])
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
      expect(transformDiscoveryProgressHistoryForList).toHaveBeenCalledWith({ id: 1 }, 0, [
        { id: 1 },
      ])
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

  describe('stopDiscoveryServiceApi', () => {
    it('gets the discovery service stop url', async () => {
      api.get.mockResolvedValue({})
      await stopDiscoveryServiceApi()
      expect(api.get).toHaveBeenCalledWith('/asset/discoveryservice/stop')
    })

    it('returns the raw response', async () => {
      api.get.mockResolvedValue({ stopped: true })
      await expect(stopDiscoveryServiceApi()).resolves.toEqual({ stopped: true })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('stop failed'))
      await expect(stopDiscoveryServiceApi()).rejects.toThrow('stop failed')
    })
  })

  describe('stopPollerDiscoveryServiceApi', () => {
    it('gets the poller-scoped stop url', async () => {
      api.get.mockResolvedValue({})
      await stopPollerDiscoveryServiceApi(8)
      expect(api.get).toHaveBeenCalledWith('/poller/discoveryservice/8/stop')
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('stop failed'))
      await expect(stopPollerDiscoveryServiceApi(8)).rejects.toThrow('stop failed')
    })
  })
})
