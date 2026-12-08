import { describe, it, expect } from 'vitest'
import { transformSoftwareMeter, transformSoftwareMeterForServer } from '@data/software-meter'

describe('software-meter.js', () => {
  describe('transformSoftwareMeter', () => {
    it('maps all fields correctly', () => {
      expect(transformSoftwareMeter({
        id: 1,
        name: 'Chrome Usage',
        agentIds: [10, 20],
        description: 'Track Chrome',
        disabled: false,
        startTime: 1000,
        stopTime: 2000,
        deleteableOob: true,
        updatebleOob: false,
      })).toEqual({
        id: 1,
        name: 'Chrome Usage',
        agentIds: [10, 20],
        description: 'Track Chrome',
        disabled: false,
        startTime: 1000,
        stopTime: 2000,
        canDelete: true,
        canEdit: false,
      })
    })
  })

  describe('transformSoftwareMeterForServer', () => {
    it('maps name, agentIds, description', () => {
      expect(transformSoftwareMeterForServer({
        name: 'Chrome Usage',
        agentIds: [10],
        description: 'Track Chrome',
      })).toEqual({
        name: 'Chrome Usage',
        agentIds: [10],
        description: 'Track Chrome',
      })
    })
  })
})
