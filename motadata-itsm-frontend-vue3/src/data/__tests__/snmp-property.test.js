import { describe, it, expect } from 'vitest'
import {
  transformSnmpProperty,
  transformSnmpPropertyForServer,
  transformSnmpPropertyValue,
} from '../snmp-property'

describe('snmp-property', () => {
  describe('transformSnmpProperty', () => {
    it('transforms scalar field type', () => {
      const input = {
        id: 1,
        oidLablel: 'sysUpTime',
        oid: '1.3.6.1.2.1.1.3',
        fieldType: 'scalar',
        deleteableOob: true,
        updatebleOob: false,
      }
      const result = transformSnmpProperty(input)
      expect(result).toEqual({
        id: 1,
        oidLablel: 'sysUpTime',
        oid: '1.3.6.1.2.1.1.3',
        fieldType: 'scalar',
        canDelete: true,
        canEdit: false,
      })
      expect(result).not.toHaveProperty('tableName')
    })

    it('includes tableName for tabular field type', () => {
      const input = {
        id: 2,
        oidLablel: 'ifTable',
        oid: '1.3.6.1.2.1.2.2',
        fieldType: 'tabular',
        tableName: 'interfaces',
        deleteableOob: false,
        updatebleOob: true,
      }
      const result = transformSnmpProperty(input)
      expect(result).toEqual({
        id: 2,
        oidLablel: 'ifTable',
        oid: '1.3.6.1.2.1.2.2',
        fieldType: 'tabular',
        tableName: 'interfaces',
        canDelete: false,
        canEdit: true,
      })
    })
  })

  describe('transformSnmpPropertyForServer', () => {
    it('transforms scalar field type for server', () => {
      const input = {
        oidLablel: 'sysUpTime',
        oid: '1.3.6.1.2.1.1.3',
        fieldType: 'scalar',
      }
      const result = transformSnmpPropertyForServer(input)
      expect(result).toEqual({
        oidLablel: 'sysUpTime',
        oid: '1.3.6.1.2.1.1.3',
        fieldType: 'scalar',
      })
      expect(result).not.toHaveProperty('tableName')
    })

    it('includes tableName for tabular field type', () => {
      const input = {
        oidLablel: 'ifTable',
        oid: '1.3.6.1.2.1.2.2',
        fieldType: 'tabular',
        tableName: 'interfaces',
      }
      const result = transformSnmpPropertyForServer(input)
      expect(result).toEqual({
        oidLablel: 'ifTable',
        oid: '1.3.6.1.2.1.2.2',
        fieldType: 'tabular',
        tableName: 'interfaces',
      })
    })

    it('does not include id or canDelete/canEdit', () => {
      const input = {
        id: 1,
        oidLablel: 'test',
        oid: '1.2.3',
        fieldType: 'scalar',
        canDelete: true,
        canEdit: true,
      }
      const result = transformSnmpPropertyForServer(input)
      expect(result).not.toHaveProperty('id')
      expect(result).not.toHaveProperty('canDelete')
      expect(result).not.toHaveProperty('canEdit')
    })
  })

  describe('transformSnmpPropertyValue', () => {
    it('transforms all fields', () => {
      const input = {
        id: 10,
        snmpPropertyId: 1,
        snmpPropertyOidLablel: 'sysUpTime',
        value: '12345',
        tableName: 'interfaces',
        rowIndex: 0,
        fieldType: 'tabular',
        table: [['col1', 'col2']],
        deleteableOob: true,
        updatebleOob: false,
      }
      const result = transformSnmpPropertyValue(input)
      expect(result).toEqual({
        id: 10,
        snmpPropertyId: 1,
        oidLabel: 'sysUpTime',
        value: '12345',
        tableName: 'interfaces',
        rowIndex: 0,
        fieldType: 'tabular',
        table: [['col1', 'col2']],
        canDelete: true,
        canEdit: false,
      })
    })

    it('maps snmpPropertyOidLablel to oidLabel', () => {
      const input = {
        snmpPropertyOidLablel: 'testOid',
        deleteableOob: false,
        updatebleOob: false,
      }
      const result = transformSnmpPropertyValue(input)
      expect(result.oidLabel).toBe('testOid')
    })

    it('maps rowIndex and table for tabular type', () => {
      const input = {
        snmpPropertyOidLablel: 'ifTable',
        rowIndex: 3,
        table: [['r1c1', 'r1c2'], ['r2c1', 'r2c2']],
        deleteableOob: false,
        updatebleOob: false,
      }
      const result = transformSnmpPropertyValue(input)
      expect(result.rowIndex).toBe(3)
      expect(result.table).toHaveLength(2)
    })
  })

  describe('transformSnmpProperty - additional coverage', () => {
    it('maps id and oid fields', () => {
      const result = transformSnmpProperty({
        id: 99,
        oidLablel: 'test',
        oid: '1.2.3.4',
        fieldType: 'scalar',
        deleteableOob: false,
        updatebleOob: true,
      })
      expect(result.id).toBe(99)
      expect(result.oid).toBe('1.2.3.4')
      expect(result.oidLablel).toBe('test')
    })
  })
})
