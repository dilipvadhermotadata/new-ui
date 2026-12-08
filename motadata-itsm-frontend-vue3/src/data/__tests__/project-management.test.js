import { describe, it, expect } from 'vitest'
import {
  transformRiskType,
  transformRiskTypeForServer,
  transformProjectType,
  transformProjectTypeForServer,
} from '../project-management'

describe('project-management', () => {
  describe('transformRiskType', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        name: 'High',
        colourCode: '#ff0000',
        inActive: false,
        oob: true,
        removed: false,
        deleteableOob: true,
        updatebleOob: false,
        isDefault: true,
      }
      const result = transformRiskType(input)
      expect(result).toEqual({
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
        default: true,
      })
    })

    it('maps colourCode to color and inActive to disabled', () => {
      const input = {
        colourCode: '#00ff00',
        inActive: true,
        deleteableOob: false,
        updatebleOob: false,
      }
      const result = transformRiskType(input)
      expect(result.color).toBe('#00ff00')
      expect(result.disabled).toBe(true)
    })
  })

  describe('transformRiskTypeForServer', () => {
    it('transforms for server', () => {
      const input = { name: 'High', color: '#ff0000' }
      const result = transformRiskTypeForServer(input)
      expect(result).toEqual({
        name: 'High',
        colourCode: '#ff0000',
      })
    })

    it('maps color back to colourCode', () => {
      const input = { name: 'Low', color: '#00ff00' }
      const result = transformRiskTypeForServer(input)
      expect(result.colourCode).toBe('#00ff00')
      expect(result).not.toHaveProperty('color')
    })
  })

  describe('transformProjectType', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 2,
        name: 'Agile',
        colourCode: '#0000ff',
        inActive: false,
        oob: false,
        removed: true,
        deleteableOob: false,
        updatebleOob: true,
        isDefault: false,
      }
      const result = transformProjectType(input)
      expect(result).toEqual({
        id: 2,
        name: 'Agile',
        text: 'Agile',
        key: 2,
        color: '#0000ff',
        disabled: false,
        oob: false,
        archived: true,
        canDelete: false,
        canEdit: true,
        default: false,
      })
    })
  })

  describe('transformProjectTypeForServer', () => {
    it('transforms for server', () => {
      const input = { name: 'Agile', color: '#0000ff' }
      const result = transformProjectTypeForServer(input)
      expect(result).toEqual({
        name: 'Agile',
        colourCode: '#0000ff',
      })
    })

    it('maps color back to colourCode', () => {
      const result = transformProjectTypeForServer({ name: 'Waterfall', color: '#112233' })
      expect(result.colourCode).toBe('#112233')
      expect(result).not.toHaveProperty('color')
    })
  })

  describe('transformRiskType - additional coverage', () => {
    it('maps removed to archived', () => {
      expect(transformRiskType({ removed: true, deleteableOob: false, updatebleOob: false }).archived).toBe(true)
      expect(transformRiskType({ removed: false, deleteableOob: false, updatebleOob: false }).archived).toBe(false)
    })

    it('maps isDefault to default', () => {
      const result = transformRiskType({ isDefault: true, deleteableOob: false, updatebleOob: false })
      expect(result.default).toBe(true)
    })

    it('maps id to both id and key', () => {
      const result = transformRiskType({ id: 7, deleteableOob: false, updatebleOob: false })
      expect(result.id).toBe(7)
      expect(result.key).toBe(7)
    })
  })

  describe('transformProjectType - additional coverage', () => {
    it('maps name to both name and text', () => {
      const result = transformProjectType({ name: 'Kanban', deleteableOob: false, updatebleOob: false })
      expect(result.name).toBe('Kanban')
      expect(result.text).toBe('Kanban')
    })

    it('maps oob field', () => {
      const result = transformProjectType({ oob: true, deleteableOob: false, updatebleOob: false })
      expect(result.oob).toBe(true)
    })
  })
})
