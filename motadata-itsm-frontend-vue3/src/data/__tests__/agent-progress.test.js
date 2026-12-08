import { describe, it, expect } from 'vitest'
import {
  transformAgentProgressForList,
  transformAgentProgressHistoryForList,
} from '../agent-progress'

describe('agent-progress', () => {
  describe('transformAgentProgressForList', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        name: 'Agent Deploy Job',
        action: 'install',
        networkId: 10,
        networkName: 'Office Network',
        networkScanStartDate: '2025-01-01',
        networkScanEndDate: '2025-01-02',
        networkScanSubmittedBy: 'admin',
        status: 'completed',
        totalCount: 100,
        successCount: 90,
        failedCount: 10,
        windowsCount: 50,
        macCount: 30,
        unixCount: 20,
        windowsSuccessCount: 45,
        macSuccessCount: 28,
        unixSuccessCount: 17,
        windowsFailedCount: 5,
        macFailedCount: 2,
        report: 'report-data',
        unixFailedCount: 3,
        createdById: 5,
        createdTime: 1704067200000,
        inActive: false,
        updatebleOob: true,
        deleteableOob: false,
        credentialProfileId: 20,
        credentialProfileName: 'SSH Profile',
      }
      const result = transformAgentProgressForList(input)
      expect(result).toEqual({
        id: 1,
        name: 'Agent Deploy Job',
        action: 'install',
        networkId: 10,
        networkName: 'Office Network',
        networkScanStartDate: '2025-01-01',
        networkScanEndDate: '2025-01-02',
        networkScanSubmittedBy: 'admin',
        status: 'completed',
        totalCount: 100,
        successCount: 90,
        failedCount: 10,
        windowsCount: 50,
        macCount: 30,
        unixCount: 20,
        windowsSuccessCount: 45,
        macSuccessCount: 28,
        unixSuccessCount: 17,
        windowsFailedCount: 5,
        macFailedCount: 2,
        report: 'report-data',
        unixFailedCount: 3,
        owner: 5,
        createdAt: 1704067200000,
        enabled: false,
        canEdit: true,
        canDelete: false,
        credentialProfileId: 20,
        credentialProfileName: 'SSH Profile',
      })
    })

    it('maps createdById to owner and createdTime to createdAt', () => {
      const input = {
        createdById: 42,
        createdTime: 999,
        inActive: true,
        updatebleOob: false,
        deleteableOob: true,
      }
      const result = transformAgentProgressForList(input)
      expect(result.owner).toBe(42)
      expect(result.createdAt).toBe(999)
      expect(result.enabled).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.canDelete).toBe(true)
    })
  })

  describe('transformAgentProgressHistoryForList', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 10,
        ipAddress: '192.168.1.1',
        errorLog: 'connection timeout',
        arch: 'x86_64',
        platform: 'windows',
        osName: 'Windows 10',
        agentId: 'agent-001',
        status: 'failed',
        createdById: 5,
        createdTime: 1704067200000,
        inActive: false,
        updatebleOob: true,
        deleteableOob: false,
        windowsSuccessCount: 10,
        macSuccessCount: 5,
        unixSuccessCount: 3,
        windowsFailedCount: 2,
        macFailedCount: 1,
        unixFailedCount: 0,
      }
      const result = transformAgentProgressHistoryForList(input)
      expect(result).toEqual({
        id: 10,
        ipAddress: '192.168.1.1',
        errorLog: 'connection timeout',
        arch: 'x86_64',
        platform: 'windows',
        osName: 'Windows 10',
        agentID: 'agent-001',
        status: 'failed',
        owner: 5,
        createdAt: 1704067200000,
        enabled: false,
        canEdit: true,
        canDelete: false,
        windowsSuccessCount: 10,
        macSuccessCount: 5,
        unixSuccessCount: 3,
        windowsFailedCount: 2,
        macFailedCount: 1,
        unixFailedCount: 0,
      })
    })

    it('maps agentId to agentID', () => {
      const input = {
        agentId: 'abc-123',
        createdById: 1,
        createdTime: 0,
        inActive: false,
        updatebleOob: false,
        deleteableOob: false,
      }
      const result = transformAgentProgressHistoryForList(input)
      expect(result.agentID).toBe('abc-123')
    })
  })
})
