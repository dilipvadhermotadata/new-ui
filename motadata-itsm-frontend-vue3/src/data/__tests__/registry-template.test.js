import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

import {
  transformRegistryDynamicVariable,
  transformRegistryItem,
  transformRegistryItemForServer,
  transformRegistryTemplate,
  transformRegistryTemplateForServer,
} from '../registry-template'

describe('registry-template', () => {
  describe('transformRegistryDynamicVariable', () => {
    it('transforms all fields', () => {
      const input = {
        id: 1,
        name: 'Var A',
        variableName: '$varA',
        description: 'A variable',
      }
      const result = transformRegistryDynamicVariable(input)
      expect(result).toEqual({
        id: 1,
        name: 'Var A',
        variableName: '$varA',
        description: 'A variable',
      })
    })
  })

  describe('transformRegistryItem', () => {
    it('transforms with generated id', () => {
      const input = {
        registryTemplateId: 10,
        itemAction: 'create',
        headerKey: 'HKLM',
        subKey: 'Software\\Test',
        dataType: 'REG_SZ',
        valueName: 'TestValue',
        valueData: 'data',
        description: 'A registry item',
      }
      const result = transformRegistryItem(input)
      expect(result).toEqual({
        id: 'gen-id',
        registryTemplateId: 10,
        itemAction: 'create',
        headerKey: 'HKLM',
        subKey: 'Software\\Test',
        dataType: 'REG_SZ',
        valueName: 'TestValue',
        valueData: 'data',
        description: 'A registry item',
      })
    })
  })

  describe('transformRegistryItemForServer', () => {
    it('transforms without id', () => {
      const input = {
        id: 'gen-id',
        registryTemplateId: 10,
        itemAction: 'create',
        headerKey: 'HKLM',
        subKey: 'Software\\Test',
        dataType: 'REG_SZ',
        valueName: 'TestValue',
        valueData: 'data',
        description: 'A registry item',
      }
      const result = transformRegistryItemForServer(input)
      expect(result).not.toHaveProperty('id')
      expect(result).toEqual({
        registryTemplateId: 10,
        itemAction: 'create',
        headerKey: 'HKLM',
        subKey: 'Software\\Test',
        dataType: 'REG_SZ',
        valueName: 'TestValue',
        valueData: 'data',
        description: 'A registry item',
      })
    })
  })

  describe('transformRegistryTemplate', () => {
    it('transforms with registryItems mapped', () => {
      const input = {
        id: 1,
        name: 'Template A',
        description: 'Registry template',
        registryItems: [
          { registryTemplateId: 1, itemAction: 'create', headerKey: 'HKLM' },
        ],
        deleteableOob: true,
        updatebleOob: false,
        createdTime: 1704067200000,
      }
      const result = transformRegistryTemplate(input)
      expect(result.id).toBe(1)
      expect(result.name).toBe('Template A')
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.createdAt).toBe(1704067200000)
      expect(result.registryItems).toHaveLength(1)
      expect(result.registryItems[0].id).toBe('gen-id')
    })

    it('handles missing registryItems', () => {
      const input = {
        id: 2,
        deleteableOob: false,
        updatebleOob: false,
      }
      const result = transformRegistryTemplate(input)
      expect(result.registryItems).toEqual([])
    })
  })

  describe('transformRegistryTemplateForServer', () => {
    it('transforms registryItems using ForServer transform', () => {
      const input = {
        id: 1,
        name: 'Template A',
        description: 'Registry template',
        registryItems: [
          {
            id: 'gen-id',
            registryTemplateId: 1,
            itemAction: 'create',
            headerKey: 'HKLM',
            subKey: 'path',
            dataType: 'REG_SZ',
            valueName: 'v',
            valueData: 'd',
            description: 'desc',
          },
        ],
      }
      const result = transformRegistryTemplateForServer(input)
      expect(result.id).toBe(1)
      expect(result.name).toBe('Template A')
      expect(result.registryItems[0]).not.toHaveProperty('id')
    })

    it('handles missing registryItems', () => {
      const result = transformRegistryTemplateForServer({ id: 1 })
      expect(result.registryItems).toEqual([])
    })
  })
})
