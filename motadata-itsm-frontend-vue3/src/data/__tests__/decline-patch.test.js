import { describe, it, expect } from 'vitest'
import { transformDeclinePatch, transformDeclinePatchForServer } from '@data/decline-patch'

describe('decline-patch.js', () => {
  const input = {
    id: 1,
    name: 'Decline KB123',
    description: 'Not needed',
    includeAllComuters: true,
    computerGroupIds: [1, 2],
    platform: 'windows',
    patchApplicationAndSeverityInfo: [{ severity: 'critical' }],
  }

  describe('transformDeclinePatch', () => {
    it('maps all fields including id', () => {
      expect(transformDeclinePatch(input)).toEqual(input)
    })
  })

  describe('transformDeclinePatchForServer', () => {
    it('excludes id', () => {
      const result = transformDeclinePatchForServer(input)
      expect(result).not.toHaveProperty('id')
      expect(result.name).toBe('Decline KB123')
    })
  })
})
