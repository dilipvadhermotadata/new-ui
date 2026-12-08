import { describe, it, expect } from 'vitest'
import { transformLeaveType, transformLeaveTypeForServer } from '@data/leave-type'

describe('leave-type.js', () => {
  describe('transformLeaveType', () => {
    it('maps all fields and inverts disabled to enabled', () => {
      expect(transformLeaveType({
        id: 1,
        name: 'Sick Leave',
        colourCode: '#ff0000',
        disabled: false,
        description: 'Sick days',
        deleteableOob: true,
        updatebleOob: false,
      })).toEqual({
        id: 1,
        name: 'Sick Leave',
        color: '#ff0000',
        enabled: true,
        description: 'Sick days',
        canDelete: true,
        canEdit: false,
      })
    })
  })

  describe('transformLeaveTypeForServer', () => {
    it('maps all fields and inverts enabled to disabled', () => {
      expect(transformLeaveTypeForServer({
        name: 'Sick Leave',
        color: '#ff0000',
        enabled: true,
        description: 'Sick days',
      })).toEqual({
        name: 'Sick Leave',
        colourCode: '#ff0000',
        disabled: false,
        description: 'Sick days',
      })
    })
  })
})
