import { describe, it, expect } from 'vitest'
import { transformSnmpPropertyDevice, transformSnmpPropertyDeviceForServer } from '@data/snmp-property-device'

describe('snmp-property-device.js', () => {
  describe('transformSnmpPropertyDevice', () => {
    it('maps all fields correctly', () => {
      expect(transformSnmpPropertyDevice({
        id: 1,
        name: 'Switch',
        systemOid: '1.3.6.1.4',
        assetTypeId: 10,
        ciTypeId: 20,
        manufacturerId: 30,
        description: 'Network switch',
        deleteableOob: true,
        updatebleOob: false,
      })).toEqual({
        id: 1,
        name: 'Switch',
        systemOid: '1.3.6.1.4',
        assetTypeId: 10,
        ciTypeId: 20,
        manufacturerId: 30,
        description: 'Network switch',
        canDelete: true,
        canEdit: false,
      })
    })
  })

  describe('transformSnmpPropertyDeviceForServer', () => {
    it('maps fields including id but excludes canDelete and canEdit', () => {
      const result = transformSnmpPropertyDeviceForServer({
        id: 1,
        name: 'Switch',
        systemOid: '1.3.6.1.4',
        assetTypeId: 10,
        ciTypeId: 20,
        manufacturerId: 30,
        description: 'Desc',
      })
      expect(result.id).toBe(1)
      expect(result.name).toBe('Switch')
      expect(result).not.toHaveProperty('canDelete')
      expect(result).not.toHaveProperty('canEdit')
    })
  })
})
