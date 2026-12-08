import { describe, it, expect } from 'vitest'
import { transformRiskType, transformRiskTypeForServer } from '@data/release-risk-type'

describe('release-risk-type.js', () => {
  describe('transformRiskType', () => {
    it('maps all fields correctly', () => {
      expect(transformRiskType({
        id: 1,
        name: 'High',
        colourCode: '#ff0000',
        inActive: false,
        oob: true,
        removed: false,
        deleteableOob: true,
        updatebleOob: false,
        isDefault: false,
      })).toEqual({
        id: 1,
        name: 'High',
        text: 'High',
        key: 1,
        color: '#ff0000',
        disabled: false,
        oob: true,
        archived: false,
        canDelete: true,
        canEdit: false,
        default: false,
      })
    })
  })

  describe('transformRiskTypeForServer', () => {
    it('maps name and colourCode', () => {
      expect(transformRiskTypeForServer({ name: 'High', color: '#ff0000' })).toEqual({
        name: 'High',
        colourCode: '#ff0000',
      })
    })
  })
})
