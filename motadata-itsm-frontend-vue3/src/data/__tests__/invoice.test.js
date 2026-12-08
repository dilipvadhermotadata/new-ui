import { describe, it, expect } from 'vitest'
import { transformInvoice, transformInvoiceForServer } from '@data/invoice'

describe('invoice.js', () => {
  describe('transformInvoice', () => {
    it('maps all fields correctly', () => {
      expect(transformInvoice({
        id: 1,
        name: 'INV-001',
        invoiceNumber: 'INV001',
        billDate: 1000,
        amount: 500,
        dueDate: 2000,
        description: 'Monthly',
        fileAttachments: [],
        createdById: 10,
        deleteableOob: true,
        updatebleOob: false,
      })).toEqual({
        id: 1,
        name: 'INV-001',
        invoiceNumber: 'INV001',
        billDate: 1000,
        amount: 500,
        dueDate: 2000,
        description: 'Monthly',
        fileAttachments: [],
        createdBy: 10,
        canDelete: true,
        canEdit: false,
      })
    })
  })

  describe('transformInvoiceForServer', () => {
    it('excludes id, createdBy, canDelete, canEdit', () => {
      expect(transformInvoiceForServer({
        name: 'INV-001',
        invoiceNumber: 'INV001',
        billDate: 1000,
        amount: 500,
        dueDate: 2000,
        description: 'Monthly',
        fileAttachments: [],
      })).toEqual({
        name: 'INV-001',
        invoiceNumber: 'INV001',
        billDate: 1000,
        amount: 500,
        dueDate: 2000,
        description: 'Monthly',
        fileAttachments: [],
      })
    })

    it('does not include id in server payload', () => {
      const result = transformInvoiceForServer({ id: 1, name: 'INV' })
      expect(result).not.toHaveProperty('id')
    })

    it('does not include createdBy, canDelete, canEdit', () => {
      const result = transformInvoiceForServer({
        name: 'INV',
        createdBy: 10,
        canDelete: true,
        canEdit: false,
      })
      expect(result).not.toHaveProperty('createdBy')
      expect(result).not.toHaveProperty('canDelete')
      expect(result).not.toHaveProperty('canEdit')
    })
  })

  describe('transformInvoice - edge cases', () => {
    it('handles null fileAttachments', () => {
      const result = transformInvoice({ id: 1, fileAttachments: null })
      expect(result.fileAttachments).toBeNull()
    })

    it('maps createdById to createdBy', () => {
      const result = transformInvoice({ createdById: 42 })
      expect(result.createdBy).toBe(42)
    })
  })
})
