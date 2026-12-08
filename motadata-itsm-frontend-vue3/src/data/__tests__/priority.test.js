import { describe, it, expect } from 'vitest'
import {
  transformPriority,
  transformPriorityForServer,
  transformPriorityMatrix,
  transformPriorityMatrixForServer,
} from '@data/priority'

describe('priority.js', () => {
  describe('transformPriority', () => {
    it('transforms server priority to client format', () => {
      const serverPriority = {
        id: 1,
        name: 'High',
        colourCode: '#FF0000',
        archived: false,
        createdById: 5,
        inActive: false,
        oob: true,
        isDefault: true,
        deleteableOob: true,
        updatebleOob: true,
      }

      const result = transformPriority(serverPriority)

      expect(result).toEqual({
        id: 1,
        name: 'High',
        text: 'High',
        key: 1,
        color: '#FF0000',
        archived: false,
        createdById: 5,
        disabled: false,
        oob: true,
        default: true,
        canDelete: true,
        canEdit: true,
      })
    })

    it('maps colourCode to color', () => {
      const result = transformPriority({ colourCode: '#ABC123' })
      expect(result.color).toBe('#ABC123')
    })

    it('maps inActive to disabled', () => {
      expect(transformPriority({ inActive: true }).disabled).toBe(true)
      expect(transformPriority({ inActive: false }).disabled).toBe(false)
    })

    it('sets text and key from name and id', () => {
      const result = transformPriority({ id: 42, name: 'Low' })
      expect(result.text).toBe('Low')
      expect(result.key).toBe(42)
    })
  })

  describe('transformPriorityForServer', () => {
    it('transforms client priority to server format', () => {
      const result = transformPriorityForServer({
        name: 'High',
        color: '#FF0000',
        default: true,
      })

      expect(result).toEqual({
        name: 'High',
        colourCode: '#FF0000',
        isDefault: true,
      })
    })

    it('sets isDefault to undefined when default is false', () => {
      const result = transformPriorityForServer({
        name: 'Low',
        color: '#00FF00',
        default: false,
      })
      expect(result.isDefault).toBeUndefined()
    })

    it('maps color to colourCode', () => {
      const result = transformPriorityForServer({ color: '#123ABC' })
      expect(result.colourCode).toBe('#123ABC')
    })
  })

  describe('transformPriorityMatrix', () => {
    it('transforms server priority matrix to client format', () => {
      const serverMatrix = {
        id: 1,
        impactId: 2,
        priorityId: 3,
        urgencyId: 4,
        createdById: 5,
        createdTime: 1234567890,
        deleteableOob: true,
        updatebleOob: false,
      }

      const result = transformPriorityMatrix(serverMatrix)

      expect(result).toEqual({
        id: 1,
        impactId: 2,
        priorityId: 3,
        urgencyId: 4,
        createdById: 5,
        createdTime: 1234567890,
        canDelete: true,
        canEdit: false,
      })
    })
  })

  describe('transformPriorityMatrixForServer', () => {
    it('transforms client priority matrix to server format', () => {
      const result = transformPriorityMatrixForServer({
        impactId: 2,
        priorityId: 3,
        urgencyId: 4,
      })

      expect(result).toEqual({
        impactId: 2,
        priorityId: 3,
        urgencyId: 4,
      })
    })
  })
})
