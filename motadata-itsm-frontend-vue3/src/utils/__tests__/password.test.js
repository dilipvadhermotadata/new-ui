import { describe, it, expect } from 'vitest'
import {
  getEncryptedPassword,
  getDecryptedPassword,
  encryptLoginPassword,
  decryptResponse,
} from '@utils/password'

describe('password utility', () => {
  describe('getEncryptedPassword', () => {
    it('encrypts a plain text string', () => {
      const encrypted = getEncryptedPassword('hello')
      expect(encrypted).toBeDefined()
      expect(encrypted).not.toBe('hello')
      expect(typeof encrypted).toBe('string')
    })

    // Pins the wire format. A crypto-js upgrade that prefixes a salt/IV would still
    // round-trip in JS but break the backend's Base64 + AES decrypt — this catches it.
    it('emits bare base64 ciphertext with no salt/IV prefix', () => {
      expect(getEncryptedPassword('1234')).toBe('0r0jcx7wXpH6rXDURDCBdA==')
    })

    it('returns different ciphertext for different inputs', () => {
      const enc1 = getEncryptedPassword('password1')
      const enc2 = getEncryptedPassword('password2')
      expect(enc1).not.toBe(enc2)
    })

    it('returns consistent ciphertext for same input (ECB mode)', () => {
      const enc1 = getEncryptedPassword('same-value')
      const enc2 = getEncryptedPassword('same-value')
      expect(enc1).toBe(enc2)
    })

    it('handles empty string', () => {
      const encrypted = getEncryptedPassword('')
      expect(encrypted).toBeDefined()
      expect(typeof encrypted).toBe('string')
    })

    it('handles special characters', () => {
      const encrypted = getEncryptedPassword('p@$$w0rd!#%&')
      expect(encrypted).toBeDefined()
      expect(typeof encrypted).toBe('string')
    })

    it('handles unicode characters', () => {
      const encrypted = getEncryptedPassword('пароль密码')
      expect(encrypted).toBeDefined()
    })

    it('handles JSON strings (used for auth blob)', () => {
      const json = JSON.stringify({ user: { id: 1 }, token: 'abc' })
      const encrypted = getEncryptedPassword(json)
      expect(encrypted).toBeDefined()
      expect(encrypted).not.toContain('user')
    })
  })

  describe('getDecryptedPassword', () => {
    it('decrypts back to original plain text', () => {
      const original = 'my-secret-password'
      const encrypted = getEncryptedPassword(original)
      const decrypted = getDecryptedPassword(encrypted)
      expect(decrypted).toBe(original)
    })

    it('round-trips JSON data correctly', () => {
      const data = { access_token: 'token123', expires_at: 1234567890 }
      const json = JSON.stringify(data)
      const encrypted = getEncryptedPassword(json)
      const decrypted = getDecryptedPassword(encrypted)
      expect(JSON.parse(decrypted)).toEqual(data)
    })

    it('returns null/empty for null input', () => {
      const result = getDecryptedPassword(null)
      expect(result).toBeNull()
    })

    it('returns undefined for undefined input', () => {
      const result = getDecryptedPassword(undefined)
      expect(result).toBeUndefined()
    })

    it('handles empty string', () => {
      const result = getDecryptedPassword('')
      expect(result).toBe('')
    })

    it('round-trips special characters', () => {
      const original = 'user@domain.com:P@$$w0rd!'
      const encrypted = getEncryptedPassword(original)
      expect(getDecryptedPassword(encrypted)).toBe(original)
    })

    it('round-trips auth blob key pattern', () => {
      const original = 'auth.blob'
      const encrypted = getEncryptedPassword(original)
      expect(getDecryptedPassword(encrypted)).toBe(original)
    })

    it('round-trips long password', () => {
      const original = 'a'.repeat(500)
      const encrypted = getEncryptedPassword(original)
      expect(getDecryptedPassword(encrypted)).toBe(original)
    })

    it('round-trips password with newlines', () => {
      const original = 'line1\nline2\nline3'
      const encrypted = getEncryptedPassword(original)
      expect(getDecryptedPassword(encrypted)).toBe(original)
    })

    it('round-trips password with tabs', () => {
      const original = 'col1\tcol2\tcol3'
      const encrypted = getEncryptedPassword(original)
      expect(getDecryptedPassword(encrypted)).toBe(original)
    })
  })

  describe('encryptLoginPassword', () => {
    const challengeToken = 'test-challenge-token1' // must be valid AES key length (16/24/32 bytes or padded)

    it('encrypts password with challenge token and returns base64 string', () => {
      const result = encryptLoginPassword('myPassword', challengeToken)
      expect(result).toBeDefined()
      expect(typeof result).toBe('string')
      // Result is base64 encoded
      expect(result).toMatch(/^[A-Za-z0-9+/=]+$/)
    })

    it('output contains the challenge token when decoded', () => {
      const result = encryptLoginPassword('myPassword', challengeToken)
      const decoded = atob(result)
      expect(decoded.startsWith(challengeToken)).toBe(true)
    })

    it('produces different output for different passwords', () => {
      const enc1 = encryptLoginPassword('password1', challengeToken)
      const enc2 = encryptLoginPassword('password2', challengeToken)
      expect(enc1).not.toBe(enc2)
    })

    it('produces different output for different challenge tokens', () => {
      const enc1 = encryptLoginPassword('same', 'challenge-token-1111')
      const enc2 = encryptLoginPassword('same', 'challenge-token-2222')
      expect(enc1).not.toBe(enc2)
    })

    it('handles special characters in password', () => {
      const result = encryptLoginPassword('p@$$w0rd!#%&', challengeToken)
      expect(result).toBeDefined()
      expect(typeof result).toBe('string')
    })

    it('handles empty password', () => {
      const result = encryptLoginPassword('', challengeToken)
      expect(result).toBeDefined()
      expect(typeof result).toBe('string')
    })
  })

  describe('decryptResponse (EncryptedRest unwrapping)', () => {
    const encryptedRest = (obj) => ({ data: getEncryptedPassword(JSON.stringify(obj)) })

    it('unwraps an EncryptedRest payload into the original object', () => {
      const rest = { allowSelfRegistration: true, domainNames: ['a.com'], closedGraceTime: 3 }
      expect(decryptResponse(encryptedRest(rest))).toEqual(rest)
    })

    it('decrypts a real backend supportPortalConfig payload', () => {
      const rest = {
        id: 1,
        removed: false,
        allowGuestToReportRequest: true,
        allowRequesterToAccessKB: true,
        requestAccessScopes: ['my_requests'],
        name: 'Default Support Portal Config',
      }
      const decrypted = decryptResponse(encryptedRest(rest))
      expect(decrypted.requestAccessScopes).toEqual(['my_requests'])
      expect(decrypted.allowGuestToReportRequest).toBe(true)
    })

    it('preserves falsy and null values through the round-trip', () => {
      const rest = { allowSelfRegistration: false, closedGraceTime: 0, selfRegistrationType: null }
      expect(decryptResponse(encryptedRest(rest))).toEqual(rest)
    })

    it('unwraps an encrypted array payload', () => {
      expect(decryptResponse(encryptedRest([{ id: 1 }, { id: 2 }]))).toEqual([{ id: 1 }, { id: 2 }])
    })

    it('passes a plain (unencrypted) payload through by identity', () => {
      const plain = { allowSelfRegistration: false }
      expect(decryptResponse(plain)).toBe(plain)
    })

    it('passes through a payload whose data is not a string', () => {
      const nested = { data: { id: 1 } }
      expect(decryptResponse(nested)).toBe(nested)
    })

    it('passes through null and undefined', () => {
      expect(decryptResponse(null)).toBeNull()
      expect(decryptResponse(undefined)).toBeUndefined()
    })

    it('throws on ciphertext encrypted with a different key', () => {
      // Guards the silent-empty-string failure mode of getDecryptedPassword on key mismatch
      expect(() => decryptResponse({ data: 'not-valid-ciphertext' })).toThrow()
    })
  })

  describe('encrypt-decrypt symmetry', () => {
    it('encrypted output is a base64 string', () => {
      const encrypted = getEncryptedPassword('test')
      // Base64 characters only
      expect(encrypted).toMatch(/^[A-Za-z0-9+/=]+$/)
    })

    it('different inputs produce different outputs', () => {
      const results = new Set(['a', 'b', 'c', 'abc', 'xyz'].map(getEncryptedPassword))
      expect(results.size).toBe(5)
    })
  })
})
