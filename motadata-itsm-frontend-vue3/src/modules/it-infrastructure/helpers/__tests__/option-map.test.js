import { describe, it, expect, vi } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/get-module-translator', () => ({
  getModuleTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

vi.mock('@/modules/it-infrastructure/config', () => ({
  default: { translationKey: 'it-infrastructure-module' },
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    CMDB: 'cmdb',
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
  },
}))

import {
  securityTypeOptions,
  protocolOptions,
  ssoProviderOption,
  outgoingEmailRulesConfigModuleOptions,
} from '../option-map'

describe('option-map helpers', () => {
  describe('securityTypeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(securityTypeOptions())).toBe(true)
    })

    it('returns 3 items', () => {
      expect(securityTypeOptions()).toHaveLength(3)
    })

    it('contains none, tls, ssl values', () => {
      const values = securityTypeOptions().map((o) => o.value)
      expect(values).toEqual(expect.arrayContaining(['none', 'tls', 'ssl']))
    })

    it('each item has text, key, and value properties', () => {
      securityTypeOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
        expect(item).toHaveProperty('value')
      })
    })
  })

  describe('protocolOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(protocolOptions())).toBe(true)
    })

    it('returns 2 items', () => {
      expect(protocolOptions()).toHaveLength(2)
    })

    it('contains smtp and mapi values', () => {
      const values = protocolOptions().map((o) => o.value)
      expect(values).toEqual(expect.arrayContaining(['smtp', 'mapi']))
    })

    it('each item has text, key, and value properties', () => {
      protocolOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
        expect(item).toHaveProperty('value')
      })
    })
  })

  describe('ssoProviderOption', () => {
    it('returns an array', () => {
      expect(Array.isArray(ssoProviderOption())).toBe(true)
    })

    it('returns 6 items', () => {
      expect(ssoProviderOption()).toHaveLength(6)
    })

    it('contains expected provider values', () => {
      const values = ssoProviderOption().map((o) => o.value)
      expect(values).toEqual(
        expect.arrayContaining([
          'okta',
          'onelogin',
          'azure_ad',
          'key_cloak',
          'jump_cloud',
          'google_workspace',
        ])
      )
    })

    it('each item has text, key, and value properties', () => {
      ssoProviderOption().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
        expect(item).toHaveProperty('value')
      })
    })
  })

  describe('outgoingEmailRulesConfigModuleOptions', () => {
    it('is an array', () => {
      expect(Array.isArray(outgoingEmailRulesConfigModuleOptions)).toBe(true)
    })

    it('has items', () => {
      expect(outgoingEmailRulesConfigModuleOptions.length).toBeGreaterThan(0)
    })

    it('contains expected module constants', () => {
      expect(outgoingEmailRulesConfigModuleOptions).toEqual(
        expect.arrayContaining(['request', 'problem', 'change', 'release', 'asset'])
      )
    })
  })
})
