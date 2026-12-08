/**
 * Test type: Unit (mandatory) — digital-signature-api.js
 * Asserts URL, HTTP method, payload, params, transforms, and response shaping.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/digital-signature', () => ({
  transformProvider: vi.fn((d) => ({ ...d, _provider: true })),
  transformProviderForServer: vi.fn((d) => ({ ...d, _server: true })),
  transformTemplate: vi.fn((d) => ({ ...d, _template: true })),
  transformTemplateById: vi.fn((d) => ({ ...d, _byId: true })),
  transformTemplatePreview: vi.fn((d) => ({ ...d, _preview: true })),
  transformTemplateForServer: vi.fn((d) => ({ ...d, _templateServer: true })),
  transformSendSignatureRequestForServer: vi.fn((d) =>
    d?.refId === '__invalid__' ? null : { ...d, _send: true }
  ),
  transformSignatureRequest: vi.fn((d) => ({ ...d, _sigReq: true })),
  transformSigner: vi.fn((d) => d),
}))

vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

import api from '@/api'
import { isPortalLogin } from '@/utils/auth'
import {
  searchProvidersApi,
  saveProviderApi,
  updateProviderApi,
  deleteProviderApi,
  testProviderConnectionApi,
  searchTemplatesApi,
  saveTemplateApi,
  updateTemplateApi,
  deleteTemplateApi,
  getTemplateByIdApi,
  getTemplatePreviewApi,
  sendSignatureRequestApi,
  searchResourceDigitalSignaturesApi,
  searchApprovalSignersByQualApi,
  removeSignerFromEnvelopeApi,
  remindSignerApi,
  downloadSignerApi,
} from '../digital-signature-api.js'

describe('digital-signature-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── searchProvidersApi ──────────────────────────────────────────────
  describe('searchProvidersApi', () => {
    it('POSTs to /digital-signature/providers/search/byqual with qualDetails', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const out = await searchProvidersApi({ q: 'a' }, 50, 10, 'name')
      expect(api.post).toHaveBeenCalledWith(
        '/digital-signature/providers/search/byqual',
        { qualDetails: { q: 'a' } },
        { params: { offset: 10, size: 50, sort_by: 'name' } }
      )
      expect(out.items).toHaveLength(2)
      expect(out.items[0]._provider).toBe(true)
      expect(out.total).toBe(2)
    })

    it('omits qualDetails when qualifications is null', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchProvidersApi(null)
      expect(api.post).toHaveBeenCalledWith(
        '/digital-signature/providers/search/byqual',
        {},
        { params: { offset: 0, size: 1000 } }
      )
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await searchProvidersApi(null, undefined, 0)
      expect(api.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('returns { items: [], total: 0 } and logs on error', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      api.post.mockRejectedValueOnce({ response: { data: { userMessage: 'boom' } } })
      const out = await searchProvidersApi(null)
      expect(out).toEqual({ items: [], total: 0 })
      expect(consoleSpy).toHaveBeenCalledWith('boom')
      consoleSpy.mockRestore()
    })

    it('handles error without response.data gracefully', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      api.post.mockRejectedValueOnce(new Error('x'))
      const out = await searchProvidersApi(null)
      expect(out).toEqual({ items: [], total: 0 })
      consoleSpy.mockRestore()
    })

    it('falls back to empty objectList and totalCount=0', async () => {
      api.post.mockResolvedValueOnce({})
      const out = await searchProvidersApi(null)
      expect(out).toEqual({ items: [], total: 0 })
    })
  })

  // ── saveProviderApi ─────────────────────────────────────────────────
  describe('saveProviderApi', () => {
    it('POSTs to /digital-signature/providers and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 5 })
      const out = await saveProviderApi({ name: 'X' })
      expect(api.post).toHaveBeenCalledWith(
        '/digital-signature/providers',
        expect.objectContaining({ name: 'X', _server: true }),
        expect.objectContaining({ message: 'created_successfully' })
      )
      expect(out._provider).toBe(true)
    })
  })

  // ── updateProviderApi ───────────────────────────────────────────────
  describe('updateProviderApi', () => {
    it('PATCHes /digital-signature/providers/:id and transforms response', async () => {
      api.patch.mockResolvedValueOnce({ id: 7 })
      const out = await updateProviderApi({ id: 7, name: 'Y' })
      expect(api.patch).toHaveBeenCalledWith(
        '/digital-signature/providers/7',
        expect.objectContaining({ id: 7, _server: true }),
        expect.objectContaining({ message: 'updated_successfully' })
      )
      expect(out._provider).toBe(true)
    })
  })

  // ── deleteProviderApi ───────────────────────────────────────────────
  describe('deleteProviderApi', () => {
    it('DELETEs /digital-signature/providers/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteProviderApi(11)
      expect(api.delete).toHaveBeenCalledWith(
        '/digital-signature/providers/11',
        expect.objectContaining({ message: 'deleted_successfully' })
      )
    })
  })

  // ── testProviderConnectionApi ──────────────────────────────────────
  describe('testProviderConnectionApi', () => {
    it('POSTs to /digital-signature/providers/testconnection with notify=false', async () => {
      api.post.mockResolvedValueOnce({})
      await testProviderConnectionApi({ name: 'Z' })
      expect(api.post).toHaveBeenCalledWith(
        '/digital-signature/providers/testconnection',
        expect.objectContaining({ name: 'Z', _server: true }),
        { notify: false }
      )
    })
  })

  // ── searchTemplatesApi ─────────────────────────────────────────────
  describe('searchTemplatesApi', () => {
    it('POSTs to /digital-signature/templates/:module/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const out = await searchTemplatesApi({ module: 'request' }, 25, 0, 'name')
      expect(api.post).toHaveBeenCalledWith(
        '/digital-signature/templates/request/search/byqual',
        { qualDetails: { module: 'request' } },
        { params: { offset: 0, size: 25, sort_by: 'name' } }
      )
      expect(out.items[0]._template).toBe(true)
      expect(out.total).toBe(1)
    })

    it('handles missing qualifications.module → URL contains undefined module segment', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await searchTemplatesApi(undefined)
      // qualifications is undefined → model is undefined; URL contains literal "undefined"
      expect(api.post.mock.calls[0][0]).toBe('/digital-signature/templates/undefined/search/byqual')
      expect(api.post.mock.calls[0][1]).toEqual({})
    })
  })

  // ── saveTemplateApi ────────────────────────────────────────────────
  describe('saveTemplateApi', () => {
    it('POSTs to /digital-signature/templates and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const out = await saveTemplateApi({ name: 'T1' })
      expect(api.post).toHaveBeenCalledWith(
        '/digital-signature/templates',
        expect.objectContaining({ name: 'T1', _templateServer: true }),
        expect.objectContaining({ message: 'created_successfully' })
      )
      expect(out._template).toBe(true)
    })
  })

  // ── updateTemplateApi ──────────────────────────────────────────────
  describe('updateTemplateApi', () => {
    it('PATCHes /digital-signature/templates/:id and transforms response', async () => {
      api.patch.mockResolvedValueOnce({ id: 9 })
      const out = await updateTemplateApi({ id: 9, name: 'T9' })
      expect(api.patch).toHaveBeenCalledWith(
        '/digital-signature/templates/9',
        expect.objectContaining({ id: 9, _templateServer: true }),
        expect.objectContaining({ message: 'updated_successfully' })
      )
      expect(out._template).toBe(true)
    })
  })

  // ── deleteTemplateApi ──────────────────────────────────────────────
  describe('deleteTemplateApi', () => {
    it('DELETEs /digital-signature/templates/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteTemplateApi(2)
      expect(api.delete).toHaveBeenCalledWith(
        '/digital-signature/templates/2',
        expect.objectContaining({ message: 'deleted_successfully' })
      )
    })
  })

  // ── getTemplateByIdApi ─────────────────────────────────────────────
  describe('getTemplateByIdApi', () => {
    it('GETs /digital-signature/templates/:id and transforms', async () => {
      api.get.mockResolvedValueOnce({ id: 3 })
      const out = await getTemplateByIdApi(3)
      expect(api.get).toHaveBeenCalledWith('/digital-signature/templates/3')
      expect(out._byId).toBe(true)
    })
  })

  // ── getTemplatePreviewApi ──────────────────────────────────────────
  describe('getTemplatePreviewApi', () => {
    it('GETs /digital-signature/<module>/<refId>/preview/<templateId>, lowercases module', async () => {
      api.get.mockResolvedValueOnce({ html: 'x' })
      const out = await getTemplatePreviewApi('CHANGE', 100, 5)
      expect(api.get).toHaveBeenCalledWith('/digital-signature/change/100/preview/5')
      expect(out._preview).toBe(true)
    })

    it('defaults module to "request" when falsy', async () => {
      api.get.mockResolvedValueOnce({})
      await getTemplatePreviewApi('', 1, 2)
      expect(api.get).toHaveBeenCalledWith('/digital-signature/request/1/preview/2')
    })
  })

  // ── sendSignatureRequestApi ────────────────────────────────────────
  describe('sendSignatureRequestApi', () => {
    it('POSTs to /digital-signature/<module>/<refId>/send with success message', async () => {
      api.post.mockResolvedValueOnce({})
      await sendSignatureRequestApi('request', 42, { foo: 'bar' })
      expect(api.post).toHaveBeenCalledWith(
        '/digital-signature/request/42/send',
        expect.objectContaining({ foo: 'bar', refId: 42, _send: true }),
        expect.objectContaining({ message: 'sent_successfully' })
      )
    })

    it('rejects when transform returns null', async () => {
      await expect(sendSignatureRequestApi('request', '__invalid__', {})).rejects.toThrow(
        'Invalid send signature request data'
      )
      expect(api.post).not.toHaveBeenCalled()
    })
  })

  // ── searchResourceDigitalSignaturesApi ─────────────────────────────
  describe('searchResourceDigitalSignaturesApi', () => {
    it('POSTs to /<module>/<refId>/digital-signature/approval/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const out = await searchResourceDigitalSignaturesApi('request', 7, { x: 1 })
      expect(api.post).toHaveBeenCalledWith(
        '/request/7/digital-signature/approval/search/byqual',
        { qualDetails: { x: 1 } },
        { params: { offset: 0, size: 25 }, notify: false }
      )
      expect(out.items[0]._sigReq).toBe(true)
      expect(out.total).toBe(1)
    })

    it('falls back to data.items / data.total when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ items: [{ id: 1 }, { id: 2 }] })
      const out = await searchResourceDigitalSignaturesApi('change', 1, null)
      expect(out.items).toHaveLength(2)
      expect(out.total).toBe(2)
    })

    it('honours custom limit/offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchResourceDigitalSignaturesApi('change', 1, null, 50, 100)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 100, size: 50 })
    })

    it('maps service_catalog module to request segment in the URL', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchResourceDigitalSignaturesApi('service_catalog', 7, null)
      expect(api.post.mock.calls[0][0]).toBe('/request/7/digital-signature/approval/search/byqual')
    })

    it('keeps a non-service-catalog module segment unchanged', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchResourceDigitalSignaturesApi('change', 7, null)
      expect(api.post.mock.calls[0][0]).toBe('/change/7/digital-signature/approval/search/byqual')
    })
  })

  // ── searchApprovalSignersByQualApi ────────────────────────────────
  describe('searchApprovalSignersByQualApi', () => {
    it('POSTs to /digital-signature/approval/<id>/signers/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const out = await searchApprovalSignersByQualApi(33, { foo: 1 })
      expect(api.post).toHaveBeenCalledWith(
        '/digital-signature/approval/33/signers/search/byqual',
        { qualDetails: { foo: 1 } },
        { params: { offset: 0, size: 1000 }, notify: false }
      )
      expect(out.items).toEqual([{ id: 1 }])
      expect(out.total).toBe(1)
    })

    it('falls back through items + length', async () => {
      api.post.mockResolvedValueOnce({ items: [{ id: 1 }, { id: 2 }] })
      const out = await searchApprovalSignersByQualApi(1, null)
      expect(out.total).toBe(2)
    })

    it('prepends /cportal to the URL when on a portal login', async () => {
      isPortalLogin.mockReturnValueOnce(true)
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchApprovalSignersByQualApi(33, { foo: 1 })
      expect(api.post.mock.calls[0][0]).toBe(
        '/cportal/digital-signature/approval/33/signers/search/byqual'
      )
    })
  })

  // ── removeSignerFromEnvelopeApi ───────────────────────────────────
  describe('removeSignerFromEnvelopeApi', () => {
    it('DELETEs /digital-signature/approval/<id>/signers/<sid>/remove-from-envelope', async () => {
      api.delete.mockResolvedValueOnce({})
      await removeSignerFromEnvelopeApi(1, 2)
      expect(api.delete).toHaveBeenCalledWith(
        '/digital-signature/approval/1/signers/2/remove-from-envelope',
        expect.objectContaining({ message: 'deleted_successfully' })
      )
    })
  })

  // ── remindSignerApi ───────────────────────────────────────────────
  describe('remindSignerApi', () => {
    it('POSTs empty body to /digital-signature/approval/<id>/signers/<sid>/remind', async () => {
      api.post.mockResolvedValueOnce({})
      await remindSignerApi(5, 6)
      expect(api.post).toHaveBeenCalledWith(
        '/digital-signature/approval/5/signers/6/remind',
        {},
        expect.objectContaining({ message: 'sent_successfully' })
      )
    })
  })

  // ── downloadSignerApi ─────────────────────────────────────────────
  describe('downloadSignerApi', () => {
    let createSpy
    let revokeSpy
    let appendSpy
    let removeSpy
    let clickSpy

    beforeEach(() => {
      // jsdom doesn't define URL.createObjectURL by default; install it first.
      window.URL.createObjectURL = vi.fn()
      window.URL.revokeObjectURL = vi.fn()
      createSpy = vi.spyOn(window.URL, 'createObjectURL').mockReturnValue('blob:mock-url')
      revokeSpy = vi.spyOn(window.URL, 'revokeObjectURL').mockImplementation(() => {})
      appendSpy = vi.spyOn(document.body, 'appendChild')
      removeSpy = vi.spyOn(document.body, 'removeChild')
      clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    })

    it('downloads with response.fileName and content-type when present', async () => {
      api.get.mockResolvedValueOnce({
        data: 'BLOB',
        fileName: 'signed.pdf',
        headers: { 'content-type': 'application/pdf' },
      })
      await downloadSignerApi(99)
      expect(api.get).toHaveBeenCalledWith(
        '/digital-signature/approval/99/download',
        expect.objectContaining({ responseType: 'blob', isResponseHeader: true })
      )
      expect(createSpy).toHaveBeenCalled()
      expect(clickSpy).toHaveBeenCalled()
      expect(revokeSpy).toHaveBeenCalledWith('blob:mock-url')
      // Anchor inserted then removed
      expect(appendSpy).toHaveBeenCalled()
      expect(removeSpy).toHaveBeenCalled()
    })

    it('falls back to default filename when response has no fileName', async () => {
      api.get.mockResolvedValueOnce({ data: 'BLOB', headers: undefined })
      await downloadSignerApi(7)
      // The anchor is the element appended right before .click()
      const anchor = appendSpy.mock.calls.find(([el]) => el && el.tagName === 'A')?.[0]
      expect(anchor).toBeDefined()
      expect(anchor.download).toBe('document_7.pdf')
      expect(anchor.href).toContain('blob:mock-url')
    })
  })
})
