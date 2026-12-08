import { describe, it, expect } from 'vitest'
import { transformImpact, transformImpactForServer } from '@data/impact'

describe('impact.js', () => {
  describe('transformImpact', () => {
    it('maps all fields correctly', () => {
      const input = {
        id: 1,
        name: 'High',
        colourCode: '#ff0000',
        archived: false,
        createdById: 10,
        inActive: false,
        oob: true,
        isDefault: true,
        deleteableOob: false,
        updatebleOob: true,
      }
      const result = transformImpact(input)
      expect(result).toEqual({
        id: 1,
        name: 'High',
        text: 'High',
        key: 1,
        color: '#ff0000',
        archived: false,
        createdById: 10,
        disabled: false,
        oob: true,
        default: true,
        canDelete: false,
        canEdit: true,
      })
    })
  })

  describe('transformImpactForServer', () => {
    it('maps name and color to colourCode', () => {
      expect(transformImpactForServer({ name: 'High', color: '#ff0000', default: true })).toEqual({
        name: 'High',
        colourCode: '#ff0000',
        isDefault: true,
      })
    })

    it('sets isDefault to undefined when default is falsy', () => {
      expect(transformImpactForServer({ name: 'Low', color: '#00ff00' }).isDefault).toBeUndefined()
    })
  })
})
