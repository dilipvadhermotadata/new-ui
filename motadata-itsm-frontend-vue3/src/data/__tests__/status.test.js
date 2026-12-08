import { describe, it, expect } from 'vitest'
import { transformStatus, transformStatusForServer } from '@data/status'

describe('status.js', () => {
  describe('transformStatus', () => {
    it('transforms server status to client format', () => {
      const serverStatus = {
        id: 1,
        name: 'Open',
        supportPortalStatusName: 'Open',
        systemName: 'open',
        colourCode: '#00FF00',
        removed: false,
        createdById: 5,
        inActive: false,
        oob: true,
        slaOff: false,
        ucOff: true,
        deleteableOob: true,
        updatebleOob: true,
        isDefault: true,
        statusStage: 'active',
        objOrder: 1,
      }

      const result = transformStatus(serverStatus)

      expect(result).toEqual({
        id: 1,
        name: 'Open',
        supportPortalStatusName: 'Open',
        systemName: 'open',
        text: 'Open',
        key: 1,
        color: '#00FF00',
        archived: false,
        createdById: 5,
        disabled: false,
        oob: true,
        runSla: true,
        runUc: false,
        canDelete: true,
        canEdit: true,
        default: true,
        stage: 'active',
        order: 1,
      })
    })

    it('inverts slaOff and ucOff to runSla and runUc', () => {
      const status = { slaOff: true, ucOff: false }
      const result = transformStatus(status)
      expect(result.runSla).toBe(false)
      expect(result.runUc).toBe(true)
    })

    it('maps removed to archived', () => {
      expect(transformStatus({ removed: true }).archived).toBe(true)
      expect(transformStatus({ removed: false }).archived).toBe(false)
    })

    it('maps inActive to disabled', () => {
      expect(transformStatus({ inActive: true }).disabled).toBe(true)
      expect(transformStatus({ inActive: false }).disabled).toBe(false)
    })
  })

  describe('transformStatusForServer', () => {
    it('transforms client status to server format', () => {
      const clientStatus = {
        name: 'Open',
        color: '#00FF00',
        supportPortalStatusName: 'Open',
        default: true,
        stage: 'active',
        runSla: true,
        runUc: false,
      }

      const result = transformStatusForServer(clientStatus)

      expect(result).toEqual({
        name: 'Open',
        colourCode: '#00FF00',
        supportPortalStatusName: 'Open',
        isDefault: true,
        statusStage: 'active',
        slaOff: false,
        ucOff: true,
      })
    })

    it('omits optional fields when not present', () => {
      const result = transformStatusForServer({ name: 'New', color: '#FFF' })
      expect(result).toEqual({ name: 'New', colourCode: '#FFF' })
      expect(result).not.toHaveProperty('supportPortalStatusName')
      expect(result).not.toHaveProperty('isDefault')
      expect(result).not.toHaveProperty('statusStage')
    })

    it('sets isDefault to undefined when default is false', () => {
      const result = transformStatusForServer({
        name: 'X',
        color: '#000',
        default: false,
      })
      expect(result.isDefault).toBeUndefined()
    })

    it('includes slaOff and ucOff when runSla/runUc present', () => {
      const result = transformStatusForServer({
        name: 'T',
        color: '#fff',
        runSla: false,
        runUc: true,
      })
      expect(result.slaOff).toBe(true)
      expect(result.ucOff).toBe(false)
    })

    it('omits slaOff when runSla not present', () => {
      const result = transformStatusForServer({ name: 'T', color: '#fff' })
      expect(result).not.toHaveProperty('slaOff')
      expect(result).not.toHaveProperty('ucOff')
    })

    it('omits statusStage when stage not present', () => {
      const result = transformStatusForServer({ name: 'T', color: '#fff' })
      expect(result).not.toHaveProperty('statusStage')
    })

    it('omits isDefault when default not present', () => {
      const result = transformStatusForServer({ name: 'T', color: '#fff' })
      expect(result).not.toHaveProperty('isDefault')
    })
  })

  describe('transformStatus - additional coverage', () => {
    it('maps name to both name and text', () => {
      const result = transformStatus({ name: 'Resolved' })
      expect(result.name).toBe('Resolved')
      expect(result.text).toBe('Resolved')
    })

    it('maps id to both id and key', () => {
      const result = transformStatus({ id: 5 })
      expect(result.id).toBe(5)
      expect(result.key).toBe(5)
    })

    it('maps colourCode to color', () => {
      const result = transformStatus({ colourCode: '#abc123' })
      expect(result.color).toBe('#abc123')
    })

    it('maps oob field', () => {
      const result = transformStatus({ oob: true })
      expect(result.oob).toBe(true)
    })
  })
})
