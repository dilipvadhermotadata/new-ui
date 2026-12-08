import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@api', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))
vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => `enc_${v}`),
}))
vi.mock('@data/admin-audit', () => ({
  transformAdminAudit: vi.fn((d) => ({ ...d, _audit: true })),
}))
vi.mock('@data/ssl-certificate', () => ({
  transformSslCertificateResponse: vi.fn((d) => ({ ...d, _response: true })),
  transformValidationResponse: vi.fn((d) => ({ ...d, _validation: true })),
  transformApplyStatusResponse: vi.fn((d) => ({ ...d, _applyStatus: true })),
  transformSslCertificate: vi.fn((d) => ({ ...d, _certificate: true })),
  transformExpiryAlertsForServer: vi.fn((d) => ({ ...d, _forServer: true })),
}))

import api from '@api'
import { getEncryptedPassword } from '@utils/password'
import { transformApplyStatusResponse } from '@data/ssl-certificate'
import {
  getSslCertificateApi,
  validateSslCertificateApi,
  applySslCertificateApi,
  getSslCertificateApplyStatusApi,
  retrySslCertificateApi,
  updateSslCertificateAlertsApi,
  getSslAuditApi,
} from '../ssl-certificate-api'

const makeFile = (name) => new File(['content'], name, { type: 'application/x-x509-ca-cert' })

// Pulls the FormData out of the recorded api.post call
const postedFormData = () => api.post.mock.calls[0][1]

describe('ssl-certificate-api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getSslCertificateApi', () => {
    it('gets /ssl/certificate scoped to the application_service group', async () => {
      api.get.mockResolvedValueOnce({ certificate: { id: 1 } })
      await getSslCertificateApi()
      expect(api.get).toHaveBeenCalledWith('/ssl/certificate', {
        params: { serviceGroup: 'application_service' },
        notify: false,
      })
    })

    it('suppresses the default error toast so an unconfigured cert is not noisy', async () => {
      api.get.mockResolvedValueOnce({})
      await getSslCertificateApi()
      expect(api.get.mock.calls[0][1].notify).toBe(false)
    })

    it('runs the response through transformSslCertificateResponse', async () => {
      api.get.mockResolvedValueOnce({ certificate: { id: 1 } })
      const result = await getSslCertificateApi()
      expect(result).toHaveProperty('_response', true)
    })
  })

  describe('validateSslCertificateApi', () => {
    it('posts multipart form data to /ssl/certificate/validate', async () => {
      api.post.mockResolvedValueOnce({ valid: true })
      await validateSslCertificateApi({
        importFile: makeFile('star.crt'),
        keyFile: makeFile('star.key'),
        intermediateFiles: [],
        password: '',
      })

      expect(api.post).toHaveBeenCalledWith(
        '/ssl/certificate/validate',
        expect.any(FormData),
        expect.objectContaining({
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      )
    })

    it('sends importFile and keyFile under their own field names', async () => {
      api.post.mockResolvedValueOnce({ valid: true })
      await validateSslCertificateApi({
        importFile: makeFile('star.crt'),
        keyFile: makeFile('star.key'),
        intermediateFiles: [],
        password: '',
      })

      const fd = postedFormData()
      expect(fd.get('importFile').name).toBe('star.crt')
      expect(fd.get('keyFile').name).toBe('star.key')
    })

    it('omits keyFile entirely when none is supplied (the pfx path)', async () => {
      api.post.mockResolvedValueOnce({ valid: true })
      await validateSslCertificateApi({
        importFile: makeFile('bundle.pfx'),
        keyFile: null,
        intermediateFiles: [],
        password: 'secret',
      })

      expect(postedFormData().get('keyFile')).toBeNull()
    })

    it('appends every intermediate file under the same field name', async () => {
      api.post.mockResolvedValueOnce({ valid: true })
      await validateSslCertificateApi({
        importFile: makeFile('star.crt'),
        keyFile: makeFile('star.key'),
        intermediateFiles: [makeFile('inter1.crt'), makeFile('inter2.pem')],
        password: '',
      })

      const names = postedFormData()
        .getAll('intermediateFiles')
        .map((f) => f.name)
      expect(names).toEqual(['inter1.crt', 'inter2.pem'])
    })

    it('tolerates a null intermediateFiles list', async () => {
      api.post.mockResolvedValueOnce({ valid: true })
      await validateSslCertificateApi({
        importFile: makeFile('star.crt'),
        keyFile: makeFile('star.key'),
        intermediateFiles: null,
        password: '',
      })

      expect(postedFormData().getAll('intermediateFiles')).toEqual([])
    })

    it('encrypts the pfx password before sending it', async () => {
      api.post.mockResolvedValueOnce({ valid: true })
      await validateSslCertificateApi({
        importFile: makeFile('bundle.pfx'),
        keyFile: null,
        intermediateFiles: [],
        password: 'hunter2',
      })

      expect(getEncryptedPassword).toHaveBeenCalledWith('hunter2')
      expect(postedFormData().get('password')).toBe('enc_hunter2')
    })

    it('omits the password field entirely when it is blank', async () => {
      api.post.mockResolvedValueOnce({ valid: true })
      await validateSslCertificateApi({
        importFile: makeFile('star.crt'),
        keyFile: makeFile('star.key'),
        intermediateFiles: [],
        password: '',
      })

      expect(getEncryptedPassword).not.toHaveBeenCalled()
      expect(postedFormData().get('password')).toBeNull()
    })

    it('sends applyTo as the service group, not a list of service types', async () => {
      api.post.mockResolvedValueOnce({ valid: true })
      await validateSslCertificateApi({
        importFile: makeFile('star.crt'),
        keyFile: makeFile('star.key'),
        intermediateFiles: [],
        password: '',
      })

      expect(postedFormData().get('applyTo')).toBe('application_service')
    })

    it('passes FormData through untouched via transformRequest', async () => {
      api.post.mockResolvedValueOnce({ valid: true })
      await validateSslCertificateApi({
        importFile: makeFile('star.crt'),
        keyFile: null,
        intermediateFiles: [],
        password: '',
      })

      const [transform] = api.post.mock.calls[0][2].transformRequest
      const payload = { untouched: true }
      expect(transform(payload)).toBe(payload)
    })

    it('does NOT suppress notifications — an invalid cert is a 200, so a reject is a real failure', async () => {
      api.post.mockResolvedValueOnce({ valid: false })
      await validateSslCertificateApi({
        importFile: makeFile('star.crt'),
        keyFile: null,
        intermediateFiles: [],
        password: '',
      })

      expect(api.post.mock.calls[0][2].notify).toBeUndefined()
    })

    it('runs the response through transformValidationResponse', async () => {
      api.post.mockResolvedValueOnce({ valid: true })
      const result = await validateSslCertificateApi({
        importFile: makeFile('star.crt'),
        keyFile: null,
        intermediateFiles: [],
        password: '',
      })
      expect(result).toHaveProperty('_validation', true)
    })
  })

  describe('applySslCertificateApi', () => {
    it('posts the validation token to /ssl/certificate/apply', async () => {
      api.post.mockResolvedValueOnce({ applyUuid: 'u1' })
      await applySslCertificateApi('tok-1')
      expect(api.post).toHaveBeenCalledWith('/ssl/certificate/apply', { validationToken: 'tok-1' })
    })

    it('transforms the returned apply status', async () => {
      api.post.mockResolvedValueOnce({ applyUuid: 'u1' })
      const result = await applySslCertificateApi('tok-1')
      expect(result).toHaveProperty('_applyStatus', true)
    })

    it('propagates rejection so the caller can route back to the upload step', async () => {
      api.post.mockRejectedValueOnce(new Error('token expired'))
      await expect(applySslCertificateApi('spent-token')).rejects.toThrow('token expired')
    })
  })

  describe('getSslCertificateApplyStatusApi', () => {
    it('gets the per-uuid status endpoint with notifications suppressed', async () => {
      api.get.mockResolvedValueOnce({ state: 'applying' })
      await getSslCertificateApplyStatusApi('uuid-9')
      expect(api.get).toHaveBeenCalledWith('/ssl/certificate/apply/uuid-9/status', {
        notify: false,
      })
    })

    it('transforms a live status body', async () => {
      api.get.mockResolvedValueOnce({ state: 'applying' })
      const result = await getSslCertificateApplyStatusApi('uuid-9')
      expect(result).toHaveProperty('_applyStatus', true)
    })

    it('passes an evicted (null) body straight through so pollers can detect expiry', async () => {
      api.get.mockResolvedValueOnce(null)
      const result = await getSslCertificateApplyStatusApi('uuid-old')
      expect(result).toBeNull()
      expect(transformApplyStatusResponse).not.toHaveBeenCalled()
    })
  })

  describe('retrySslCertificateApi', () => {
    it('posts to /ssl/certificate/retry with serviceType as a query param', async () => {
      api.post.mockResolvedValueOnce({ applyUuid: 'u2' })
      await retrySslCertificateApi('rdp')
      expect(api.post).toHaveBeenCalledWith(
        '/ssl/certificate/retry',
        {},
        { params: { serviceType: 'rdp' } }
      )
    })

    it('transforms the returned apply status', async () => {
      api.post.mockResolvedValueOnce({ applyUuid: 'u2' })
      const result = await retrySslCertificateApi('web_server')
      expect(result).toHaveProperty('_applyStatus', true)
    })
  })

  describe('updateSslCertificateAlertsApi', () => {
    it('patches /ssl/certificate/{id} with the server-shaped payload', async () => {
      api.patch.mockResolvedValueOnce({ id: 4 })
      await updateSslCertificateAlertsApi(4, {
        alertEmails: ['a@example.com'],
        enabledThresholdDays: [30],
      })

      expect(api.patch).toHaveBeenCalledWith(
        '/ssl/certificate/4',
        expect.objectContaining({ _forServer: true }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the updated certificate back into UI shape', async () => {
      api.patch.mockResolvedValueOnce({ id: 4 })
      const result = await updateSslCertificateAlertsApi(4, { enabledThresholdDays: [] })
      expect(result).toHaveProperty('_certificate', true)
    })
  })

  describe('getSslAuditApi', () => {
    const NOW = new Date('2026-03-01T00:00:00Z').getTime()

    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(NOW)
    })
    afterEach(() => vi.useRealTimers())

    it('queries the generic configurationactivity endpoint filtered to ssl_certificate', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSslAuditApi(20, 0)

      expect(api.post).toHaveBeenCalledWith(
        '/configurationactivity',
        { refModel: ['ssl_certificate'], startDate: 0, endDate: NOW },
        expect.objectContaining({ params: { size: 20, offset: 0 }, notify: false })
      )
    })

    it('defaults to size 20 offset 0 when the list passes nothing', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSslAuditApi()
      expect(api.post.mock.calls[0][2].params).toEqual({ size: 20, offset: 0 })
    })

    it('honours the paginated list limit and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSslAuditApi(50, 100)
      expect(api.post.mock.calls[0][2].params).toEqual({ size: 50, offset: 100 })
    })

    it('returns {items,total} shaped for FlotoCrudContainer, transforming each row', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 7,
      })

      const result = await getSslAuditApi(20, 0)
      expect(result.total).toBe(7)
      expect(result.items).toEqual([
        { id: 1, _audit: true },
        { id: 2, _audit: true },
      ])
    })

    it('tolerates a missing objectList', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getSslAuditApi(20, 0)
      expect(result.items).toEqual([])
    })
  })
})
