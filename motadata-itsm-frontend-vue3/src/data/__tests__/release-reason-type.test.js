import { describe, it, expect } from 'vitest'
import { transformReasonType, transformReasonTypeForServer } from '@data/release-reason-type'

describe('release-reason-type.js', () => {
  describe('transformReasonType', () => {
    it('maps all fields correctly', () => {
      expect(transformReasonType({
        id: 1,
        name: 'Bug Fix',
        colourCode: '#00ff00',
        inActive: false,
        oob: true,
        removed: false,
        deleteableOob: true,
        updatebleOob: false,
        isDefault: true,
      })).toEqual({
        id: 1,
        name: 'Bug Fix',
        text: 'Bug Fix',
        key: 1,
        color: '#00ff00',
        disabled: false,
        oob: true,
        archived: false,
        canDelete: true,
        canEdit: false,
        default: true,
      })
    })
  })

  describe('transformReasonTypeForServer', () => {
    it('maps name and colourCode', () => {
      expect(transformReasonTypeForServer({ name: 'Bug Fix', color: '#00ff00' })).toEqual({
        name: 'Bug Fix',
        colourCode: '#00ff00',
      })
    })
  })
})
