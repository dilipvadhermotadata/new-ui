import { describe, it, expect } from 'vitest'
import {
  transformComputerForList,
  transformComputerForDetail,
  transformComputerForServer,
} from '../computer'

describe('computer', () => {
  describe('transformComputerForList', () => {
    it('transforms all list fields', () => {
      const input = {
        id: 1,
        name: 'DESKTOP-001',
        hostName: 'desktop001',
        ipAddress: '192.168.1.10',
        pollerId: 5,
        osName: 'Windows 10',
        agentVersion: '2.0.1',
        domainName: 'corp.local',
        lastRefreshCallTime: 1704067200000,
        active: true,
        agentActiveStatus: 'online',
        refreshCycle: 60,
        discoveryCycle: 120,
        meterCycle: 30,
        meterDataCycle: 15,
        redhatRepoSyncCycle: 0,
        usageCount: 100,
        usageDuration: 50000,
        lastUsedTime: 1704000000000,
        servicePack: 'SP1',
        remoteOfficeId: 3,
        language: 'en',
        loggedOnUser: 'admin',
        installedpatch: 50,
        missingpatch: 5,
        tags: ['production'],
        architecture: 'x64',
        healthType: 'healthy',
        osVersion: '10.0.19041',
        lastPatchScanTime: 1704000000000,
        rebootRequired: false,
        patchType: 'windows',
        credentialProfileId: 10,
        credentialProfileName: 'SSH Profile',
        lastLoggedInUser: 'user1',
      }
      const result = transformComputerForList(input)
      expect(result.id).toBe(1)
      expect(result.installedPatch).toBe(50)
      expect(result.missingPatch).toBe(5)
      expect(result.lastLoggedInUser).toBe('user1')
    })

    it('maps installedPatches to installedPatch', () => {
      const input = { installedpatch: 10, missingpatch: 2 }
      const result = transformComputerForList(input)
      expect(result.installedPatch).toBe(10)
      expect(result.missingPatch).toBe(2)
    })

    it('maps the lowercase declined/total patch counts the overview tab reads', () => {
      const result = transformComputerForList({ declinedpatch: 3, totalpatch: 15 })
      expect(result.declinedPatch).toBe(3)
      expect(result.totalPatch).toBe(15)
    })
  })

  describe('transformComputerForDetail', () => {
    it('extends list fields with detail fields', () => {
      const input = {
        id: 1,
        name: 'DESKTOP-001',
        platform: 'windows',
        osIdInSwCatalog: 100,
        lastMonitorCallTime: 1704067200000,
        locationId: 5,
        uuid: 'abc-123',
        patchEnabled: true,
        sysInfo: { cpu: 'Intel' },
        tags: ['prod'],
        osAppIds: [1, 2],
        lastRebootTime: 1704000000000,
        relevantUbuntuVersion: null,
        installedpatch: 50,
        missingpatch: 5,
      }
      const result = transformComputerForDetail(input)
      expect(result.id).toBe(1)
      expect(result.platform).toBe('windows')
      expect(result.uuid).toBe('abc-123')
      expect(result.patchEnabled).toBe(true)
      expect(result.installedPatch).toBe(50)
    })

    it('carries lastLoginDate to the list and the detail sidebar', () => {
      const input = { id: 1, lastLoginDate: 1795789725000 }
      expect(transformComputerForList(input).lastLoginDate).toBe(1795789725000)
      expect(transformComputerForDetail(input).lastLoginDate).toBe(1795789725000)
    })
  })

  describe('transformComputerForServer', () => {
    it('passes through all properties', () => {
      const input = { name: 'PC', ipAddress: '1.2.3.4' }
      const result = transformComputerForServer(input)
      expect(result).toEqual({ name: 'PC', ipAddress: '1.2.3.4' })
    })

    it('defaults description to empty string', () => {
      const input = { name: 'PC', description: null }
      const result = transformComputerForServer(input)
      expect(result.description).toBe('')
    })

    it('preserves description when truthy', () => {
      const input = { description: 'A computer' }
      const result = transformComputerForServer(input)
      expect(result.description).toBe('A computer')
    })

    it('handles empty string description as empty string', () => {
      const input = { description: '' }
      const result = transformComputerForServer(input)
      expect(result.description).toBe('')
    })

    it('does not add description when not present in input', () => {
      const input = { name: 'PC' }
      const result = transformComputerForServer(input)
      expect('description' in result).toBe(false)
    })
  })

  describe('transformComputerForList - null/undefined fields', () => {
    it('handles undefined fields gracefully', () => {
      const result = transformComputerForList({})
      expect(result.id).toBeUndefined()
      expect(result.installedPatch).toBeUndefined()
      expect(result.missingPatch).toBeUndefined()
      expect(result.tags).toBeUndefined()
    })
  })

  describe('transformComputerForDetail - additional fields', () => {
    it('includes relevantUbuntuVersion', () => {
      const result = transformComputerForDetail({
        id: 1,
        relevantUbuntuVersion: '22.04',
        installedpatch: 0,
        missingpatch: 0,
      })
      expect(result.relevantUbuntuVersion).toBe('22.04')
    })

    it('handles null relevantUbuntuVersion', () => {
      const result = transformComputerForDetail({
        id: 1,
        relevantUbuntuVersion: null,
        installedpatch: 0,
        missingpatch: 0,
      })
      expect(result.relevantUbuntuVersion).toBeNull()
    })

    // CRED_001 §9 — Return State: the detail page prefills Username from the
    // saved macOS Administrator credential. EndPointViewRest never includes a
    // password field, so only adminUserName needs to survive this transform.
    it('passes through adminUserName for the Credential drawer return state', () => {
      const result = transformComputerForDetail({ id: 1, adminUserName: 'administrator' })
      expect(result.adminUserName).toBe('administrator')
    })

    it('leaves adminUserName undefined when no credential is saved', () => {
      const result = transformComputerForDetail({ id: 1 })
      expect(result.adminUserName).toBeUndefined()
    })
  })
})
