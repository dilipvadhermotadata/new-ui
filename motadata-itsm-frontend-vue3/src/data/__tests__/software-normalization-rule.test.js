import { describe, it, expect, vi } from 'vitest'

vi.mock('../qualification', () => ({
  transformQualification: vi.fn((q) => ({ ...q, qualTransformed: true })),
  transformQualificationForServer: vi.fn((q) => ({
    ...q,
    qualForServer: true,
  })),
}))

vi.mock('../report', () => ({
  ScheduleTypeMap: { daily: 'FlotoDailyScheduleRest' },
  tranformFlotoScheduleForServer: vi.fn((s) => ({
    ...s,
    scheduleForServer: true,
  })),
  transformFlotoSchedule: vi.fn((t) => ({ scheduleType: 'daily' })),
}))

vi.mock('../action', () => ({
  transformAction: vi.fn((a) => ({ ...a, actionTransformed: true })),
  transformActionForServer: vi.fn((a) => ({
    ...a,
    actionForServer: true,
  })),
}))

import {
  transformSoftwareNormalizationRule,
  transformSoftwareNormalizationRuleForServer,
  transformSchedule,
  transformScheduleForServer,
} from '../software-normalization-rule'

describe('software-normalization-rule', () => {
  describe('transformSoftwareNormalizationRule', () => {
    it('transforms all fields', () => {
      const input = {
        id: 1,
        name: 'Normalize Chrome',
        qualification: { groups: [{ id: 1 }], operators: ['and'] },
        actions: [{ type: 'rename' }],
        description: 'Normalizes Chrome versions',
        disabled: false,
        runOnNextJob: true,
        ruleType: 'normalization',
        createdById: 5,
        createdTime: 1704067200000,
        deleteableOob: true,
        updatebleOob: false,
      }
      const result = transformSoftwareNormalizationRule(input)
      expect(result.id).toBe(1)
      expect(result.enabled).toBe(true)
      expect(result.qualifications.qualTransformed).toBe(true)
      expect(result.actions[0].actionTransformed).toBe(true)
      expect(result.createdBy).toBe(5)
      expect(result.createdAt).toBe(1704067200000)
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
    })

    it('uses default qualification when missing', () => {
      const input = { qualification: null, deleteableOob: false, updatebleOob: false }
      const result = transformSoftwareNormalizationRule(input)
      expect(result.qualifications.groups).toEqual([])
    })
  })

  describe('transformSoftwareNormalizationRuleForServer', () => {
    it('transforms for server', () => {
      const input = {
        name: 'Rule',
        qualifications: { groups: [{ id: 1 }] },
        actions: [{ type: 'rename' }],
        description: 'desc',
        enabled: true,
        runOnNextJob: false,
        ruleType: 'normalization',
      }
      const result = transformSoftwareNormalizationRuleForServer(input)
      expect(result.disabled).toBe(false)
      expect(result.qualification.qualForServer).toBe(true)
      expect(result.actions[0].actionForServer).toBe(true)
    })
  })

  describe('transformSchedule', () => {
    it('transforms schedule fields', () => {
      const input = {
        id: 1,
        name: 'Daily Scan',
        disabled: false,
        jobStatus: 'active',
        type: 'normalization',
        updatebleOob: true,
        deleteableOob: false,
        lastRunTime: 1704067200000,
      }
      const result = transformSchedule(input)
      expect(result.id).toBe(1)
      expect(result.enabled).toBe(true)
      expect(result.scheduleType).toBe('daily')
      expect(result.canEdit).toBe(true)
      expect(result.canDelete).toBe(false)
      expect(result.lastRunTime).toBe(1704067200000)
    })
  })

  describe('transformScheduleForServer', () => {
    it('transforms for server', () => {
      const input = {
        id: 1,
        name: 'Daily Scan',
        enabled: true,
        type: 'normalization',
        frequency: 'daily',
      }
      const result = transformScheduleForServer(input)
      expect(result.disabled).toBe(false)
      expect(result.flotoSchedule.scheduleForServer).toBe(true)
    })

    it('throws for unknown frequency', () => {
      const input = { frequency: 'unknown', enabled: true }
      expect(() => transformScheduleForServer(input)).toThrow(
        'unknown is not found in map'
      )
    })
  })
})
