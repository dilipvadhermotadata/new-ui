import { describe, it, expect } from 'vitest'
import { transformWorkLog, transformWorkLogForServer } from '@data/worklog'

describe('worklog.js', () => {
  describe('transformWorkLog', () => {
    it('maps all fields correctly', () => {
      const result = transformWorkLog({
        id: 1,
        technicianId: 10,
        description: 'Worked on issue',
        startTime: 1700000000,
        endTime: 1700003600,
        createdTime: 1700000000,
        timeBasedWorkLog: true,
        workLogState: 'running',
        timeTaken: 3600,
      })
      expect(result).toEqual({
        id: 1,
        technicianId: 10,
        description: 'Worked on issue',
        timeRange: { startTime: 1700000000, endTime: 1700003600 },
        createdAt: 1700000000,
        timeBasedWorkLog: true,
        workLogState: 'running',
        timeTaken: 3600,
      })
    })

    it('defaults description to empty string when null', () => {
      expect(transformWorkLog({ description: null }).description).toBe('')
    })
  })

  describe('transformWorkLogForServer', () => {
    it('includes workLogState when timeBasedWorkLog is true', () => {
      const result = transformWorkLogForServer({
        id: 1,
        technicianId: 10,
        description: 'Desc',
        timeBasedWorkLog: true,
        workLogState: 'running',
        timeRange: { startTime: 100, endTime: 200 },
      })
      expect(result.workLogState).toBe('running')
      expect(result).not.toHaveProperty('startTime')
      expect(result).not.toHaveProperty('endTime')
    })

    it('includes startTime and endTime when timeBasedWorkLog is false', () => {
      const result = transformWorkLogForServer({
        id: 1,
        technicianId: 10,
        description: 'Desc',
        timeBasedWorkLog: false,
        timeRange: { startTime: 100, endTime: 200 },
      })
      expect(result.startTime).toBe(100)
      expect(result.endTime).toBe(200)
      expect(result).not.toHaveProperty('workLogState')
    })

    it('passes through id and technicianId', () => {
      const result = transformWorkLogForServer({
        id: 42,
        technicianId: 99,
        description: 'Test',
        timeBasedWorkLog: true,
        workLogState: 'paused',
        timeRange: { startTime: 0, endTime: 0 },
      })
      expect(result.id).toBe(42)
      expect(result.technicianId).toBe(99)
    })
  })

  describe('transformWorkLog - edge cases', () => {
    it('defaults description to empty string when undefined', () => {
      expect(transformWorkLog({ description: undefined }).description).toBe('')
    })

    it('maps timeRange fields', () => {
      const result = transformWorkLog({ startTime: 100, endTime: 200 })
      expect(result.timeRange).toEqual({ startTime: 100, endTime: 200 })
    })

    it('maps timeTaken and workLogState', () => {
      const result = transformWorkLog({ timeTaken: 3600, workLogState: 'completed' })
      expect(result.timeTaken).toBe(3600)
      expect(result.workLogState).toBe('completed')
    })
  })
})
