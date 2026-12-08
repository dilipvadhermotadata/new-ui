import { describe, it, expect, vi } from 'vitest'

vi.mock('../attachment', () => ({
  transformAttachment: vi.fn((a) => ({ ...a, transformed: true })),
}))

import {
  transformUserConsent,
  transformUserConsentForServer,
} from '../privacy-setting'

describe('privacy-setting', () => {
  describe('transformUserConsent', () => {
    it('transforms consent with valid attachment', () => {
      const input = {
        id: 1,
        enabled: true,
        enforceConsentOnUpdate: true,
        consentType: 'url',
        consentURL: 'https://example.com/consent',
        consentAttachment: { refFileName: 'policy.pdf', id: 10 },
        consentPolicyLastUpdatedOn: '2025-01-01',
        deleteableOob: true,
        updatebleOob: false,
      }
      const result = transformUserConsent(input)
      expect(result).toEqual({
        id: 1,
        enabled: true,
        enforceConsentOnUpdate: true,
        consentType: 'url',
        consentURL: 'https://example.com/consent',
        consentAttachment: [{ refFileName: 'policy.pdf', id: 10, transformed: true }],
        consentPolicyLastUpdatedOn: '2025-01-01',
        canDelete: true,
        canEdit: false,
      })
    })

    it('sets consentAttachment to undefined when empty object', () => {
      const input = {
        consentAttachment: {},
        deleteableOob: false,
        updatebleOob: false,
      }
      const result = transformUserConsent(input)
      expect(result.consentAttachment).toBeUndefined()
    })

    it('sets consentAttachment to undefined when no refFileName', () => {
      const input = {
        consentAttachment: { id: 10 },
        deleteableOob: false,
        updatebleOob: false,
      }
      const result = transformUserConsent(input)
      expect(result.consentAttachment).toBeUndefined()
    })
  })

  describe('transformUserConsentForServer', () => {
    it('returns full object when enabled', () => {
      const input = {
        id: 1,
        enabled: true,
        enforceConsentOnUpdate: true,
        consentType: 'url',
        consentURL: 'https://example.com/consent',
        consentAttachment: [{ refFileName: 'policy.pdf' }],
      }
      const result = transformUserConsentForServer(input)
      expect(result).toEqual({
        id: 1,
        enabled: true,
        enforceConsentOnUpdate: true,
        consentType: 'url',
        consentURL: 'https://example.com/consent',
        consentAttachment: { refFileName: 'policy.pdf' },
      })
    })

    it('returns only id and enabled when disabled', () => {
      const input = {
        id: 2,
        enabled: false,
        enforceConsentOnUpdate: true,
        consentType: 'url',
      }
      const result = transformUserConsentForServer(input)
      expect(result).toEqual({
        id: 2,
        enabled: false,
      })
    })

    it('handles undefined consentAttachment when enabled', () => {
      const input = {
        id: 1,
        enabled: true,
        consentAttachment: undefined,
      }
      const result = transformUserConsentForServer(input)
      expect(result.consentAttachment).toBeUndefined()
    })

    it('extracts first attachment from array when enabled', () => {
      const input = {
        id: 1,
        enabled: true,
        consentAttachment: [{ id: 5 }, { id: 6 }],
      }
      const result = transformUserConsentForServer(input)
      expect(result.consentAttachment).toEqual({ id: 5 })
    })
  })
})
