import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@data/user', () => ({
  transformUserForVuex: vi.fn((u) => ({ ...u, transformed: true })),
}))

import {
  transformPatchForList,
  transformPatchForDetail,
  transformPatchForServer,
  transformAutoPatchForList,
  transformAutoPatchForServer,
  transformAutoTestDeployment,
  transformOsApplicationForList,
  transformPatchCommandForList,
  transformRemoteOfficeSummary,
  transformExecutionStatusCount,
  transformExecutionStatusSummary,
  transformPatchAnalyticsTab,
  transformAutoPatchAnalyticsTab,
  transformAutoPatchTestAnalyticsTab,
} from '@data/patch'

describe('patch.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformPatchForList', () => {
    it('transforms patch for list', () => {
      const result = transformPatchForList({
        id: 1,
        name: 'KB12345',
        title: 'Security Update',
        uuid: 'uuid-1',
        type: 'security',
        releaseDate: 1000,
        platform: 'windows',
        deleteableOob: true,
        updatebleOob: false,
        createdTime: 2000,
        updatedTime: 3000,
        patchType: 'os',
        createdById: 5,
        updatedById: 6,
        updatedByName: 'Admin',
      })
      expect(result.guid).toBe('mock-guid')
      expect(result.id).toBe(1)
      expect(result.displayName).toBe('Security Update')
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.createdAt).toBe(2000)
      // the list api never sends resolvedCves — it is resolved per KB on a single patch fetch
      expect(result.resolvedCves).toBeUndefined()
    })
  })

  describe('transformPatchForDetail', () => {
    it('extends list transform with detail fields', () => {
      const result = transformPatchForDetail({
        id: 1,
        name: 'KB12345',
        title: 'Update',
        manuallyProvided: false,
        affectedProducts: ['Windows 10'],
        affectedOs: ['Win10'],
        platform: 'windows',
        size: 1024,
        downloadUrl: 'https://example.com',
      })
      expect(result.manuallyProvided).toBe(false)
      expect(result.affectedProducts).toEqual(['Windows 10'])
      expect(result.platform).toBe('windows')
      expect(result.size).toBe(1024)
      expect(result.downloadUrl).toBe('https://example.com')
    })

    it('keeps the resolvedCves the single patch fetch sends', () => {
      const result = transformPatchForDetail({
        id: 1,
        resolvedCves: 'CVE-2024-0001,CVE-2024-0004',
      })
      expect(result.resolvedCves).toBe('CVE-2024-0001,CVE-2024-0004')
    })

    it('defaults resolvedCves to empty when the patch maps to no CVE', () => {
      const result = transformPatchForDetail({ id: 1 })
      expect(result.resolvedCves).toBe('')
    })
  })

  describe('transformPatchForServer', () => {
    it('excludes guid and transforms approvalStatus', () => {
      const result = transformPatchForServer({
        guid: 'g1',
        id: 1,
        name: 'KB12345',
        approvalStatus: 'approved',
        description: 'desc',
      })
      expect(result.guid).toBeUndefined()
      expect(result.patchApprovalStatus).toBe('approved')
      expect(result.description).toBe('desc')
    })

    it('defaults empty description', () => {
      const result = transformPatchForServer({
        description: '',
      })
      expect(result.description).toBe('')
    })
  })

  describe('transformAutoPatchForList', () => {
    it('transforms auto patch with inclusion_app', () => {
      const result = transformAutoPatchForList({
        id: 1,
        name: 'Auto Patch',
        disabled: false,
        appSelectionType: 'inclusion_app',
        inclusionOsAppIds: [1, 2],
      })
      expect(result.enabled).toBe(true)
      expect(result.osApplicationIds).toEqual([1, 2])
    })

    it('transforms auto patch with exclusion_app', () => {
      const result = transformAutoPatchForList({
        id: 1,
        disabled: true,
        appSelectionType: 'exclusion_app',
        exclusionOsAppIds: [3],
      })
      expect(result.enabled).toBe(false)
      expect(result.osApplicationIds).toEqual([3])
    })
  })

  describe('transformAutoPatchForServer', () => {
    it('transforms with inclusion_app', () => {
      const result = transformAutoPatchForServer({
        name: 'Auto',
        appSelectionType: 'inclusion_app',
        osApplicationIds: [1],
      })
      expect(result.inclusionOsAppIds).toEqual([1])
      expect(result.exclusionOsAppIds).toBeUndefined()
    })
  })

  describe('transformAutoTestDeployment', () => {
    it('transforms auto test deployment', () => {
      const result = transformAutoTestDeployment({
        id: 1,
        name: 'Test',
        displayName: 'Test Deploy',
        approvalStatus: 'approved',
        testStatus: 'passed',
        createdTime: 1000,
      })
      expect(result.status).toBe('approved')
      expect(result.testStatus).toBe('passed')
    })
  })

  describe('transformOsApplicationForList', () => {
    it('transforms OS application', () => {
      const result = transformOsApplicationForList({
        id: 1,
        name: 'Windows 10',
        productCode: 'win10',
        platform: 'windows',
      })
      expect(result.name).toBe('Windows 10')
    })
  })

  describe('transformPatchCommandForList', () => {
    it('transforms patch command', () => {
      const result = transformPatchCommandForList({
        id: 1,
        refId: 10,
        agentId: 5,
        agentName: 'Agent 1',
        configIdentifierName: 'Config',
        result: 'success',
        createdTime: 1000,
        updatedTime: 2000,
      })
      expect(result.configName).toBe('Config')
      expect(result.createdAt).toBe(1000)
      expect(result.updatedAt).toBe(2000)
    })
  })

  describe('transformExecutionStatusSummary', () => {
    it('lowercases the dimension key and renames the count wrapper', () => {
      const result = transformExecutionStatusSummary({
        Windows: { statusData: { successful: 5, failed: 2, total: 7 }, successRate: 71 },
      })
      expect(result.windows.successRate).toBe(71)
      expect(result.windows.statusdata).toEqual({ successful: 5, failed: 2, total: 7 })
    })

    it('skips null dimension data', () => {
      expect(transformExecutionStatusSummary({ Windows: null }).windows).toBeUndefined()
    })

    it('handles empty input', () => {
      expect(Object.keys(transformExecutionStatusSummary({}))).toHaveLength(0)
    })
  })

  describe('transformExecutionStatusCount', () => {
    it('renames statusData and keeps the success rate', () => {
      const result = transformExecutionStatusCount({
        statusData: { successful: 10 },
        successRate: 90,
      })
      expect(result.statusdata).toEqual({ successful: 10 })
      expect(result.successRate).toBe(90)
    })

    it('defaults to an empty count map and a zero success rate', () => {
      const result = transformExecutionStatusCount({})
      expect(result.statusdata).toEqual({})
      expect(result.successRate).toBe(0)
    })
  })

  describe('transformPatchAnalyticsTab', () => {
    it('transforms analytics tab', () => {
      const result = transformPatchAnalyticsTab({
        executionStatusWiseCount: { statusData: { successful: 10 }, successRate: 80 },
        totalDevices: 50,
      })
      expect(result.totalDevices).toBe(50)
      expect(result.executionStatusWiseCount.statusdata).toEqual({ successful: 10 })
      expect(result.executionStatusWiseCount.successRate).toBe(80)
      expect(result.globalSummary).toBeUndefined()
    })

    it('handles empty input', () => {
      const result = transformPatchAnalyticsTab()
      expect(result.totalDevices).toBe(0)
    })
  })

  describe('transformRemoteOfficeSummary', () => {
    it('keeps the execution status counts verbatim', () => {
      const result = transformRemoteOfficeSummary({
        101: { successful: 10, failed: 2, installing: 1, other: 3, total: 16, success_rate: 83 },
      })
      expect(result['101'].successRate).toBe(83)
      expect(result['101'].statusdata).toEqual({
        successful: 10,
        failed: 2,
        installing: 1,
        other: 3,
        total: 16,
        success_rate: 83,
      })
    })

    it('defaults successRate to 0 when the server omits it', () => {
      const result = transformRemoteOfficeSummary({ 101: { successful: 1 } })
      expect(result['101'].successRate).toBe(0)
    })

    it('handles empty input', () => {
      const result = transformRemoteOfficeSummary({})
      expect(Object.keys(result)).toHaveLength(0)
    })
  })

  describe('transformAutoPatchAnalyticsTab', () => {
    it('transforms auto patch analytics', () => {
      const result = transformAutoPatchAnalyticsTab({
        success_rate: 85,
        totalPatches: 100,
        totalDevices: 50,
        pendingCount: 5,
        failedCount: 3,
        expiredCount: 2,
        deploymentStatusWiseCount: { success: 90 },
        severityWiseCount: { critical: 10 },
        remoteOfficeWiseCount: { 101: { success: 5 } },
      })
      expect(result.patchSuccessRate).toBe(85)
      expect(result.patchesDeployed).toBe(100)
      expect(result.devicesPatched).toBe(50)
      expect(result.remoteOfficeIds).toContain(101)
    })

    it('handles empty input', () => {
      const result = transformAutoPatchAnalyticsTab({})
      expect(result.patchSuccessRate).toBe(0)
      expect(result.patchesDeployed).toBe(0)
    })
  })

  describe('transformAutoPatchTestAnalyticsTab', () => {
    it('transforms auto patch test analytics', () => {
      const result = transformAutoPatchTestAnalyticsTab({
        totalPatches: 50,
        successfullyTested: 40,
        failedTests: 5,
        inProgressTests: 3,
        inProgressDeployments: 2,
        autoApproved: 80,
        deploymentStatusWiseCount: { success: 40 },
        remoteOfficeWiseCount: { 201: { success: 10 } },
        severityWiseCount: { critical: 3 },
      })
      expect(result.patchesTested).toBe(50)
      expect(result.successfullyTested).toBe(40)
      expect(result.autoApprovedPercentage).toBe(80)
      expect(result.remoteOfficeIds).toContain(201)
    })

    it('handles empty input', () => {
      const result = transformAutoPatchTestAnalyticsTab({})
      expect(result.patchesTested).toBe(0)
    })
  })

  describe('transformPatchForServer - edge cases', () => {
    it('does not include approvalStatus when not present', () => {
      const result = transformPatchForServer({
        id: 1,
        name: 'KB123',
      })
      expect(result.patchApprovalStatus).toBeUndefined()
      expect(result.id).toBe(1)
    })
  })

  describe('transformAutoPatchForServer - exclusion_app branch', () => {
    it('transforms with exclusion_app', () => {
      const result = transformAutoPatchForServer({
        name: 'Auto',
        appSelectionType: 'exclusion_app',
        osApplicationIds: [3, 4],
      })
      expect(result.exclusionOsAppIds).toEqual([3, 4])
      expect(result.inclusionOsAppIds).toBeUndefined()
    })
  })

  describe('transformAutoPatchForList - no appSelectionType', () => {
    it('defaults to exclusionOsAppIds when appSelectionType is not inclusion_app', () => {
      const result = transformAutoPatchForList({
        id: 1,
        appSelectionType: 'other',
        exclusionOsAppIds: [5],
      })
      expect(result.osApplicationIds).toEqual([5])
    })
  })

  describe('transformStatusData (via globalSummary)', () => {
    it('transforms all status data fields from snake_case', () => {
      const { globalSummary } = transformAutoPatchAnalyticsTab({
        deploymentStatusWiseCount: {
          yet_to_receive: 1,
          success: 2,
          failed: 3,
          cancelled: 4,
          not_applicable: 5,
          not_ready: 6,
          partially_installed: 7,
          received: 8,
          resolving_dependency: 9,
          other: 10,
          draft: 11,
          ready_to_deploy: 12,
          in_progress: 13,
          completed: 14,
          expired: 15,
          partial_completed: 16,
          total: 17,
        },
      })
      expect(globalSummary.yetToReceive).toBe(1)
      expect(globalSummary.success).toBe(2)
      expect(globalSummary.failed).toBe(3)
      expect(globalSummary.cancelled).toBe(4)
      expect(globalSummary.notApplicable).toBe(5)
      expect(globalSummary.partiallyInstalled).toBe(7)
      expect(globalSummary.readyToDeploy).toBe(12)
      expect(globalSummary.inProgress).toBe(13)
      expect(globalSummary.partialCompleted).toBe(16)
      expect(globalSummary.total).toBe(17)
    })

    it('skips null office data', () => {
      const result = transformRemoteOfficeSummary({ 101: null })
      expect(result['101']).toBeUndefined()
    })
  })

  describe('transformPatchForList - all fields', () => {
    it('maps approvalStatus from patchApprovalStatus', () => {
      const result = transformPatchForList({
        id: 1,
        patchApprovalStatus: 'approved',
        updatedById: 1,
        updatedByName: 'A',
      })
      expect(result.approvalStatus).toBe('approved')
    })
  })
})
