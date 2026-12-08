import { describe, it, expect } from 'vitest'
import {
  transformProductVendor,
  transformProductVendorForServer,
} from '../product-vendor'

describe('product-vendor', () => {
  describe('transformProductVendor', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        name: 'Vendor Product A',
        productName: 'Product A',
        productDisplayName: 'Product A Display',
        manufacturerName: 'Manufacturer X',
        manufacturerDisplayName: 'Manufacturer X Display',
        productTypeName: 'Hardware',
        vendorId: 10,
        productId: 20,
        price: 99.99,
        maintenanceVendorId: 30,
        description: 'A test product',
        year: 2,
        month: 6,
        deleteableOob: true,
        updatebleOob: false,
        currencyId: 5,
        taxRate: 18,
      }
      const result = transformProductVendor(input)
      expect(result).toEqual({
        id: 1,
        name: 'Vendor Product A',
        productName: 'Product A',
        productDisplayName: 'Product A Display',
        manufacturerName: 'Manufacturer X',
        manufacturerDisplayName: 'Manufacturer X Display',
        productTypeName: 'Hardware',
        vendorId: 10,
        productId: 20,
        price: 99.99,
        maintenanceVendorId: 30,
        description: 'A test product',
        year: 2,
        month: 6,
        canDelete: true,
        canEdit: false,
        currencyId: 5,
        taxRate: 18,
      })
    })
  })

  describe('transformProductVendorForServer', () => {
    it('transforms for server excluding display fields', () => {
      const input = {
        id: 1,
        name: 'Vendor Product A',
        vendorId: 10,
        productId: 20,
        price: 99.99,
        maintenanceVendorId: 30,
        description: 'A test product',
        year: 2,
        month: 6,
        currencyId: 5,
        taxRate: 18,
      }
      const result = transformProductVendorForServer(input)
      expect(result).toEqual({
        id: 1,
        name: 'Vendor Product A',
        vendorId: 10,
        productId: 20,
        price: 99.99,
        maintenanceVendorId: 30,
        description: 'A test product',
        year: 2,
        month: 6,
        currencyId: 5,
        taxRate: 18,
      })
    })

    it('does not include display-only fields', () => {
      const input = {
        id: 1,
        name: 'test',
        productName: 'P',
        productDisplayName: 'PD',
        manufacturerName: 'M',
        manufacturerDisplayName: 'MD',
        productTypeName: 'T',
        canDelete: true,
        canEdit: true,
      }
      const result = transformProductVendorForServer(input)
      expect(result).not.toHaveProperty('productName')
      expect(result).not.toHaveProperty('productDisplayName')
      expect(result).not.toHaveProperty('manufacturerName')
      expect(result).not.toHaveProperty('manufacturerDisplayName')
      expect(result).not.toHaveProperty('productTypeName')
      expect(result).not.toHaveProperty('canDelete')
      expect(result).not.toHaveProperty('canEdit')
    })
  })
})
