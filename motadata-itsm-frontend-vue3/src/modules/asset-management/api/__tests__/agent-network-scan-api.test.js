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
vi.mock('@/data/agent-network-scan', () => ({
  transformAgentNetworkScan: vi.fn((d) => ({ ...d, _transformed: true })),
  transformAgentNetworkScanForServer: vi.fn((d) => ({ ...d, _server: true })),
  transformAvailableComputer: vi.fn((d) => ({ ...d, _computer: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import {
  transformAgentNetworkScan,
  transformAgentNetworkScanForServer,
  transformAvailableComputer,
} from '@/data/agent-network-scan'
import {
  getAgentNetworkScanApi,
  createAgentNetworkScanApi,
  updateAgentNetworkScanApi,
  deleteAgentNetworkScanApi,
  executeInstallationAgentNetworkScanApi,
  getAvailableComputersAgentNetworkScanApi,
  testAgentDomainScanApi,
} from '../agent-network-scan-api'

describe('agent-network-scan-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAgentNetworkScanApi', () => {
    it('posts to the agent network search url with an empty body', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentNetworkScanApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith('/agentnetwork/search/byqual', {}, expect.any(Object))
    })

    it('ignores the filter argument entirely', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentNetworkScanApi({ hostName: ['a'], excludedHostName: ['b'] }, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({})
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentNetworkScanApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAgentNetworkScanApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await getAgentNetworkScanApi({}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _transformed: true }], total: 3 })
      expect(transformAgentNetworkScan).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getAgentNetworkScanApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getAgentNetworkScanApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createAgentNetworkScanApi', () => {
    it('posts the server payload to the agentnetwork url', async () => {
      api.post.mockResolvedValue({})
      await createAgentNetworkScanApi({ name: 'install' })
      expect(api.post).toHaveBeenCalledWith(
        '/agentnetwork',
        { name: 'install', _server: true },
        { message: 'created_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 2 })
      await expect(createAgentNetworkScanApi({})).resolves.toEqual({
        id: 2,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createAgentNetworkScanApi({})).rejects.toThrow('create failed')
    })
  })

  describe('updateAgentNetworkScanApi', () => {
    it('patches by id with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateAgentNetworkScanApi({ id: 4, name: 'install' })
      expect(api.patch).toHaveBeenCalledWith(
        '/agentnetwork/4',
        { id: 4, name: 'install', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 4 })
      await expect(updateAgentNetworkScanApi({ id: 4 })).resolves.toEqual({
        id: 4,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateAgentNetworkScanApi({ id: 4 })).rejects.toThrow('update failed')
    })
  })

  describe('deleteAgentNetworkScanApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteAgentNetworkScanApi(6)
      expect(api.delete).toHaveBeenCalledWith('/agentnetwork/6', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteAgentNetworkScanApi(6)).rejects.toThrow('delete failed')
    })
  })

  describe('executeInstallationAgentNetworkScanApi', () => {
    it('posts to the execute url with action before id', async () => {
      api.post.mockResolvedValue({})
      await executeInstallationAgentNetworkScanApi(9, 'install')
      expect(api.post).toHaveBeenCalledWith(
        '/agentnetwork/execute/install/9',
        {},
        { message: 'executed_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 9 })
      await expect(executeInstallationAgentNetworkScanApi(9, 'install')).resolves.toEqual({
        id: 9,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('execute failed'))
      await expect(executeInstallationAgentNetworkScanApi(9, 'install')).rejects.toThrow(
        'execute failed'
      )
    })
  })

  describe('getAvailableComputersAgentNetworkScanApi', () => {
    it('posts to the available computers url without notifications', async () => {
      api.post.mockResolvedValue({ adComputerList: [] })
      await getAvailableComputersAgentNetworkScanApi({}, {})
      expect(api.post).toHaveBeenCalledWith(
        '/agentnetwork/available/computers',
        expect.any(Object),
        { notify: false }
      )
    })

    it('leaves qualDetails undefined when no host filters are set', async () => {
      api.post.mockResolvedValue({ adComputerList: [] })
      await getAvailableComputersAgentNetworkScanApi({}, {})
      expect(api.post.mock.calls[0][1].qualDetails).toBeUndefined()
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds an in qualification for hostName', async () => {
      api.post.mockResolvedValue({ adComputerList: [] })
      await getAvailableComputersAgentNetworkScanApi({ hostName: ['a', 'b'] }, {})
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'hostName',
        'in',
        ['a', 'b'],
        'string',
        'db'
      )
    })

    it('builds a not_in qualification for excludedHostName', async () => {
      api.post.mockResolvedValue({ adComputerList: [] })
      await getAvailableComputersAgentNetworkScanApi({ excludedHostName: ['c'] }, {})
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'excludedHostName',
        'not_in',
        ['c'],
        'string',
        'db'
      )
    })

    it('combines both host filters in order', async () => {
      api.post.mockResolvedValue({ adComputerList: [] })
      await getAvailableComputersAgentNetworkScanApi(
        { hostName: ['a'], excludedHostName: ['b'] },
        {}
      )
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => q.field)).toEqual(['hostName', 'excludedHostName'])
    })

    it('spreads the server-transformed qual into the body', async () => {
      api.post.mockResolvedValue({ adComputerList: [] })
      await getAvailableComputersAgentNetworkScanApi({}, { domain: 'corp' })
      expect(transformAgentNetworkScanForServer).toHaveBeenCalledWith({ domain: 'corp' })
      expect(api.post.mock.calls[0][1]).toEqual({
        qualDetails: undefined,
        domain: 'corp',
        _server: true,
      })
    })

    it('de-duplicates computers by hostName', async () => {
      api.post.mockResolvedValue({
        adComputerList: [
          { hostName: 'pc-1', ip: '10.0.0.1' },
          { hostName: 'pc-1', ip: '10.0.0.2' },
          { hostName: 'pc-2', ip: '10.0.0.3' },
        ],
      })
      const result = await getAvailableComputersAgentNetworkScanApi({}, {})
      expect(result.items).toHaveLength(2)
      expect(result.items.map((i) => i.hostName)).toEqual(['pc-1', 'pc-2'])
      expect(transformAvailableComputer).toHaveBeenCalledTimes(2)
    })

    it('keeps the first entry of each duplicate hostName', async () => {
      api.post.mockResolvedValue({
        adComputerList: [
          { hostName: 'pc-1', ip: '10.0.0.1' },
          { hostName: 'pc-1', ip: '10.0.0.2' },
        ],
      })
      const result = await getAvailableComputersAgentNetworkScanApi({}, {})
      expect(result.items[0].ip).toBe('10.0.0.1')
    })

    it('reports the total before de-duplication', async () => {
      api.post.mockResolvedValue({
        adComputerList: [{ hostName: 'pc-1' }, { hostName: 'pc-1' }, { hostName: 'pc-2' }],
      })
      const result = await getAvailableComputersAgentNetworkScanApi({}, {})
      expect(result.total).toBe(3)
      expect(result.items).toHaveLength(2)
    })

    it('returns an empty result when adComputerList is missing', async () => {
      api.post.mockResolvedValue({})
      await expect(getAvailableComputersAgentNetworkScanApi({}, {})).resolves.toEqual({
        items: [],
        total: 0,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('lookup failed'))
      await expect(getAvailableComputersAgentNetworkScanApi({}, {})).rejects.toThrow(
        'lookup failed'
      )
    })
  })

  describe('testAgentDomainScanApi', () => {
    it('posts the transformed domain rest to the domain test url', async () => {
      api.post.mockResolvedValue({})
      await testAgentDomainScanApi({ domainNetworkRest: { domain: 'corp' } })
      expect(transformAgentNetworkScanForServer).toHaveBeenCalledWith({ domain: 'corp' })
      expect(api.post).toHaveBeenCalledWith('/test/domainNetwork', {
        domainNetworkRest: { domain: 'corp', _server: true },
      })
    })

    it('returns the raw response without transforming it', async () => {
      api.post.mockResolvedValue({ success: true })
      await expect(testAgentDomainScanApi({ domainNetworkRest: {} })).resolves.toEqual({
        success: true,
      })
      expect(transformAgentNetworkScan).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('test failed'))
      await expect(testAgentDomainScanApi({ domainNetworkRest: {} })).rejects.toThrow('test failed')
    })
  })
})
