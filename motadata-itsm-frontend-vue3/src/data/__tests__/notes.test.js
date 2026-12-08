import { describe, it, expect } from 'vitest'
import { transformNotes, transformNotesForServer } from '@data/notes'

describe('notes.js', () => {
  describe('transformNotes', () => {
    it('maps all fields correctly', () => {
      const result = transformNotes({
        id: 1,
        name: 'Note 1',
        description: 'Some notes',
        refModel: 'request',
        createdById: 10,
        createdTime: 1700000000,
        updatebleOob: true,
        deleteableOob: false,
      })
      expect(result).toEqual({
        id: 1,
        name: 'Note 1',
        description: 'Some notes',
        refModel: 'request',
        createdBy: 10,
        createdAt: 1700000000,
        canEdit: true,
        canDelete: false,
      })
    })

    it('defaults description to empty string when null', () => {
      expect(transformNotes({ description: null }).description).toBe('')
    })

    it('defaults description to empty string when undefined', () => {
      expect(transformNotes({}).description).toBe('')
    })
  })

  describe('transformNotesForServer', () => {
    it('maps id, name, description, refModel', () => {
      expect(transformNotesForServer({ id: 1, name: 'N', description: 'D', refModel: 'request' })).toEqual({
        id: 1,
        name: 'N',
        description: 'D',
        refModel: 'request',
      })
    })
  })
})
