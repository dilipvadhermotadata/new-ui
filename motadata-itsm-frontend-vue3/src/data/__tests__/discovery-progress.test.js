import { describe, it, expect } from 'vitest'
import {
  transformDiscoveryProgressForList,
  transformDiscoveryProgressHistoryForList,
} from '../discovery-progress'

describe('discovery-progress', () => {
  describe('transformDiscoveryProgressForList', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        name: 'Network Scan 1',
        networkId: 10,
        networkName: 'Office',
        scanPurpose: 'audit',
        networkScanType: 'full',
        networkScanStartDate: '2025-01-01',
        networkScanEndDate: '2025-01-02',
        networkScanSubmittedBy: 'admin',
        status: 'completed',
        totalAssets: 100,
        pingableAssets: 80,
        windowsAssets: 40,
        linuxAssets: 30,
        snmpAssets: 10,
        discoveredAssets: 75,
        vmwareAssets: 5,
        notDiscoveredAssets: 25,
        uuid: 'abc-123',
        report: 'report-data',
        createdById: 5,
        createdTime: 1704067200000,
        inActive: false,
        updatebleOob: true,
        deleteableOob: false,
        awsDatabaseAssets: 2,
        awsEc2Assets: 3,
        awsS3Assets: 1,
        azureDatabaseAssets: 4,
        azureStorageAssets: 2,
        azureVmAssets: 5,
        cloudType: 'aws',
        authPreference: 'key',
      }
      const result = transformDiscoveryProgressForList(input)
      expect(result.id).toBe(1)
      expect(result.notPingableAssets).toBe(20)
      expect(result.owner).toBe(5)
      expect(result.createdAt).toBe(1704067200000)
      expect(result.enabled).toBe(false)
      expect(result.canEdit).toBe(true)
      expect(result.canDelete).toBe(false)
      expect(result.cloudType).toBe('aws')
    })

    it('computes notPingableAssets correctly', () => {
      const input = {
        totalAssets: 50,
        pingableAssets: 30,
        createdById: 1,
        createdTime: 0,
        inActive: false,
        updatebleOob: false,
        deleteableOob: false,
      }
      const result = transformDiscoveryProgressForList(input)
      expect(result.notPingableAssets).toBe(20)
    })
  })

  describe('transformDiscoveryProgressHistoryForList', () => {
    it('transforms all fields', () => {
      const input = {
        id: 10,
        name: 'Discovery 1',
        discoveryProgressDataId: 1,
        assetName: 'Server A',
        ipAddress: '192.168.1.1',
        icmp: true,
        resourceId: 100,
        discovered: true,
        errorLog: '',
        cloudServiceType: 'ec2',
        azureServiceType: 'vm',
        awsServiceType: 's3',
        cloudAssetName: 'cloud-server',
        createdById: 5,
        createdTime: 1704067200000,
        inActive: false,
        updatebleOob: true,
        deleteableOob: false,
      }
      const result = transformDiscoveryProgressHistoryForList(input)
      expect(result.id).toBe(10)
      expect(result.ping).toBe(true)
      expect(result.owner).toBe(5)
      expect(result.createdAt).toBe(1704067200000)
    })

    it('maps icmp to ping', () => {
      const input = {
        icmp: false,
        createdById: 1,
        createdTime: 0,
        inActive: false,
        updatebleOob: false,
        deleteableOob: false,
      }
      const result = transformDiscoveryProgressHistoryForList(input)
      expect(result.ping).toBe(false)
    })
  })
})
