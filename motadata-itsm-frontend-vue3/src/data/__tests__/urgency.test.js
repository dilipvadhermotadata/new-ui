import { describe, it, expect } from 'vitest'
import { transformUrgency, transformUrgencyForServer } from '@data/urgency'

describe('urgency.js', () => {
  describe('transformUrgency', () => {
    it('maps all fields correctly', () => {
      const result = transformUrgency({
        id: 2,
        name: 'Medium',
        colourCode: '#ffaa00',
        archived: false,
        createdById: 5,
        inActive: true,
        oob: false,
        isDefault: false,
        deleteableOob: true,
        updatebleOob: false,
      })
      expect(result).toEqual({
        id: 2,
        name: 'Medium',
        text: 'Medium',
        key: 2,
        color: '#ffaa00',
        archived: false,
        createdById: 5,
        disabled: true,
        oob: false,
        default: false,
        canDelete: true,
        canEdit: false,
      })
    })
  })

  describe('transformUrgencyForServer', () => {
    it('maps name and color', () => {
      expect(transformUrgencyForServer({ name: 'High', color: '#ff0000', default: true })).toEqual({
        name: 'High',
        colourCode: '#ff0000',
        isDefault: true,
      })
    })

    it('sets isDefault to undefined when default is falsy', () => {
      expect(transformUrgencyForServer({ name: 'Low', color: '#00ff00' }).isDefault).toBeUndefined()
    })
  })
})
