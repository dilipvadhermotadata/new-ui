import { describe, it, expect } from 'vitest'
import {
  transformVendorCatalog,
  transformVendorCatalogForServer,
} from '../vendor-catalog'

describe('vendor-catalog', () => {
  describe('transformVendorCatalog', () => {
    it('transforms all fields and creates nested address object', () => {
      const input = {
        id: 1,
        name: 'acme-vendor',
        displayName: 'Acme Corp',
        contactPersonName: 'John Doe',
        phone: '555-1234',
        email: 'john@acme.com',
        description: 'Test vendor',
        streetLine1: '123 Main St',
        streetLine2: 'Suite 100',
        city: 'Springfield',
        zipCode: '62701',
        state: 'IL',
        country: 'US',
        deleteableOob: true,
        updatebleOob: false,
        fieldValueDetails: { 1001: 'custom' },
      }
      const result = transformVendorCatalog(input)
      expect(result).toEqual({
        id: 1,
        name: 'acme-vendor',
        text: 'Acme Corp',
        displayName: 'Acme Corp',
        contactPerson: 'John Doe',
        contactNo: '555-1234',
        email: 'john@acme.com',
        description: 'Test vendor',
        address: {
          street: '123 Main St',
          landmark: 'Suite 100',
          city: 'Springfield',
          pinCode: '62701',
          state: 'IL',
          country: 'US',
        },
        canDelete: true,
        canEdit: false,
        fieldValueDetails: { 1001: 'custom' },
      })
    })

    it('maps displayName to text', () => {
      const input = {
        displayName: 'Test Display',
        deleteableOob: false,
        updatebleOob: false,
        fieldValueDetails: {},
      }
      const result = transformVendorCatalog(input)
      expect(result.text).toBe('Test Display')
    })
  })

  describe('transformVendorCatalogForServer', () => {
    it('flattens address object for server', () => {
      const input = {
        id: 1,
        name: 'acme-vendor',
        displayName: 'Acme Corp',
        contactPerson: 'John Doe',
        contactNo: '555-1234',
        email: 'john@acme.com',
        description: 'Test vendor',
        address: {
          street: '123 Main St',
          landmark: 'Suite 100',
          city: 'Springfield',
          pinCode: '62701',
          state: 'IL',
          country: 'US',
        },
        fieldValueDetails: { 1001: 'custom' },
      }
      const result = transformVendorCatalogForServer(input)
      expect(result).toEqual({
        id: 1,
        name: 'acme-vendor',
        displayName: 'Acme Corp',
        contactPersonName: 'John Doe',
        phone: '555-1234',
        email: 'john@acme.com',
        description: 'Test vendor',
        streetLine1: '123 Main St',
        streetLine2: 'Suite 100',
        city: 'Springfield',
        zipCode: '62701',
        state: 'IL',
        country: 'US',
        fieldValueDetails: { 1001: 'custom' },
      })
    })

    it('maps contactPerson to contactPersonName', () => {
      const input = {
        contactPerson: 'Jane',
        contactNo: '555-0000',
        address: {},
      }
      const result = transformVendorCatalogForServer(input)
      expect(result.contactPersonName).toBe('Jane')
      expect(result.phone).toBe('555-0000')
    })
  })

  describe('transformVendorCatalog - additional edge cases', () => {
    it('maps contactPersonName to contactPerson', () => {
      const result = transformVendorCatalog({ contactPersonName: 'Bob' })
      expect(result.contactPerson).toBe('Bob')
    })

    it('maps phone to contactNo', () => {
      const result = transformVendorCatalog({ phone: '555-9876' })
      expect(result.contactNo).toBe('555-9876')
    })

    it('maps deleteableOob to canDelete and updatebleOob to canEdit', () => {
      const result = transformVendorCatalog({ deleteableOob: false, updatebleOob: true })
      expect(result.canDelete).toBe(false)
      expect(result.canEdit).toBe(true)
    })

    it('handles null address fields gracefully', () => {
      const result = transformVendorCatalog({
        streetLine1: null,
        streetLine2: undefined,
        city: null,
        zipCode: null,
        state: null,
        country: null,
      })
      expect(result.address.street).toBeNull()
      expect(result.address.city).toBeNull()
    })

    it('maps fieldValueDetails', () => {
      const result = transformVendorCatalog({ fieldValueDetails: { 1001: 'value1' } })
      expect(result.fieldValueDetails).toEqual({ 1001: 'value1' })
    })
  })

  describe('transformVendorCatalogForServer - additional edge cases', () => {
    it('maps description', () => {
      const result = transformVendorCatalogForServer({
        description: 'Vendor description',
        address: {},
      })
      expect(result.description).toBe('Vendor description')
    })

    it('maps fieldValueDetails to server', () => {
      const result = transformVendorCatalogForServer({
        fieldValueDetails: { 2001: 'val' },
        address: {},
      })
      expect(result.fieldValueDetails).toEqual({ 2001: 'val' })
    })

    it('maps displayName', () => {
      const result = transformVendorCatalogForServer({
        displayName: 'ACME Corp',
        address: {},
      })
      expect(result.displayName).toBe('ACME Corp')
    })
  })
})
