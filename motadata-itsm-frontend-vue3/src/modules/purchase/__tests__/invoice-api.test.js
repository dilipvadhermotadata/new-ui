import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, source) => ({
    field,
    op,
    value,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
}))

vi.mock('@data/invoice', () => ({
  transformInvoice: vi.fn((d) => ({ ...d, _invoice: true })),
  transformInvoiceForServer: vi.fn((d) => ({ ...d, _serverInvoice: true })),
}))

import {
  getInvoicesApi,
  createInvoiceApi,
  updateInvoiceApi,
  deleteInvoiceApi,
} from '../invoice-api'

describe('Invoice API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getInvoicesApi', () => {
    it('calls POST /purchase/{poId}/invoice/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getInvoicesApi(10, {}, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/10/invoice/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({ params: { offset: 0, size: 20 } })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]).toHaveProperty('_invoice', true)
      expect(result.total).toBe(1)
    })

    it('builds qualifications when filter has name', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getInvoicesApi(10, { name: 'test' }, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/10/invoice/search/byqual',
        expect.objectContaining({
          qualDetails: expect.objectContaining({ quals: expect.any(Array) }),
        }),
        expect.any(Object)
      )
    })

    it('builds qualifications when filter has enabled', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getInvoicesApi(10, { enabled: true }, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/10/invoice/search/byqual',
        expect.objectContaining({
          qualDetails: expect.objectContaining({ quals: expect.any(Array) }),
        }),
        expect.any(Object)
      )
    })
  })

  describe('createInvoiceApi', () => {
    it('calls POST /purchase/{poId}/invoice', async () => {
      api.post.mockResolvedValueOnce({ id: 1, invoiceNumber: 'INV-001' })
      const result = await createInvoiceApi(10, { invoiceNumber: 'INV-001' })
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/10/invoice',
        expect.objectContaining({ _serverInvoice: true }),
        expect.any(Object)
      )
      expect(result).toHaveProperty('_invoice', true)
    })
  })

  describe('updateInvoiceApi', () => {
    it('calls PATCH /purchase/invoice/{id}', async () => {
      api.patch.mockResolvedValueOnce({ id: 5, invoiceNumber: 'INV-002' })
      const result = await updateInvoiceApi({ id: 5, invoiceNumber: 'INV-002' })
      expect(api.patch).toHaveBeenCalledWith(
        '/purchase/invoice/5',
        expect.objectContaining({ _serverInvoice: true }),
        expect.any(Object)
      )
      expect(result).toHaveProperty('_invoice', true)
    })
  })

  describe('deleteInvoiceApi', () => {
    it('calls DELETE /purchase/invoice/{id}', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteInvoiceApi(5)
      expect(api.delete).toHaveBeenCalledWith('/purchase/invoice/5', expect.any(Object))
    })
  })
})

describe('Invoice API — qualification and response fallbacks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('builds qualifications when the filter carries a name', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getInvoicesApi(10, { name: 'ACME' }, 20, 0)
    expect(api.post.mock.calls[0][1].qualDetails).toBeDefined()
  })

  it('builds qualifications when the filter only carries the enabled flag', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getInvoicesApi(10, { enabled: true }, 20, 0)
    expect(api.post.mock.calls[0][1].qualDetails).toBeDefined()
  })

  it('sends no qualifications for an empty filter', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getInvoicesApi(10, {}, 20, 0)
    expect(api.post.mock.calls[0][1].qualDetails).toBeUndefined()
  })

  it('returns an empty list when the response has no objectList', async () => {
    api.post.mockResolvedValueOnce({ totalCount: 0 })
    const result = await getInvoicesApi(10, {}, 20, 0)
    expect(result.items).toEqual([])
    expect(result.total).toBe(0)
  })

  it('defaults the page size to 1000 when no limit is given', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getInvoicesApi(10, {}, undefined, 0)
    expect(api.post.mock.calls[0][2].params.size).toBe(1000)
  })

  it('defaults the offset to zero when none is given', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getInvoicesApi(10, {}, 20, undefined)
    expect(api.post.mock.calls[0][2].params.offset).toBe(0)
  })
})
