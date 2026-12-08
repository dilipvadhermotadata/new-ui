import { describe, it, expect } from 'vitest'
import { transformCheckList, transformCheckListForServer } from '@data/check-list'

describe('check-list.js', () => {
  describe('transformCheckList', () => {
    it('maps all fields correctly', () => {
      const result = transformCheckList({
        id: 1,
        name: 'Verify backup',
        checked: true,
        createdById: 10,
        inActive: false,
        oob: true,
        deleteableOob: true,
        updatebleOob: false,
      })
      expect(result).toEqual({
        id: 1,
        name: 'Verify backup',
        systemName: 'Verify backup',
        text: 'Verify backup',
        key: 1,
        checked: true,
        createdById: 10,
        disabled: false,
        oob: true,
        canDelete: true,
        canEdit: false,
      })
    })
  })

  describe('transformCheckListForServer', () => {
    it('maps name and checked', () => {
      expect(transformCheckListForServer({ name: 'Task', checked: false })).toEqual({
        name: 'Task',
        checked: false,
      })
    })
  })
})
