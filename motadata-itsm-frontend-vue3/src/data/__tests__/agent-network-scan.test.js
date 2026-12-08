import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

import {
  transformAgentNetworkScan,
  transformAgentNetworkScanForServer,
  transformAvailableComputer,
} from '@data/agent-network-scan'

describe('agent-network-scan.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformAgentNetworkScan', () => {
    it('transforms server data to client format', () => {
      const result = transformAgentNetworkScan({
        id: 1,
        name: 'Scan 1',
        fetchFromDomain: false,
        ipRangeType: 'range',
        agentType: 'windows',
        createdById: 10,
        createdTime: 1000,
        excludeIpListInScan: ['192.168.1.1', '10.0.0.1'],
        hostResolutionType: 'dns',
        description: 'desc',
        credentialIds: [1, 2],
        type: 'IpNetworkRest',
        networkType: 'ip_range_network',
        discoveryEmails: ['a@b.com'],
        pollingEmails: [],
        addAssetToCmdb: true,
        deleteableOob: true,
        updatebleOob: false,
        domainControllerName: 'dc1',
        domainName: 'test.local',
        ou: 'OU=test',
        username: 'admin',
        pollerId: 5,
        password: 'pass',
        pollerCommunication: 'http',
        host: 'host1',
        credentialProfileId: 99,
      })
      expect(result.id).toBe(1)
      expect(result.createdBy).toBe(10)
      expect(result.createdAt).toBe(1000)
      expect(result.excludeIpListInScan).toBe('192.168.1.1,10.0.0.1')
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.userName).toBe('admin')
    })

    it('joins excludeIpListInScan array to string', () => {
      const result = transformAgentNetworkScan({ excludeIpListInScan: ['a', 'b'] })
      expect(result.excludeIpListInScan).toBe('a,b')
    })

    it('handles null excludeIpListInScan', () => {
      const result = transformAgentNetworkScan({ excludeIpListInScan: null })
      expect(result.excludeIpListInScan).toBe('')
    })

    it('includes ipList when present and not fetchFromDomain', () => {
      const result = transformAgentNetworkScan({
        ipList: ['1.1.1.1', '2.2.2.2'],
        fetchFromDomain: false,
      })
      expect(result.ipList).toBe('1.1.1.1,2.2.2.2')
    })

    it('keeps ipList as array when fetchFromDomain is true', () => {
      const result = transformAgentNetworkScan({
        ipList: ['1.1.1.1'],
        fetchFromDomain: true,
      })
      expect(result.ipList).toEqual(['1.1.1.1'])
    })

    it('includes ipRangeStart/ipRangeEnd when present', () => {
      const result = transformAgentNetworkScan({
        ipRangeStart: '10.0.0.1',
        ipRangeEnd: '10.0.0.255',
      })
      expect(result.ipRangeStart).toBe('10.0.0.1')
      expect(result.ipRangeEnd).toBe('10.0.0.255')
    })

    it('omits ipRangeStart/ipRangeEnd when not in source', () => {
      const result = transformAgentNetworkScan({ name: 'test' })
      expect(result).not.toHaveProperty('ipRangeStart')
      expect(result).not.toHaveProperty('ipRangeEnd')
    })
  })

  describe('transformAgentNetworkScanForServer', () => {
    it('transforms domain scan for server', () => {
      const result = transformAgentNetworkScanForServer({
        name: 'Domain Scan',
        fetchFromDomain: true,
        domainControllerName: 'dc1',
        domainName: 'test.local',
        ou: 'OU=test',
        userName: 'admin',
        password: 'pass',
        ipList: ['1.1.1.1'],
        pollerId: 5,
      })
      expect(result.type).toBe('DomainNetworkRest')
      expect(result.networkType).toBe('ip_range_network')
      expect(result.username).toBe('admin')
      expect(result.ipList).toEqual(['1.1.1.1'])
    })

    it('transforms IP scan for server', () => {
      const result = transformAgentNetworkScanForServer({
        name: 'IP Scan',
        fetchFromDomain: false,
        ipRangeType: 'range',
        ipRangeStart: '10.0.0.1',
        ipRangeEnd: '10.0.0.255',
        excludeIpListInScan: '192.168.1.1,10.0.0.1',
        description: 'desc',
        credentialIds: [1],
      })
      expect(result.type).toBe('IpNetworkRest')
      expect(result.excludeIpListInScan).toEqual(['192.168.1.1', '10.0.0.1'])
    })

    it('splits ipList string to array when not fetchFromDomain', () => {
      const result = transformAgentNetworkScanForServer({
        fetchFromDomain: false,
        ipList: '1.1.1.1,2.2.2.2',
      })
      expect(result.ipList).toEqual(['1.1.1.1', '2.2.2.2'])
    })

    it('includes credentialProfileId when present', () => {
      const result = transformAgentNetworkScanForServer({
        fetchFromDomain: false,
        credentialProfileId: 99,
      })
      expect(result.credentialProfileId).toBe(99)
    })
  })

  describe('transformAvailableComputer', () => {
    it('transforms available computer with guid', () => {
      const result = transformAvailableComputer({
        hostName: 'PC-01',
        dn: 'CN=PC-01,OU=Computers',
      })
      expect(result.guid).toBe('mock-guid')
      expect(result.id).toBe('PC-01')
      expect(result.hostName).toBe('PC-01')
      expect(result.name).toBe('PC-01')
      expect(result.dn).toBe('CN=PC-01,OU=Computers')
    })
  })
})
