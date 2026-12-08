import { describe, it, expect } from 'vitest'
import { transformWatcher, transformWatcherForServer } from '@data/watcher'

describe('watcher.js', () => {
  describe('transformWatcher', () => {
    it('maps technicianIds and technicianGroupIds', () => {
      const result = transformWatcher({
        technicianIds: [1, 2],
        technicianGroupIds: [10, 20],
      })
      expect(result).toEqual({
        technicians: [1, 2],
        technicianGroups: [10, 20],
      })
    })

    it('defaults technicians to empty array when technicianIds is undefined', () => {
      expect(transformWatcher({}).technicians).toEqual([])
    })

    it('defaults technicianGroups to empty array when technicianGroupIds is undefined', () => {
      expect(transformWatcher({}).technicianGroups).toEqual([])
    })
  })

  describe('transformWatcherForServer', () => {
    it('maps technicians and technicianGroups back to server format', () => {
      const result = transformWatcherForServer({
        technicians: [1, 2],
        technicianGroups: [10, 20],
      })
      expect(result).toEqual({
        technicianIds: [1, 2],
        technicianGroupIds: [10, 20],
      })
    })
  })
})
