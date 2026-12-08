import { describe, it, expect } from 'vitest'
import { transformPayment, transformPaymentForServer } from '@data/payment'

describe('payment.js', () => {
  describe('transformPayment', () => {
    it('maps all fields correctly', () => {
      expect(transformPayment({
        id: 1,
        name: 'Monthly Payment',
        paymentDate: 1000,
        amount: 500,
        description: 'Desc',
        fileAttachments: [{ id: 1 }],
        createdById: 10,
        deleteableOob: true,
        updatebleOob: false,
      })).toEqual({
        id: 1,
        name: 'Monthly Payment',
        paymentDate: 1000,
        amount: 500,
        description: 'Desc',
        fileAttachments: [{ id: 1 }],
        createdBy: 10,
        canDelete: true,
        canEdit: false,
      })
    })
  })

  describe('transformPaymentForServer', () => {
    it('excludes id, createdBy, canDelete, canEdit', () => {
      expect(transformPaymentForServer({
        name: 'Payment',
        paymentDate: 1000,
        amount: 500,
        description: 'Desc',
        fileAttachments: [],
      })).toEqual({
        name: 'Payment',
        paymentDate: 1000,
        amount: 500,
        description: 'Desc',
        fileAttachments: [],
      })
    })
  })
})
