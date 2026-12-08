import { describe, it, expect } from 'vitest'
import { transformReleaseType, transformReleaseTypeForServer } from '@data/release-type'

describe('release-type.js', () => {
  describe('transformReleaseType', () => {
    it('maps all fields correctly', () => {
      expect(transformReleaseType({
        id: 1,
        name: 'Major',
        colourCode: '#0000ff',
        inActive: true,
        oob: false,
        removed: true,
        deleteableOob: false,
        updatebleOob: true,
        isDefault: true,
      })).toEqual({
        id: 1,
        name: 'Major',
        text: 'Major',
        key: 1,
        color: '#0000ff',
        disabled: true,
        oob: false,
        archived: true,
        canDelete: false,
        canEdit: true,
        default: true,
      })
    })
  })

  describe('transformReleaseTypeForServer', () => {
    it('maps name and colourCode', () => {
      expect(transformReleaseTypeForServer({ name: 'Major', color: '#0000ff' })).toEqual({
        name: 'Major',
        colourCode: '#0000ff',
      })
    })
  })
})
