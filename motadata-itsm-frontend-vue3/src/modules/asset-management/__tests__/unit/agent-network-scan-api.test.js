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

vi.mock('@/data/agent-network-scan', () => ({
  transformAgentNetworkScan: vi.fn((d) => ({ ...d, transformed: true })),
  transformAgentNetworkScanForServer: vi.fn((d) => ({ ...d, server: true })),
  transformAvailableComputer: vi.fn((d) => ({ ...d, computerTransformed: true })),
}))

import api from '@api'
import {
  getAgentNetworkScanApi,
  createAgentNetworkScanApi,
  updateAgentNetworkScanApi,
  deleteAgentNetworkScanApi,
  executeInstallationAgentNetworkScanApi,
  getAvailableComputersAgentNetworkScanApi,
  testAgentDomainScanApi,
} from '../../api/agent-network-scan-api'

describe('agent-network-scan-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAgentNetworkScanApi', () => {
    it('posts to /agentnetwork/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 5 })
      const result = await getAgentNetworkScanApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/agentnetwork/search/byqual',
        {},
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 5)
    })

    it('maps objectList through transformAgentNetworkScan', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getAgentNetworkScanApi({}, 10, 0)
      expect(result.items).toHaveLength(2)
      result.items.forEach((item) => expect(item.transformed).toBe(true))
    })

    it('returns empty items when objectList is absent', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getAgentNetworkScanApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('defaults offset to 0 and size to 1000 when not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentNetworkScanApi({}, undefined, undefined)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.offset).toBe(0)
      expect(config.params.size).toBe(1000)
    })

    it('sets notify to false', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentNetworkScanApi({}, 10, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.notify).toBe(false)
    })
  })

  describe('createAgentNetworkScanApi', () => {
    it('posts to /agentnetwork and returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createAgentNetworkScanApi({ name: 'Scan A' })
      expect(api.post).toHaveBeenCalledWith(
        '/agentnetwork',
        expect.objectContaining({ server: true }),
        expect.any(Object)
      )
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateAgentNetworkScanApi', () => {
    it('patches to /agentnetwork/:id and returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await updateAgentNetworkScanApi({ id: 3, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/agentnetwork/3',
        expect.objectContaining({ server: true }),
        expect.any(Object)
      )
      expect(result.transformed).toBe(true)
    })
  })

  describe('deleteAgentNetworkScanApi', () => {
    it('deletes /agentnetwork/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteAgentNetworkScanApi(9)
      expect(api.delete).toHaveBeenCalledWith('/agentnetwork/9', expect.any(Object))
    })
  })

  describe('executeInstallationAgentNetworkScanApi', () => {
    it('posts to /agentnetwork/execute/:action/:id and returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 4 })
      const result = await executeInstallationAgentNetworkScanApi(4, 'install')
      expect(api.post).toHaveBeenCalledWith(
        '/agentnetwork/execute/install/4',
        {},
        expect.any(Object)
      )
      expect(result.transformed).toBe(true)
    })
  })

  describe('getAvailableComputersAgentNetworkScanApi', () => {
    it('posts to /agentnetwork/available/computers and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ adComputerList: [{ hostName: 'pc1' }, { hostName: 'pc2' }] })
      const result = await getAvailableComputersAgentNetworkScanApi({}, {})
      expect(api.post).toHaveBeenCalledWith(
        '/agentnetwork/available/computers',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total')
    })

    it('maps adComputerList through transformAvailableComputer', async () => {
      api.post.mockResolvedValueOnce({ adComputerList: [{ hostName: 'pc1' }] })
      const result = await getAvailableComputersAgentNetworkScanApi({}, {})
      result.items.forEach((item) => expect(item.computerTransformed).toBe(true))
    })

    it('returns empty items when adComputerList is absent', async () => {
      api.post.mockResolvedValueOnce({})
      const result = await getAvailableComputersAgentNetworkScanApi({}, {})
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })

    it('does not include qualDetails when filter has no hostName or excludedHostName', async () => {
      api.post.mockResolvedValueOnce({ adComputerList: [] })
      await getAvailableComputersAgentNetworkScanApi({}, {})
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('includes qualDetails when filter has hostName', async () => {
      api.post.mockResolvedValueOnce({ adComputerList: [] })
      await getAvailableComputersAgentNetworkScanApi({ hostName: ['pc1'] }, {})
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })
  })

  describe('testAgentDomainScanApi', () => {
    it('posts to /test/domainNetwork with transformed config', async () => {
      api.post.mockResolvedValueOnce({})
      await testAgentDomainScanApi({ domainNetworkRest: { domain: 'corp.local' } })
      expect(api.post).toHaveBeenCalledWith(
        '/test/domainNetwork',
        expect.objectContaining({ domainNetworkRest: expect.any(Object) })
      )
    })
  })
})
