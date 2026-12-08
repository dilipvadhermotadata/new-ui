import { describe, it, expect } from 'vitest'
import { transformSource, transformSourceForServer } from '@data/source'

describe('source.js', () => {
  describe('transformSource', () => {
    it('maps all fields correctly', () => {
      const result = transformSource({
        id: 1,
        name: 'Email',
        systemName: 'EMAIL',
        inActive: false,
        oob: true,
        removed: false,
        deleteableOob: true,
        updatebleOob: false,
        isDefault: true,
      })
      expect(result).toEqual({
        id: 1,
        name: 'Email',
        text: 'Email',
        key: 1,
        systemName: 'email',
        disabled: false,
        oob: true,
        archived: false,
        canDelete: true,
        canEdit: false,
        default: true,
      })
    })

    it('falls back to name when systemName is undefined', () => {
      const result = transformSource({ name: 'Phone' })
      expect(result.systemName).toBe('phone')
    })
  })

  describe('transformSourceForServer', () => {
    it('maps name and default', () => {
      expect(transformSourceForServer({ name: 'Web', default: true })).toEqual({
        name: 'Web',
        isDefault: true,
      })
    })

    it('sets isDefault to undefined when default is falsy', () => {
      expect(transformSourceForServer({ name: 'Web' }).isDefault).toBeUndefined()
    })
  })
})
