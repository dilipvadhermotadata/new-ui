import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

import {
  SSL_ERROR_FIELD_TO_UI_FIELD,
  transformSslCertificate,
  transformAppliedToItem,
  transformSslCertificateResponse,
  transformValidationResponse,
  transformApplyStatusResponse,
  transformExpiryAlertsForServer,
} from '@data/ssl-certificate'

const DAY_MS = 24 * 60 * 60 * 1000
const NOW = new Date('2026-01-01T00:00:00Z').getTime()
const inDays = (n) => NOW + n * DAY_MS

describe('ssl-certificate transforms', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('SSL_ERROR_FIELD_TO_UI_FIELD', () => {
    it('maps backend error fields to the multipart form field names', () => {
      expect(SSL_ERROR_FIELD_TO_UI_FIELD).toEqual({
        certificate: 'importFile',
        pfx: 'importFile',
        key: 'keyFile',
        chain: 'intermediateFiles',
        password: 'password',
      })
    })

    it('has no mapping for applyTo, so its errors fall through to generalErrors', () => {
      expect(SSL_ERROR_FIELD_TO_UI_FIELD.applyTo).toBeUndefined()
    })
  })

  describe('transformSslCertificate', () => {
    it('returns null for a missing certificate', () => {
      expect(transformSslCertificate(null)).toBeNull()
      expect(transformSslCertificate(undefined)).toBeNull()
    })

    it('maps every field through', () => {
      const result = transformSslCertificate({
        id: 7,
        serviceGroup: 'application_service',
        fileName: 'star.crt',
        format: 'CRT',
        subjectCommonName: '*.example.com',
        subjectAlternativeNames: ['a.example.com'],
        validFrom: 111,
        validUntil: inDays(100),
        issuerName: 'Some CA',
        issuerOrganization: 'Some Org',
        intermediateCa: 'Inter CA',
        rootCa: 'Root CA',
        fullChainProvided: true,
        alertEmails: ['ops@example.com'],
        enabledThresholds: [{ value: 30, unit: 'days' }],
      })

      expect(result).toMatchObject({
        id: 7,
        serviceGroup: 'application_service',
        fileName: 'star.crt',
        format: 'CRT',
        subjectCommonName: '*.example.com',
        subjectAlternativeNames: ['a.example.com'],
        validFrom: 111,
        issuerName: 'Some CA',
        issuerOrganization: 'Some Org',
        intermediateCa: 'Inter CA',
        rootCa: 'Root CA',
        fullChainProvided: true,
        alertEmails: ['ops@example.com'],
        enabledThresholdDays: [30],
      })
    })

    it('defaults optional string and array fields to empty rather than undefined', () => {
      const result = transformSslCertificate({ id: 1, validUntil: inDays(10) })

      expect(result.subjectAlternativeNames).toEqual([])
      expect(result.issuerOrganization).toBe('')
      expect(result.intermediateCa).toBe('')
      expect(result.rootCa).toBe('')
      expect(result.alertEmails).toEqual([])
      expect(result.enabledThresholdDays).toEqual([])
      expect(result.validFrom).toBe(0)
    })

    it('coerces fullChainProvided to a real boolean', () => {
      expect(transformSslCertificate({ validUntil: inDays(1) }).fullChainProvided).toBe(false)
      expect(
        transformSslCertificate({ validUntil: inDays(1), fullChainProvided: 1 }).fullChainProvided
      ).toBe(true)
    })

    it('flattens enabledThresholds {value,unit} pairs to plain day counts', () => {
      const result = transformSslCertificate({
        validUntil: inDays(10),
        enabledThresholds: [
          { value: 90, unit: 'days' },
          { value: 7, unit: 'days' },
          { value: 0, unit: 'days' },
        ],
      })

      expect(result.enabledThresholdDays).toEqual([90, 7, 0])
    })

    describe('daysRemaining / daysBand derivation', () => {
      it('derives daysRemaining from validUntil relative to now', () => {
        expect(transformSslCertificate({ validUntil: inDays(45) }).daysRemaining).toBe(45)
      })

      it('is null when validUntil is absent, so no expiry pill renders', () => {
        expect(transformSslCertificate({ id: 1 }).daysRemaining).toBeNull()
        expect(transformSslCertificate({ id: 1 }).daysBand).toBeNull()
      })

      it('treats validUntil 0 as absent', () => {
        expect(transformSslCertificate({ validUntil: 0 }).daysRemaining).toBeNull()
      })

      it('bands > 90 days as green', () => {
        expect(transformSslCertificate({ validUntil: inDays(91) }).daysBand).toBe('green')
      })

      it('bands exactly 90 days as amber (green is strictly greater than 90)', () => {
        const result = transformSslCertificate({ validUntil: inDays(90) })
        expect(result.daysRemaining).toBe(90)
        expect(result.daysBand).toBe('amber')
      })

      it('bands exactly 30 days as amber (inclusive lower bound)', () => {
        const result = transformSslCertificate({ validUntil: inDays(30) })
        expect(result.daysRemaining).toBe(30)
        expect(result.daysBand).toBe('amber')
      })

      it('bands 29 days as red', () => {
        expect(transformSslCertificate({ validUntil: inDays(29) }).daysBand).toBe('red')
      })

      it('bands an already-expired certificate as red with a negative count', () => {
        const result = transformSslCertificate({ validUntil: inDays(-5) })
        expect(result.daysRemaining).toBe(-5)
        expect(result.daysBand).toBe('red')
      })

      it('floors a partial day, so under 24h left reads as 0 days and red', () => {
        const result = transformSslCertificate({ validUntil: NOW + DAY_MS / 2 })
        expect(result.daysRemaining).toBe(0)
        expect(result.daysBand).toBe('red')
      })
    })
  })

  describe('transformAppliedToItem', () => {
    it('maps serviceType, status and appliedAt', () => {
      expect(
        transformAppliedToItem({ serviceType: 'web_server', status: 'active', appliedAt: 99 })
      ).toEqual({ serviceType: 'web_server', status: 'active', appliedAt: 99 })
    })

    it('defaults a missing appliedAt to 0 so the table renders a dash', () => {
      expect(transformAppliedToItem({ serviceType: 'rdp', status: null }).appliedAt).toBe(0)
    })
  })

  describe('transformSslCertificateResponse', () => {
    it('transforms both the certificate and the appliedTo list', () => {
      const result = transformSslCertificateResponse({
        certificate: { id: 3, validUntil: inDays(100) },
        appliedTo: [{ serviceType: 'web_server', status: 'active', appliedAt: 5 }],
      })

      expect(result.certificate.id).toBe(3)
      expect(result.certificate.daysBand).toBe('green')
      expect(result.appliedTo).toEqual([
        { serviceType: 'web_server', status: 'active', appliedAt: 5 },
      ])
    })

    it('returns a null certificate and empty list when nothing is configured', () => {
      const result = transformSslCertificateResponse({})
      expect(result.certificate).toBeNull()
      expect(result.appliedTo).toEqual([])
    })
  })

  describe('transformValidationResponse', () => {
    it('routes mapped field errors to fieldErrors keyed by UI field', () => {
      const result = transformValidationResponse({
        valid: false,
        errors: [
          { field: 'certificate', userMessage: 'bad cert' },
          { field: 'key', userMessage: 'bad key' },
          { field: 'chain', userMessage: 'bad chain' },
          { field: 'password', userMessage: 'bad password' },
        ],
      })

      expect(result.fieldErrors).toEqual({
        importFile: 'bad cert',
        keyFile: 'bad key',
        intermediateFiles: 'bad chain',
        password: 'bad password',
      })
      expect(result.generalErrors).toEqual([])
    })

    it('routes unmapped and field-less errors to generalErrors', () => {
      const result = transformValidationResponse({
        valid: false,
        errors: [
          { field: 'applyTo', userMessage: 'no reachable service' },
          { userMessage: 'something else broke' },
        ],
      })

      expect(result.fieldErrors).toEqual({})
      expect(result.generalErrors).toEqual(['no reachable service', 'something else broke'])
    })

    it('maps pfx errors onto the same importFile input as certificate errors', () => {
      const result = transformValidationResponse({
        valid: false,
        errors: [{ field: 'pfx', userMessage: 'bad pfx' }],
      })
      expect(result.fieldErrors.importFile).toBe('bad pfx')
    })

    it('separates the hostname mismatch warning from the other warnings', () => {
      const result = transformValidationResponse({
        valid: true,
        preview: { validUntil: inDays(100) },
        warnings: [
          { code: 'HOSTNAME_MISMATCH', userMessage: 'name does not match' },
          { code: 'WEAK_SIGNATURE', userMessage: 'sha1' },
          { code: 'SELF_SIGNED', userMessage: 'self signed' },
        ],
      })

      expect(result.hostnameMismatchWarning).toEqual({
        code: 'HOSTNAME_MISMATCH',
        userMessage: 'name does not match',
      })
      expect(result.otherWarnings.map((w) => w.code)).toEqual(['WEAK_SIGNATURE', 'SELF_SIGNED'])
    })

    it('leaves hostnameMismatchWarning null when the server sends no warnings', () => {
      const result = transformValidationResponse({ valid: true, preview: {} })
      expect(result.hostnameMismatchWarning).toBeNull()
      expect(result.otherWarnings).toEqual([])
    })

    it('builds the preview only when the response is valid', () => {
      const valid = transformValidationResponse({
        valid: true,
        preview: { subjectCommonName: 'x.example.com', validUntil: inDays(100) },
      })
      expect(valid.preview.subjectCommonName).toBe('x.example.com')
      expect(valid.preview.daysBand).toBe('green')

      const invalid = transformValidationResponse({
        valid: false,
        preview: { subjectCommonName: 'x.example.com' },
      })
      expect(invalid.preview).toBeNull()
    })

    it('coerces valid to a boolean and defaults validationToken to null', () => {
      const result = transformValidationResponse({})
      expect(result.valid).toBe(false)
      expect(result.validationToken).toBeNull()
      expect(result.targets).toEqual([])
    })

    it('passes through the validation token and target list', () => {
      const result = transformValidationResponse({
        valid: true,
        validationToken: 'tok-1',
        preview: {},
        targets: ['web_server', 'rdp'],
      })
      expect(result.validationToken).toBe('tok-1')
      expect(result.targets).toEqual(['web_server', 'rdp'])
    })
  })

  describe('transformApplyStatusResponse', () => {
    it('returns null for an evicted/expired apply status', () => {
      expect(transformApplyStatusResponse(null)).toBeNull()
      expect(transformApplyStatusResponse(undefined)).toBeNull()
    })

    it('maps applyUuid, state and the per-service list', () => {
      const result = transformApplyStatusResponse({
        applyUuid: 'uuid-1',
        state: 'partial',
        services: [
          { serviceType: 'web_server', status: 'active', appliedAt: 10 },
          { serviceType: 'rdp', status: 'failed' },
        ],
      })

      expect(result.applyUuid).toBe('uuid-1')
      expect(result.state).toBe('partial')
      expect(result.services).toEqual([
        { serviceType: 'web_server', status: 'active', appliedAt: 10 },
        { serviceType: 'rdp', status: 'failed', appliedAt: 0 },
      ])
    })

    it('defaults a missing services list to empty', () => {
      expect(transformApplyStatusResponse({ applyUuid: 'u', state: 'applying' }).services).toEqual(
        []
      )
    })
  })

  describe('transformExpiryAlertsForServer', () => {
    it('expands day counts back into {value,unit} pairs', () => {
      expect(
        transformExpiryAlertsForServer({
          alertEmails: ['a@example.com'],
          enabledThresholdDays: [90, 30, 0],
        })
      ).toEqual({
        alertEmails: ['a@example.com'],
        enabledThresholds: [
          { value: 90, unit: 'days' },
          { value: 30, unit: 'days' },
          { value: 0, unit: 'days' },
        ],
      })
    })

    it('defaults both fields to empty when absent', () => {
      expect(transformExpiryAlertsForServer({})).toEqual({
        alertEmails: [],
        enabledThresholds: [],
      })
    })

    it('round-trips with transformSslCertificate', () => {
      const days = [90, 7]
      const serverShape = transformExpiryAlertsForServer({ enabledThresholdDays: days })
      const backToUi = transformSslCertificate({
        validUntil: inDays(10),
        enabledThresholds: serverShape.enabledThresholds,
      })
      expect(backToUi.enabledThresholdDays).toEqual(days)
    })
  })
})
