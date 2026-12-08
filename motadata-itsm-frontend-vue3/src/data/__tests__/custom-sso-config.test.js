import { describe, it, expect } from 'vitest'
import { transformCustomSsoConfig, transformCustomSsoConfigForServer } from '@data/custom-sso-config'

describe('custom-sso-config.js', () => {
  describe('transformCustomSsoConfig', () => {
    it('maps all fields and inverts disabled', () => {
      expect(transformCustomSsoConfig({
        id: 1,
        name: 'SSO',
        disabled: false,
        customSsoProvider: 'okta',
        attributes: { email: 'email' },
        spEntityId: 'sp-1',
        proxyConfigId: 5,
        removed: false,
        deleteableOob: true,
      })).toEqual({
        id: 1,
        name: 'SSO',
        customSsoEnabled: true,
        customSsoProvider: 'okta',
        attributes: { email: 'email' },
        spEntityId: 'sp-1',
        proxyConfigId: 5,
        archived: false,
        canDelete: true,
      })
    })
  })

  describe('transformCustomSsoConfigForServer', () => {
    it('maps fields and inverts customSsoEnabled', () => {
      const result = transformCustomSsoConfigForServer({
        name: 'SSO',
        customSsoEnabled: true,
        customSsoProvider: 'okta',
        attributes: {},
        spEntityId: 'sp-1',
        proxyConfigId: 5,
      })
      expect(result.disabled).toBe(false)
      expect(result.customSsoProvider).toBe('okta')
    })

    it('sets customSsoProvider to null when falsy', () => {
      const result = transformCustomSsoConfigForServer({
        name: 'SSO',
        customSsoEnabled: true,
        customSsoProvider: '',
      })
      expect(result.customSsoProvider).toBeNull()
    })
  })
})
