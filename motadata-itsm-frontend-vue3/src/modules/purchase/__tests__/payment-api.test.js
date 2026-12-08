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

vi.mock('@data/payment', () => ({
  transformPayment: vi.fn((d) => ({ ...d, _payment: true })),
  transformPaymentForServer: vi.fn((d) => ({ ...d, _serverPayment: true })),
}))

import {
  getPaymentApi,
  createPaymentApi,
  updatePaymentApi,
  deletePaymentApi,
} from '../payment-api'

describe('Payment API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getPaymentApi', () => {
    it('calls POST /purchase/{poId}/payment/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getPaymentApi(10, {}, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/10/payment/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({ params: { offset: 0, size: 20 } })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]).toHaveProperty('_payment', true)
      expect(result.total).toBe(1)
    })

    it('builds qualifications when filter has name', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPaymentApi(10, { name: 'test' }, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/10/payment/search/byqual',
        expect.objectContaining({
          qualDetails: expect.objectContaining({ quals: expect.any(Array) }),
        }),
        expect.any(Object)
      )
    })

    it('builds qualifications when filter has enabled', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPaymentApi(10, { enabled: true }, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/10/payment/search/byqual',
        expect.objectContaining({
          qualDetails: expect.objectContaining({ quals: expect.any(Array) }),
        }),
        expect.any(Object)
      )
    })
  })

  describe('createPaymentApi', () => {
    it('calls POST /purchase/{poId}/payment', async () => {
      api.post.mockResolvedValueOnce({ id: 1, amount: 500 })
      const result = await createPaymentApi(10, { amount: 500 })
      expect(api.post).toHaveBeenCalledWith(
        '/purchase/10/payment',
        expect.objectContaining({ _serverPayment: true }),
        expect.any(Object)
      )
      expect(result).toHaveProperty('_payment', true)
    })
  })

  describe('updatePaymentApi', () => {
    it('calls PATCH /purchase/payment/{id}', async () => {
      api.patch.mockResolvedValueOnce({ id: 5, amount: 600 })
      const result = await updatePaymentApi({ id: 5, amount: 600 })
      expect(api.patch).toHaveBeenCalledWith(
        '/purchase/payment/5',
        expect.objectContaining({ _serverPayment: true }),
        expect.any(Object)
      )
      expect(result).toHaveProperty('_payment', true)
    })
  })

  describe('deletePaymentApi', () => {
    it('calls DELETE /purchase/payment/{id}', async () => {
      api.delete.mockResolvedValueOnce({})
      await deletePaymentApi(5)
      expect(api.delete).toHaveBeenCalledWith('/purchase/payment/5', expect.any(Object))
    })
  })
})

describe('Payment API — qualification and response fallbacks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('builds qualifications when the filter carries a name', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getPaymentApi(10, { name: 'ACME' }, 20, 0)
    expect(api.post.mock.calls[0][1].qualDetails).toBeDefined()
  })

  it('builds qualifications when the filter only carries the enabled flag', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getPaymentApi(10, { enabled: true }, 20, 0)
    expect(api.post.mock.calls[0][1].qualDetails).toBeDefined()
  })

  it('sends no qualifications for an empty filter', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getPaymentApi(10, {}, 20, 0)
    expect(api.post.mock.calls[0][1].qualDetails).toBeUndefined()
  })

  it('returns an empty list when the response has no objectList', async () => {
    api.post.mockResolvedValueOnce({ totalCount: 0 })
    const result = await getPaymentApi(10, {}, 20, 0)
    expect(result.items).toEqual([])
    expect(result.total).toBe(0)
  })

  it('defaults the page size to 1000 when no limit is given', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getPaymentApi(10, {}, undefined, 0)
    expect(api.post.mock.calls[0][2].params.size).toBe(1000)
  })

  it('defaults the offset to zero when none is given', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getPaymentApi(10, {}, 20, undefined)
    expect(api.post.mock.calls[0][2].params.offset).toBe(0)
  })
})
