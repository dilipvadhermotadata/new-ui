import { describe, it, expect } from 'vitest'
import { transformProductType, transformProductTypeForServer } from '@data/product-type'

describe('product-type.js', () => {
  describe('transformProductType', () => {
    it('maps all fields correctly', () => {
      expect(transformProductType({
        id: 1,
        name: 'Laptop',
        type: 'hardware',
        category: 'IT',
        assetTypeId: 10,
        description: 'Laptops',
        deleteableOob: true,
        updatebleOob: false,
      })).toEqual({
        id: 1,
        name: 'Laptop',
        type: 'hardware',
        category: 'IT',
        assetTypeId: 10,
        description: 'Laptops',
        canDelete: true,
        canEdit: false,
      })
    })
  })

  describe('transformProductTypeForServer', () => {
    it('excludes id, canDelete, canEdit', () => {
      expect(transformProductTypeForServer({
        name: 'Laptop',
        type: 'hardware',
        category: 'IT',
        assetTypeId: 10,
        description: 'Laptops',
      })).toEqual({
        name: 'Laptop',
        type: 'hardware',
        category: 'IT',
        assetTypeId: 10,
        description: 'Laptops',
      })
    })
  })
})
