import { describe, it, expect, vi } from 'vitest'

vi.mock('moment', () => {
  const mockMoment = vi.fn(() => ({
    valueOf: vi.fn(() => 1704067200000),
  }))
  mockMoment.default = mockMoment
  return { default: mockMoment }
})

vi.mock('../remote-deployment', () => ({
  transformComputerScopeRests: vi.fn((c) =>
    (c || []).map((s) => ({ ...s, transformed: true }))
  ),
  transformComputerScopeRestsForServer: vi.fn((c) =>
    (c || []).map((s) => ({ ...s, forServer: true }))
  ),
}))

vi.mock('@data/report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => ({
    ...s,
    scheduleForServer: true,
  })),
  transformFlotoSchedule: vi.fn(() => ({ scheduleType: 'daily' })),
}))

import {
  transformAutoPatchDeploymentList,
  transformAutoPatchDeploymentForServer,
} from '../automatic-patch-deployment'

describe('automatic-patch-deployment', () => {
  describe('transformAutoPatchDeploymentList', () => {
    it('transforms with inclusion_app selection', () => {
      const input = {
        id: 1,
        name: 'Auto Patch',
        displayName: 'Auto Patch Deploy',
        lastRunTime: 1704000000000,
        nextRunTime: 1704100000000,
        disabled: false,
        patchUpdateCategories: ['security'],
        patchSeverities: ['critical'],
        platform: 'windows',
        appSelectionType: 'inclusion_app',
        deploymentPolicyId: 5,
        notifiedTechnician: [1],
        afterApprovalDays: 7,
        expireAfter: 30,
        expireAfterTimeUnit: 'days',
        flotoSchedule: { recurringStartHour: 3 },
        agentIds: [10],
        computerScopeRests: [{ id: 1 }],
        inclusionOsAppIds: [100, 200],
        totalInstallations: 50,
        updatedTime: 1704067200000,
        createdTime: 1704000000000,
      }
      const result = transformAutoPatchDeploymentList(input)
      expect(result.id).toBe(1)
      expect(result.recurringStartHour).toBe(3)
      expect(result.osApplicationIds).toEqual([100, 200])
      expect(result.computerScopeRests[0].transformed).toBe(true)
      expect(result.updatedAt).toBe(1704067200000)
      expect(result.scheduleType).toBe('daily')
    })

    it('uses exclusionOsAppIds for non-inclusion type', () => {
      const input = {
        appSelectionType: 'exclusion_app',
        exclusionOsAppIds: [300],
        computerScopeRests: [],
        flotoSchedule: null,
      }
      const result = transformAutoPatchDeploymentList(input)
      expect(result.osApplicationIds).toEqual([300])
    })

    it('sets recurringStartHour to 0 when no flotoSchedule', () => {
      const input = { computerScopeRests: [], flotoSchedule: null }
      const result = transformAutoPatchDeploymentList(input)
      expect(result.recurringStartHour).toBe(0)
    })
  })

  describe('transformAutoPatchDeploymentForServer', () => {
    it('transforms for server with inclusion_app', () => {
      const input = {
        id: 1,
        name: 'Auto Patch',
        appSelectionType: 'inclusion_app',
        osApplicationIds: [100],
        computerScopeRests: [{ id: 1 }],
        recurringStartHour: 3,
      }
      const result = transformAutoPatchDeploymentForServer(input)
      expect(result.inclusionOsAppIds).toEqual([100])
      expect(result).not.toHaveProperty('exclusionOsAppIds')
      expect(result.computerScopeRests[0].forServer).toBe(true)
      expect(result.flotoSchedule.scheduleForServer).toBe(true)
    })

    it('uses exclusionOsAppIds for non-inclusion type', () => {
      const input = {
        appSelectionType: 'exclusion_app',
        osApplicationIds: [300],
      }
      const result = transformAutoPatchDeploymentForServer(input)
      expect(result.exclusionOsAppIds).toEqual([300])
    })
  })
})
