import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@data/user', () => ({
  transformUserForVuex: vi.fn((u) => ({ ...u, transformed: true })),
}))

import {
  transformShippingAddress,
  transformShippingAddressForServer,
  transformBillingAddress,
  transformBillingAddressForServer,
  purchaseFormFields,
  transformPurchaseForList,
  transformPurchaseForDetail,
  transformPurchaseForServer,
} from '@data/purchase'

describe('purchase.js', () => {
  describe('transformShippingAddress', () => {
    it('transforms shipping address', () => {
      const result = transformShippingAddress({
        sStreetLine1: '123 Main',
        sStreetLine2: 'Near park',
        sCity: 'City',
        sZipCode: '12345',
        sState: 'State',
        sCountry: 'Country',
      })
      expect(result.shippingAddress.street).toBe('123 Main')
      expect(result.shippingAddress.city).toBe('City')
    })
  })

  describe('transformShippingAddressForServer', () => {
    it('transforms shipping address for server', () => {
      const result = transformShippingAddressForServer({
        street: '123 Main',
        landmark: 'Near park',
        city: 'City',
        pinCode: '12345',
        state: 'State',
        country: 'Country',
      })
      expect(result.sStreetLine1).toBe('123 Main')
      expect(result.sCity).toBe('City')
    })
  })

  describe('transformBillingAddress', () => {
    it('transforms billing address', () => {
      const result = transformBillingAddress({
        bStreetLine1: '456 Oak',
        bCity: 'Town',
      })
      expect(result.billingAddress.street).toBe('456 Oak')
      expect(result.billingAddress.city).toBe('Town')
    })
  })

  describe('transformBillingAddressForServer', () => {
    it('transforms billing address for server', () => {
      const result = transformBillingAddressForServer({
        street: '456 Oak',
        city: 'Town',
      })
      expect(result.bStreetLine1).toBe('456 Oak')
      expect(result.bCity).toBe('Town')
    })
  })

  describe('purchaseFormFields', () => {
    it('is an empty array', () => {
      expect(purchaseFormFields).toEqual([])
    })
  })

  describe('transformPurchaseForList', () => {
    it('transforms purchase for list', () => {
      const result = transformPurchaseForList({
        id: 1,
        name: 'PO-001',
        displayName: 'Purchase 1',
        statusId: 5,
        orderNumber: 'ORD-001',
        technicianId: 10,
        vendorId: 20,
        totalCost: 1000,
        deleteableOob: true,
        updatebleOob: false,
        createdTime: 3000,
        updatedTime: 4000,
        createdById: 5,
        updatedById: 6,
        updatedByName: 'Admin',
      })
      expect(result.guid).toBe('mock-guid')
      expect(result.subject).toBe('Purchase 1')
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.createdAt).toBe(3000)
    })

    it('handles fieldValueDetails spreading', () => {
      const result = transformPurchaseForList({
        id: 1,
        fieldValueDetails: { '100': 'custom-val' },
      })
      expect(result.fieldValueDetails).toEqual({ '100': 'custom-val' })
      expect(result['100']).toBe('custom-val')
    })

    it('handles null fieldValueDetails by defaulting to empty object', () => {
      const result = transformPurchaseForList({
        id: 1,
        fieldValueDetails: null,
      })
      // null || {} results in {}
      expect(result.fieldValueDetails).toEqual({})
    })
  })

  describe('transformPurchaseForDetail', () => {
    it('extends list with detail-specific fields', () => {
      const result = transformPurchaseForDetail({
        id: 1,
        name: 'PO-001',
        displayName: 'Purchase 1',
        description: 'A purchase',
        remarks: 'Some remarks',
        terms: 'Net 30',
        discount: 10,
        updatedTime: 4000,
        bStreetLine1: '123 Bill St',
        bCity: 'BillCity',
        sStreetLine1: '456 Ship St',
        sCity: 'ShipCity',
        totalNet: 900,
        subTotal: 1000,
        approvalType: 'unanimous',
        fileAttachments: [],
        notes: 'note',
        noteAttachments: [],
        vendorInfo: { name: 'Vendor' },
      })
      expect(result.description).toBe('A purchase')
      expect(result.remarks).toBe('Some remarks')
      expect(result.terms).toBe('Net 30')
      expect(result.discount).toBe(10)
      expect(result.totalNet).toBe(900)
      expect(result.subTotal).toBe(1000)
      expect(result.shippingAddress.street).toBe('456 Ship St')
      expect(result.billingAddress.street).toBe('123 Bill St')
    })

    it('transforms signingAuthorities with guid and sorted by orderId', () => {
      const result = transformPurchaseForDetail({
        id: 1,
        signingAuthorities: [
          { orderId: 2, signingAuthority: 'John' },
          { orderId: 1, signingAuthority: 'Jane' },
        ],
      })
      expect(result.signingAuthorities).toHaveLength(2)
      expect(result.signingAuthorities[0].signingAuthority).toBe('Jane')
      expect(result.signingAuthorities[0].guid).toBe('mock-guid')
    })

    it('handles null signingAuthorities', () => {
      const result = transformPurchaseForDetail({
        id: 1,
        signingAuthorities: null,
      })
      expect(result.signingAuthorities).toEqual([])
    })

    it('transforms itemList with guids', () => {
      const result = transformPurchaseForDetail({
        id: 1,
        itemList: [{ name: 'Item 1' }, { name: 'Item 2' }],
      })
      expect(result.itemList).toHaveLength(2)
      expect(result.itemList[0].guid).toBe('mock-guid')
    })

    it('handles null itemList', () => {
      const result = transformPurchaseForDetail({
        id: 1,
        itemList: null,
      })
      expect(result.itemList).toEqual([])
    })
  })

  describe('transformPurchaseForServer', () => {
    it('strips transformed props and passes other fields', () => {
      const result = transformPurchaseForServer({
        name: 'PO-001',
        statusId: 5,
        vendorId: 20,
        approvalStatus: 'pending',  // should be stripped
        subject: 'Purchase 1',      // should be stripped
        guid: 'mock-guid',          // should be stripped
        archived: false,             // should be stripped
        canDelete: true,             // should be stripped
        canEdit: false,              // should be stripped
        createdAt: 3000,             // should be stripped
        updatedAt: 4000,             // should be stripped
        closedAt: 5000,              // should be stripped
      })
      expect(result.name).toBe('PO-001')
      expect(result.statusId).toBe(5)
      expect(result).not.toHaveProperty('approvalStatus')
      expect(result).not.toHaveProperty('subject')
      expect(result).not.toHaveProperty('guid')
      expect(result).not.toHaveProperty('archived')
      expect(result).not.toHaveProperty('canDelete')
      expect(result).not.toHaveProperty('canEdit')
    })

    it('merges numeric keys into fieldValueDetails', () => {
      const result = transformPurchaseForServer({
        name: 'PO-001',
        fieldValueDetails: { '100': 'existing' },
        '200': 'new-custom',
      })
      expect(result.fieldValueDetails['100']).toBe('existing')
      expect(result.fieldValueDetails['200']).toBe('new-custom')
    })

    it('creates fieldValueDetails if not present when numeric keys exist', () => {
      const result = transformPurchaseForServer({
        name: 'PO-001',
        '200': 'custom-val',
      })
      expect(result.fieldValueDetails['200']).toBe('custom-val')
    })

    it('strips calculated amount fields from fieldValueDetails', () => {
      const result = transformPurchaseForServer({
        name: 'PO-001',
        fieldValueDetails: { '100': 'val' },
        '100Amount': 999,
      })
      expect(result).not.toHaveProperty('100Amount')
    })

    it('handles empty description as empty string', () => {
      const result = transformPurchaseForServer({
        name: 'PO-001',
        description: '',
      })
      expect(result.description).toBe('')
    })

    it('handles null description', () => {
      const result = transformPurchaseForServer({
        name: 'PO-001',
        description: null,
      })
      expect(result.description).toBe('')
    })

    it('transforms shippingAddress for server', () => {
      const result = transformPurchaseForServer({
        name: 'PO-001',
        shippingAddress: {
          street: '123 Main',
          landmark: 'Park',
          city: 'City',
          pinCode: '12345',
          state: 'State',
          country: 'Country',
        },
      })
      expect(result.sStreetLine1).toBe('123 Main')
      expect(result.sCity).toBe('City')
      expect(result).not.toHaveProperty('shippingAddress')
    })

    it('transforms billingAddress for server', () => {
      const result = transformPurchaseForServer({
        name: 'PO-001',
        billingAddress: {
          street: '456 Oak',
          landmark: 'Mall',
          city: 'Town',
          pinCode: '67890',
          state: 'State2',
          country: 'Country2',
        },
      })
      expect(result.bStreetLine1).toBe('456 Oak')
      expect(result.bCity).toBe('Town')
      expect(result).not.toHaveProperty('billingAddress')
    })

    it('transforms signingAuthorities for server with orderId and defaults', () => {
      const result = transformPurchaseForServer({
        name: 'PO-001',
        signingAuthorities: [
          { signingPlace: 'Office', signingAuthority: 'John' },
          { signingPlace: '', signingAuthority: '' },
        ],
      })
      expect(result.signingAuthorities).toHaveLength(2)
      expect(result.signingAuthorities[0].orderId).toBe(1)
      expect(result.signingAuthorities[0].signingPlace).toBe('Office')
      expect(result.signingAuthorities[1].orderId).toBe(2)
      expect(result.signingAuthorities[1].signingPlace).toBe('')
      expect(result.signingAuthorities[1].signingAuthority).toBe('')
    })

    it('sets empty array for signingAuthorities when empty', () => {
      const result = transformPurchaseForServer({
        name: 'PO-001',
        signingAuthorities: [],
      })
      expect(result.signingAuthorities).toEqual([])
    })

    it('handles null signingAuthorities', () => {
      const result = transformPurchaseForServer({
        name: 'PO-001',
        signingAuthorities: null,
      })
      expect(result.signingAuthorities).toEqual([])
    })

    it('excludes fieldValueDetails from top-level when present', () => {
      const result = transformPurchaseForServer({
        name: 'PO-001',
        fieldValueDetails: { '100': 'val' },
      })
      expect(result.fieldValueDetails).toEqual({ '100': 'val' })
    })

    it('does not add fieldValueDetails when absent and no numeric keys', () => {
      const result = transformPurchaseForServer({
        name: 'PO-001',
      })
      expect(result).not.toHaveProperty('fieldValueDetails')
    })
  })

  describe('transformPurchaseForList - additional edge cases', () => {
    it('maps archived from removed', () => {
      const result = transformPurchaseForList({ removed: true })
      expect(result.archived).toBe(true)
    })

    it('maps approvalStatus', () => {
      const result = transformPurchaseForList({ approvalStatus: 'pending' })
      expect(result.approvalStatus).toBe('pending')
    })

    it('maps tags', () => {
      const result = transformPurchaseForList({ tags: ['urgent', 'hardware'] })
      expect(result.tags).toEqual(['urgent', 'hardware'])
    })

    it('maps paymentStatus', () => {
      const result = transformPurchaseForList({ paymentStatus: 'paid' })
      expect(result.paymentStatus).toBe('paid')
    })
  })

  describe('transformPurchaseForDetail - additional edge cases', () => {
    it('maps notes and noteAttachments', () => {
      const result = transformPurchaseForDetail({
        id: 1,
        notes: 'Some notes',
        noteAttachments: [{ id: 1 }],
      })
      expect(result.notes).toBe('Some notes')
      expect(result.noteAttachments).toHaveLength(1)
    })

    it('maps approvalType', () => {
      const result = transformPurchaseForDetail({ id: 1, approvalType: 'unanimous' })
      expect(result.approvalType).toBe('unanimous')
    })

    it('maps vendorInfo', () => {
      const result = transformPurchaseForDetail({ id: 1, vendorInfo: { name: 'Vendor' } })
      expect(result.vendorInfo).toEqual({ name: 'Vendor' })
    })
  })

  describe('transformShippingAddressForServer - all fields', () => {
    it('maps all address fields including null values', () => {
      const result = transformShippingAddressForServer({
        street: null,
        landmark: undefined,
        city: 'City',
        pinCode: null,
        state: null,
        country: 'US',
      })
      expect(result.sStreetLine1).toBeNull()
      expect(result.sCity).toBe('City')
      expect(result.sCountry).toBe('US')
    })
  })

  describe('transformBillingAddressForServer - all fields', () => {
    it('maps all address fields', () => {
      const result = transformBillingAddressForServer({
        street: '100 Oak Ave',
        landmark: 'Near Mall',
        city: 'Metropolis',
        pinCode: '54321',
        state: 'NY',
        country: 'US',
      })
      expect(result.bStreetLine1).toBe('100 Oak Ave')
      expect(result.bStreetLine2).toBe('Near Mall')
      expect(result.bCity).toBe('Metropolis')
      expect(result.bZipCode).toBe('54321')
      expect(result.bState).toBe('NY')
      expect(result.bCountry).toBe('US')
    })
  })
})
