import { describe, it, expect } from 'vitest'
import { transformProductCatalog, transformProductCatalogForServer } from '@data/product-catalog'

describe('product-catalog.js', () => {
  describe('transformProductCatalog', () => {
    it('maps all fields correctly', () => {
      expect(transformProductCatalog({
        id: 1,
        name: 'PC-001',
        productName: 'ThinkPad X1',
        manufacturerId: 10,
        productTypeId: 20,
        partNumber: 'PN-001',
        description: 'Laptop',
        deleteableOob: true,
        updatebleOob: false,
        fieldValueDetails: { 100: 'val' },
      })).toEqual({
        id: 1,
        name: 'PC-001',
        text: 'ThinkPad X1',
        displayName: 'ThinkPad X1',
        manufacturer: 10,
        productType: 20,
        partNumber: 'PN-001',
        description: 'Laptop',
        canDelete: true,
        canEdit: false,
        fieldValueDetails: { 100: 'val' },
      })
    })
  })

  describe('transformProductCatalogForServer', () => {
    it('maps displayName to productName and manufacturer to manufacturerId', () => {
      expect(transformProductCatalogForServer({
        id: 1,
        name: 'PC-001',
        displayName: 'ThinkPad X1',
        manufacturer: 10,
        productType: 20,
        partNumber: 'PN-001',
        description: 'Laptop',
        fieldValueDetails: { 100: 'val' },
      })).toEqual({
        id: 1,
        name: 'PC-001',
        productName: 'ThinkPad X1',
        manufacturerId: 10,
        productTypeId: 20,
        partNumber: 'PN-001',
        description: 'Laptop',
        fieldValueDetails: { 100: 'val' },
      })
    })

    it('does not include canDelete or canEdit', () => {
      const result = transformProductCatalogForServer({
        id: 1,
        canDelete: true,
        canEdit: true,
        displayName: 'X',
      })
      expect(result).not.toHaveProperty('canDelete')
      expect(result).not.toHaveProperty('canEdit')
    })
  })

  describe('transformProductCatalog - edge cases', () => {
    it('handles undefined optional fields', () => {
      const result = transformProductCatalog({ id: 1 })
      expect(result.id).toBe(1)
      expect(result.text).toBeUndefined()
      expect(result.canDelete).toBeUndefined()
    })
  })
})
