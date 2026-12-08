import { describe, it, expect, vi } from 'vitest'

vi.mock('../recursive', () => ({
  transformRecursive: vi.fn((items, fn) => items.map(fn)),
}))

vi.mock('@data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn(
    (ref) => `https://cdn.example.com/${ref}`
  ),
}))

import {
  transformAssetType,
  transformAssetTypeForServer,
  transformAssetTypeRecursive,
} from '../asset-type'

describe('asset-type', () => {
  describe('transformAssetType', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        name: 'Laptop',
        objOrder: 2,
        barCodePrefix: 'LAP',
        systemName: 'laptop',
        fileRefName: 'laptop-icon.png',
        description: 'Laptop asset type',
        disabled: false,
        deleteableOob: true,
        removed: false,
        updatebleOob: true,
        parentId: 0,
        uniqueNameIdentifier: 'serial',
        assetTypePrefix: 'LAP',
        ciTypePrefix: 'CI-LAP',
      }
      const result = transformAssetType(input)
      expect(result).toEqual({
        id: 1,
        value: 1,
        label: 'Laptop',
        order: 2,
        name: 'Laptop',
        barCodePrefix: 'LAP',
        systemName: 'laptop',
        fileRefName: 'laptop-icon.png',
        description: 'Laptop asset type',
        disabled: false,
        children: [],
        canDelete: true,
        archived: false,
        canEdit: true,
        parentId: 0,
        expanded: false,
        uniqueNameIdentifier: 'serial',
        assetTypePrefix: 'LAP',
        ciTypePrefix: 'CI-LAP',
        iconSrc: 'https://cdn.example.com/laptop-icon.png',
      })
    })

    it('sets expanded to true for Base CI systemName', () => {
      const input = {
        systemName: 'Base CI',
        deleteableOob: false,
        updatebleOob: false,
      }
      const result = transformAssetType(input)
      expect(result.expanded).toBe(true)
    })

    it('sets iconSrc to undefined when no fileRefName', () => {
      const input = {
        fileRefName: null,
        deleteableOob: false,
        updatebleOob: false,
      }
      const result = transformAssetType(input)
      expect(result.iconSrc).toBeUndefined()
    })

    it('always initializes children as empty array', () => {
      const input = { deleteableOob: false, updatebleOob: false }
      const result = transformAssetType(input)
      expect(result.children).toEqual([])
    })
  })

  describe('transformAssetTypeForServer', () => {
    it('transforms for server', () => {
      const input = {
        name: 'Laptop',
        barCodePrefix: 'LAP',
        disabled: false,
        fileRefName: 'icon.png',
        assetTypePrefix: 'LAP',
        uniqueNameIdentifier: 'serial',
        ciTypePrefix: 'CI-LAP',
        assetTypeId: 1,
        parentId: 0,
        description: 'desc',
      }
      const result = transformAssetTypeForServer(input)
      expect(result).toEqual({
        name: 'Laptop',
        barCodePrefix: 'LAP',
        disabled: false,
        fileRefName: 'icon.png',
        assetTypePrefix: 'LAP',
        uniqueNameIdentifier: 'serial',
        ciTypePrefix: 'CI-LAP',
        assetTypeId: 1,
        parentId: 0,
        description: 'desc',
      })
    })

    it('does not include id, canDelete, canEdit', () => {
      const input = { id: 1, canDelete: true, canEdit: true, name: 'test' }
      const result = transformAssetTypeForServer(input)
      expect(result).not.toHaveProperty('id')
      expect(result).not.toHaveProperty('canDelete')
      expect(result).not.toHaveProperty('canEdit')
    })
  })

  describe('transformAssetTypeRecursive', () => {
    it('delegates to transformRecursive', async () => {
      const { transformRecursive } = await import('../recursive')
      const types = [{ id: 1, name: 'Laptop' }]
      transformAssetTypeRecursive(types)
      expect(transformRecursive).toHaveBeenCalledWith(types, transformAssetType)
    })

    it('passes each item through transformAssetType via transformRecursive mock', () => {
      const types = [
        { id: 1, name: 'Server', objOrder: 1, systemName: 'server' },
        { id: 2, name: 'Desktop', objOrder: 2, systemName: 'desktop' },
      ]
      const result = transformAssetTypeRecursive(types)
      expect(result).toHaveLength(2)
      expect(result[0].name).toBe('Server')
      expect(result[1].name).toBe('Desktop')
    })
  })

  describe('transformAssetType - additional coverage', () => {
    it('maps description and disabled fields', () => {
      const result = transformAssetType({
        description: 'My description',
        disabled: true,
        deleteableOob: false,
        updatebleOob: false,
      })
      expect(result.description).toBe('My description')
      expect(result.disabled).toBe(true)
    })

    it('maps parentId', () => {
      const result = transformAssetType({
        parentId: 5,
        deleteableOob: false,
        updatebleOob: false,
      })
      expect(result.parentId).toBe(5)
    })

    it('maps barCodePrefix and assetTypePrefix and ciTypePrefix', () => {
      const result = transformAssetType({
        barCodePrefix: 'BC',
        assetTypePrefix: 'AT',
        ciTypePrefix: 'CI',
        deleteableOob: false,
        updatebleOob: false,
      })
      expect(result.barCodePrefix).toBe('BC')
      expect(result.assetTypePrefix).toBe('AT')
      expect(result.ciTypePrefix).toBe('CI')
    })

    it('maps uniqueNameIdentifier', () => {
      const result = transformAssetType({
        uniqueNameIdentifier: 'hostname',
        deleteableOob: false,
        updatebleOob: false,
      })
      expect(result.uniqueNameIdentifier).toBe('hostname')
    })
  })

  describe('transformAssetTypeForServer - additional coverage', () => {
    it('maps all optional fields', () => {
      const input = {
        name: 'CI',
        barCodePrefix: 'BC',
        disabled: true,
        fileRefName: null,
        assetTypePrefix: '',
        uniqueNameIdentifier: 'serial',
        ciTypePrefix: 'CI',
        assetTypeId: 5,
        parentId: 2,
        description: 'Config item',
      }
      const result = transformAssetTypeForServer(input)
      expect(result.disabled).toBe(true)
      expect(result.fileRefName).toBeNull()
      expect(result.assetTypeId).toBe(5)
    })
  })
})
