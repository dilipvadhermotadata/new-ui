import { describe, it, expect, vi } from 'vitest'

vi.mock('@data/report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => ({
    ...s,
    scheduleForServer: true,
  })),
  transformFlotoSchedule: vi.fn((t) => ({ scheduleType: 'daily' })),
}))

vi.mock('lodash/omit', () => ({
  default: vi.fn((obj, keys) => {
    const result = { ...obj }
    keys.forEach((k) => delete result[k])
    return result
  }),
}))

vi.mock('../task', () => ({
  transformTaskForServer: vi.fn((t) => ({
    ...t,
    taskForServer: true,
    notifyBeforeHours: t.notifyBeforeHours,
    notifyBeforeHoursTimeUnit: t.notifyBeforeHoursTimeUnit,
  })),
  transformTask: vi.fn((t) => ({ ...t, taskTransformed: true })),
}))

import {
  transformAutoTaskCreateForList,
  transformAutoTaskCreateForServer,
  transformAutoTaskCreate,
} from '../auto-task-create'

describe('auto-task-create', () => {
  describe('transformAutoTaskCreateForList', () => {
    it('transforms list fields with schedule', () => {
      const input = {
        id: 1,
        name: 'Auto Task 1',
        subject: 'Weekly Backup',
        nextFireTime: 1704067200000,
        lastFiredTime: 1704000000000,
        disabled: false,
      }
      const result = transformAutoTaskCreateForList(input)
      expect(result.id).toBe(1)
      expect(result.name).toBe('Auto Task 1')
      expect(result.enabled).toBe(true)
      expect(result.scheduleType).toBe('daily')
    })

    it('inverts disabled to enabled', () => {
      const input = { disabled: true }
      expect(transformAutoTaskCreateForList(input).enabled).toBe(false)
    })
  })

  describe('transformAutoTaskCreateForServer', () => {
    it('combines task transform with schedule, omitting notify fields', () => {
      const input = {
        name: 'Auto Task',
        enabled: true,
        flotoSchedule: { type: 'daily' },
        notifyBeforeHours: 24,
        notifyBeforeHoursTimeUnit: 'hours',
        notifyBeforeForSchedule: 48,
        notifyBeforeHoursTimeUnitForSchedule: 'hours',
      }
      const result = transformAutoTaskCreateForServer(input)
      // Omit removes original notifyBeforeHours/notifyBeforeHoursTimeUnit
      expect(result).not.toHaveProperty('notifyBeforeHours')
      // Task-specific fields renamed
      expect(result.notifyBeforeHoursForTask).toBe(24)
      expect(result.notifyBeforeHoursTimeUnitForTask).toBe('hours')
      // Schedule-specific fields
      expect(result.notifyBefore).toBe(48)
      expect(result.notifyBeforeHoursTimeUnit).toBe('hours')
      expect(result.disabled).toBe(false)
      expect(result.flotoSchedule.scheduleForServer).toBe(true)
    })
  })

  describe('transformAutoTaskCreate', () => {
    it('combines task transform with schedule', () => {
      const input = {
        disabled: false,
        notifyBeforeHoursForTask: 12,
        notifyBeforeHoursTimeUnitForTask: 'hours',
        notifyBefore: 24,
        notifyBeforeHoursTimeUnit: 'hours',
        fieldValueDetails: { 1001: 'custom' },
      }
      const result = transformAutoTaskCreate(input)
      expect(result.taskTransformed).toBe(true)
      expect(result.enabled).toBe(true)
      expect(result.notifyBeforeHours).toBe(12)
      expect(result.notifyBeforeForSchedule).toBe(24)
      expect(result[1001]).toBe('custom')
    })

    it('handles missing fieldValueDetails', () => {
      const input = { disabled: true }
      const result = transformAutoTaskCreate(input)
      expect(result.enabled).toBe(false)
    })
  })
})
