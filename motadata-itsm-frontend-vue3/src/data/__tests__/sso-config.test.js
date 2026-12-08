import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

vi.mock('@data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn((ref) => `https://cdn.example.com/${ref}`),
}))

import {
  transformSsoConfig,
  transformSsoConfigForServer,
  transformVuexSsoConfig,
} from '../sso-config'

describe('sso-config', () => {
  describe('transformSsoConfig', () => {
    it('transforms all fields with ssoIcon', () => {
      const input = {
        id: 1,
        name: 'SAML SSO',
        ssoEnabled: true,
        ssoProvider: 'saml',
        loginButtonText: 'Login with SSO',
        enforceSsoLoginOnly: true,
        autoCreateUser: true,
        ssoApplicationScope: 'only_technicians',
        excludedUsers: [1, 2],
        idpEntityId: 'idp-entity',
        idpLoginUrl: 'https://idp.example.com/login',
        idpLogoutUrl: 'https://idp.example.com/logout',
        idpFingerprint: 'abc123',
        spEntityId: 'sp-entity',
        spAssertionUrl: 'https://sp.example.com/sso',
        spSingleLogoutUrl: 'https://sp.example.com/logout',
        attachments: [],
        spPublicKeyFiles: [],
        spPrivateKeyFiles: [],
        deleteableOob: true,
        updatebleOob: false,
        userInputRequired: false,
        mspPortal: false,
        removed: false,
        attributes: [{ field: 'email', mapping: 'mail' }],
        ssoIcon: { refFileName: 'icon.png' },
      }
      const result = transformSsoConfig(input)
      expect(result.id).toBe(1)
      expect(result.canDelete).toBe(true)
      expect(result.isMspPortal).toBe(false)
      expect(result.archived).toBe(false)
      expect(result.attributes[0].guid).toBe('gen-id')
      expect(result.ssoIcon).toEqual([{ refFileName: 'icon.png' }])
      expect(result.ssoIconUrl).toBe('https://cdn.example.com/icon.png')
      expect(result.ssoApplicationScope).toBe('only_technicians')
      expect(result.excludedUsers).toEqual([1, 2])
      expect(result).not.toHaveProperty('excludedTechnincians')
    })

    it('omits ssoIcon when no refFileName', () => {
      const input = {
        ssoIcon: {},
        attributes: [],
        deleteableOob: false,
        updatebleOob: false,
      }
      const result = transformSsoConfig(input)
      expect(result).not.toHaveProperty('ssoIcon')
      expect(result).not.toHaveProperty('ssoIconUrl')
    })
  })

  describe('transformSsoConfigForServer', () => {
    it('transforms for server', () => {
      const input = {
        name: 'SAML SSO',
        ssoEnabled: true,
        ssoProvider: 'saml',
        loginButtonText: 'Login',
        autoCreateUser: true,
        idpEntityId: 'idp',
        idpLoginUrl: 'url',
        idpLogoutUrl: 'url',
        idpFingerprint: 'fp',
        spEntityId: 'sp',
        spAssertionUrl: 'url',
        spSingleLogoutUrl: 'url',
        attachments: [],
        spPublicKeyFiles: [],
        spPrivateKeyFiles: [],
        attributes: [],
        ssoIcon: [{ refFileName: 'icon.png' }],
      }
      const result = transformSsoConfigForServer(input)
      expect(result.ssoIcon).toEqual({ refFileName: 'icon.png' })
    })

    it('sets ssoProvider to null when falsy', () => {
      const input = { ssoProvider: '' }
      const result = transformSsoConfigForServer(input)
      expect(result.ssoProvider).toBeNull()
    })

    it('defaults ssoIcon to empty object when no array', () => {
      const input = { ssoIcon: undefined }
      const result = transformSsoConfigForServer(input)
      expect(result.ssoIcon).toEqual({})
    })
  })

  describe('transformVuexSsoConfig', () => {
    it('transforms global SSO config with nested configs', () => {
      const input = {
        ssoEnabled: true,
        ssoProvider: 'saml',
        enforceSSOEnabled: true,
        ssoApplicationScope: 'only_requesters',
        excludeTechnicianConfigured: true,
        ssoConfigs: [
          {
            id: 1,
            name: 'Config 1',
            ssoIcon: null,
            attributes: [],
            deleteableOob: false,
            updatebleOob: false,
          },
        ],
      }
      const result = transformVuexSsoConfig(input)
      expect(result.ssoEnabled).toBe(true)
      expect(result.enforceSsoLoginOnly).toBe(true)
      expect(result.ssoApplicationScope).toBe('only_requesters')
      expect(result.excludeTechnicianEnabled).toBe(true)
      expect(result.ssoConfigs).toHaveLength(1)
      expect(result.ssoConfigs[0].id).toBe(1)
    })

    it('defaults ssoApplicationScope to all_users when the payload omits it', () => {
      const result = transformVuexSsoConfig({ ssoEnabled: true, enforceSSOEnabled: true })
      expect(result.ssoApplicationScope).toBe('all_users')
    })

    it('maps excludeTechnicianConfigured false to excludeTechnicianEnabled false', () => {
      const result = transformVuexSsoConfig({ excludeTechnicianConfigured: false })
      expect(result.excludeTechnicianEnabled).toBe(false)
    })

    it('defaults excludeTechnicianEnabled to false when the payload omits it', () => {
      const result = transformVuexSsoConfig({ ssoEnabled: true })
      expect(result.excludeTechnicianEnabled).toBe(false)
    })

    it('defaults ssoConfigs to empty mapped array', () => {
      const input = { ssoConfigs: [] }
      const result = transformVuexSsoConfig(input)
      expect(result.ssoConfigs).toEqual([])
    })

    it('handles missing ssoConfigs with empty array fallback', () => {
      const input = {}
      const result = transformVuexSsoConfig(input)
      expect(result.ssoConfigs).toEqual([])
    })
  })

  describe('transformSsoConfig - edge cases', () => {
    it('omits ssoIcon when ssoIcon is null', () => {
      const result = transformSsoConfig({ ssoIcon: null, attributes: [] })
      expect(result).not.toHaveProperty('ssoIcon')
      expect(result).not.toHaveProperty('ssoIconUrl')
    })

    it('handles empty attributes array', () => {
      const result = transformSsoConfig({ attributes: [] })
      expect(result.attributes).toEqual([])
    })

    it('handles missing attributes with empty array fallback', () => {
      const result = transformSsoConfig({})
      expect(result.attributes).toEqual([])
    })

    it('maps all boolean flags', () => {
      const result = transformSsoConfig({
        removed: true,
        mspPortal: true,
        userInputRequired: true,
        enforceSsoLoginOnly: false,
        autoCreateUser: false,
        attributes: [],
      })
      expect(result.archived).toBe(true)
      expect(result.isMspPortal).toBe(true)
      expect(result.userInputRequired).toBe(true)
      expect(result.enforceSsoLoginOnly).toBe(false)
      expect(result.autoCreateUser).toBe(false)
    })
  })

  describe('transformSsoConfigForServer - edge cases', () => {
    it('passes ssoProvider as-is when truthy', () => {
      const result = transformSsoConfigForServer({ ssoProvider: 'saml' })
      expect(result.ssoProvider).toBe('saml')
    })

    it('extracts first element from ssoIcon array', () => {
      const result = transformSsoConfigForServer({
        ssoIcon: [{ refFileName: 'a.png' }, { refFileName: 'b.png' }],
      })
      expect(result.ssoIcon).toEqual({ refFileName: 'a.png' })
    })
  })
})
