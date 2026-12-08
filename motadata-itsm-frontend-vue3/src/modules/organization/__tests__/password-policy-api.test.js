import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))
vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key, opts) => key),
}))
vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

import api from '@api'
import {
  passwordPolicyInputAttrs,
  transformPasswordPolicyForServer,
  getPasswordPolicyApi,
  upadatePasswordPolicyApi,
  passwordPolicySearchByQualApi,
} from '@/modules/organization/password-policy-api'

describe('password-policy-api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('passwordPolicyInputAttrs', () => {
    it('returns attrs for all policy levels', () => {
      const attrs = passwordPolicyInputAttrs()
      expect(attrs).toHaveProperty('Low')
      expect(attrs).toHaveProperty('Medium')
      expect(attrs).toHaveProperty('High')
      expect(attrs).toHaveProperty('Custom')
    })

    it('Low has minLength with min 8', () => {
      const attrs = passwordPolicyInputAttrs()
      expect(attrs.Low.minLength.min).toBe(8)
      expect(attrs.Low.minLength.rules.min_value).toBe(8)
    })

    it('High has minLowerCaseLength min 2', () => {
      const attrs = passwordPolicyInputAttrs()
      expect(attrs.High.minLowerCaseLength.min).toBe(2)
    })

    it('Custom has minLength min 1', () => {
      const attrs = passwordPolicyInputAttrs()
      expect(attrs.Custom.minLength.min).toBe(1)
      expect(attrs.Custom.minLength.rules.min_value).toBe(1)
    })

    it('Medium has minSpecialCharacterLength min 1', () => {
      const attrs = passwordPolicyInputAttrs()
      expect(attrs.Medium.minSpecialCharacterLength.min).toBe(1)
    })

    it('High has minSpecialCharacterLength min 2', () => {
      const attrs = passwordPolicyInputAttrs()
      expect(attrs.High.minSpecialCharacterLength.min).toBe(2)
    })

    it('Custom fields are not disabled', () => {
      const attrs = passwordPolicyInputAttrs()
      expect(attrs.Custom.minUpperCaseLength.disabled).toBe(false)
      expect(attrs.Custom.minLowerCaseLength.disabled).toBe(false)
      expect(attrs.Custom.minNumericCharacterLength.disabled).toBe(false)
      expect(attrs.Custom.minSpecialCharacterLength.disabled).toBe(false)
    })
  })

  describe('transformPasswordPolicyForServer', () => {
    it('transforms policy for server', () => {
      const result = transformPasswordPolicyForServer({
        id: 1,
        name: 'Policy',
        minLength: 8,
        minUpperCaseLength: 1,
        minLowerCaseLength: 1,
        minSpecialCharacterLength: 1,
        minNumericCharacterLength: 1,
        expiryDays: 90,
        previousPassword: 3,
        doNotallowUserToUsePreviousPassword: true,
        restrictSameASUsername: true,
        enabled: true,
      })
      expect(result.id).toBe(1)
      expect(result.passwordMinLength).toBe(8)
      expect(result.minimumUpperCaseCharacters).toBe(1)
      expect(result.minimumSpecialCharacters).toBe(1)
      expect(result.passwordExpiry).toBe(90)
      expect(result.restrictSameASUsername).toBe(true)
    })
  })

  describe('getPasswordPolicyApi', () => {
    it('calls get and transforms', async () => {
      api.get.mockResolvedValue({
        id: 1,
        name: 'Default',
        passwordMinLength: 8,
        minimumUpperCaseCharacters: 1,
        minimumLowerCaseCharacters: 1,
        minimumSpecialCharacters: 1,
        minimumNumericCharacters: 1,
        passwordExpiry: 90,
        previousPassword: 3,
        doNotallowUserToUsePreviousPassword: true,
        restrictSameASUsername: false,
        enabled: true,
        updatebleOob: true,
        deleteableOob: false,
      })
      const result = await getPasswordPolicyApi()
      expect(result.id).toBe(1)
      expect(result.name).toBe('Default')
      expect(result.minLength).toBe(8)
      expect(result.canEdit).toBe(true)
      expect(result.canDelete).toBe(false)
    })
  })

  describe('upadatePasswordPolicyApi', () => {
    it('calls patch with transformed data', async () => {
      api.patch.mockResolvedValue({})
      await upadatePasswordPolicyApi({
        id: 1,
        name: 'Updated',
        minLength: 10,
        minUpperCaseLength: 2,
        minLowerCaseLength: 2,
        minSpecialCharacterLength: 2,
        minNumericCharacterLength: 2,
        expiryDays: 60,
      })
      expect(api.patch).toHaveBeenCalledWith(
        'passwordPolicy/1',
        expect.objectContaining({ passwordMinLength: 10 }),
        expect.any(Object)
      )
    })
  })

  describe('passwordPolicySearchByQualApi', () => {
    it('returns items and total', async () => {
      api.post.mockResolvedValue({
        objectList: [
          {
            id: 1,
            name: 'Policy 1',
            passwordMinLength: 8,
            minimumUpperCaseCharacters: 1,
            minimumLowerCaseCharacters: 1,
            minimumSpecialCharacters: 1,
            minimumNumericCharacters: 1,
            passwordExpiry: 90,
            enabled: true,
            updatebleOob: true,
            deleteableOob: false,
          },
        ],
        totalCount: 1,
      })
      const result = await passwordPolicySearchByQualApi(10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].id).toBe(1)
      expect(result.total).toBe(1)
    })
  })
})
