import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(
    (field, op, value, type, source) => ({ field, op, value, type, source })
  ),
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
}))

vi.mock('@data/invoice', () => ({
  transformInvoice: vi.fn((d) => ({ ...d, _invoice: true })),
  transformInvoiceForServer: vi.fn((d) => ({ ...d, _serverInvoice: true })),
}))

vi.mock('@data/payment', () => ({
  transformPayment: vi.fn((d) => ({ ...d, _payment: true })),
  transformPaymentForServer: vi.fn((d) => ({ ...d, _serverPayment: true })),
}))

import {
  getInvoicesApi,
  createInvoiceApi,
  updateInvoiceApi,
  deleteInvoiceApi,
} from '../../invoice-api'

import {
  getPaymentApi,
  createPaymentApi,
  updatePaymentApi,
  deletePaymentApi,
} from '../../payment-api'

describe('Integration: Settlement Flow (Invoice + Payment)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Invoice CRUD lifecycle', () => {
    it('list → create → update → delete', async () => {
      // Step 1: List invoices
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, invoiceNumber: 'INV-001' }],
        totalCount: 1,
      })
      const listResult = await getInvoicesApi(10, {}, 20, 0)
      expect(listResult.items).toHaveLength(1)
      expect(listResult.total).toBe(1)

      // Step 2: Create invoice
      api.post.mockResolvedValueOnce({ id: 2, invoiceNumber: 'INV-002' })
      const created = await createInvoiceApi(10, {
        invoiceNumber: 'INV-002',
        amount: 500,
      })
      expect(created).toHaveProperty('_invoice', true)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/10/invoice',
        expect.objectContaining({ _serverInvoice: true }),
        expect.any(Object)
      )

      // Step 3: Update invoice
      api.patch.mockResolvedValueOnce({ id: 2, amount: 600 })
      const updated = await updateInvoiceApi({ id: 2, amount: 600 })
      expect(updated).toHaveProperty('_invoice', true)
      expect(api.patch).toHaveBeenCalledWith(
        '/purchase/invoice/2',
        expect.objectContaining({ _serverInvoice: true }),
        expect.any(Object)
      )

      // Step 4: Delete invoice
      api.delete.mockResolvedValueOnce({})
      await deleteInvoiceApi(2)
      expect(api.delete).toHaveBeenCalledWith(
        '/purchase/invoice/2',
        expect.any(Object)
      )
    })
  })

  describe('Payment CRUD lifecycle', () => {
    it('list → create → update → delete', async () => {
      // Step 1: List payments
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, amount: 300 }],
        totalCount: 1,
      })
      const listResult = await getPaymentApi(10, {}, 20, 0)
      expect(listResult.items).toHaveLength(1)

      // Step 2: Create payment
      api.post.mockResolvedValueOnce({ id: 2, amount: 500 })
      const created = await createPaymentApi(10, { amount: 500 })
      expect(created).toHaveProperty('_payment', true)

      // Step 3: Update payment
      api.patch.mockResolvedValueOnce({ id: 2, amount: 700 })
      const updated = await updatePaymentApi({ id: 2, amount: 700 })
      expect(updated).toHaveProperty('_payment', true)

      // Step 4: Delete payment
      api.delete.mockResolvedValueOnce({})
      await deletePaymentApi(2)
      expect(api.delete).toHaveBeenCalledWith(
        '/purchase/payment/2',
        expect.any(Object)
      )
    })
  })

  describe('Search with filters', () => {
    it('builds correct qualifications for invoice name search', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getInvoicesApi(10, { name: 'test-invoice' }, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/10/invoice/search/byqual',
        expect.objectContaining({
          qualDetails: expect.objectContaining({
            quals: expect.arrayContaining([
              expect.objectContaining({ field: 'name', op: 'contains', value: 'test-invoice' }),
            ]),
          }),
        }),
        expect.any(Object)
      )
    })

    it('builds correct qualifications for enabled filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPaymentApi(10, { enabled: true }, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/10/payment/search/byqual',
        expect.objectContaining({
          qualDetails: expect.objectContaining({
            quals: expect.arrayContaining([
              expect.objectContaining({ field: 'disabled', op: 'equal', value: false }),
            ]),
          }),
        }),
        expect.any(Object)
      )
    })

    it('builds qualifications for both name and enabled filters', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getInvoicesApi(10, { name: 'search', enabled: true }, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/10/invoice/search/byqual',
        expect.objectContaining({
          qualDetails: expect.objectContaining({
            quals: expect.arrayContaining([
              expect.objectContaining({ field: 'name' }),
              expect.objectContaining({ field: 'disabled' }),
            ]),
          }),
        }),
        expect.any(Object)
      )
    })
  })
})
