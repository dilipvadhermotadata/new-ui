import { describe, it, expect, vi } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/get-module-translator', () => ({
  getModuleTranslator: () => (k) => k,
}))

vi.mock('@/modules/it-infrastructure/config', () => ({
  default: { translationKey: 'it-infrastructure-module' },
}))

vi.mock('@/utils/id', () => ({
  generateId: () => 'test-id',
}))

import { ssoconfigFieldMap } from '../user-import-configuration-field-map'

describe('ssoconfigFieldMap', () => {
  it('returns an object', () => {
    expect(typeof ssoconfigFieldMap()).toBe('object')
  })

  it('is not null', () => {
    expect(ssoconfigFieldMap()).not.toBeNull()
  })

  it('has okta key', () => {
    expect(ssoconfigFieldMap()).toHaveProperty('okta')
  })

  it('has azure_ad key', () => {
    expect(ssoconfigFieldMap()).toHaveProperty('azure_ad')
  })

  it('has onelogin key', () => {
    expect(ssoconfigFieldMap()).toHaveProperty('onelogin')
  })

  it('has key_cloak key', () => {
    expect(ssoconfigFieldMap()).toHaveProperty('key_cloak')
  })

  it('has jump_cloud key', () => {
    expect(ssoconfigFieldMap()).toHaveProperty('jump_cloud')
  })

  it('has google_workspace key', () => {
    expect(ssoconfigFieldMap()).toHaveProperty('google_workspace')
  })

  it('has exactly 6 provider keys', () => {
    const map = ssoconfigFieldMap()
    expect(Object.keys(map)).toHaveLength(6)
  })

  it('each provider entry is an object with a fields property', () => {
    const map = ssoconfigFieldMap()
    Object.values(map).forEach((v) => {
      expect(v).toHaveProperty('fields')
    })
  })

  it('each provider fields property is an array', () => {
    const map = ssoconfigFieldMap()
    Object.values(map).forEach((v) => {
      expect(Array.isArray(v.fields)).toBe(true)
    })
  })

  it('each provider has at least one field', () => {
    const map = ssoconfigFieldMap()
    Object.entries(map).forEach(([provider, v]) => {
      expect(v.fields.length).toBeGreaterThan(0)
    })
  })

  it('each field has key, paramName, name, and inputType', () => {
    const map = ssoconfigFieldMap()
    Object.values(map).forEach(({ fields }) => {
      fields.forEach((field) => {
        expect(field).toHaveProperty('key')
        expect(field).toHaveProperty('paramName')
        expect(field).toHaveProperty('name')
        expect(field).toHaveProperty('inputType')
      })
    })
  })

  it('okta uses clientId as first paramName', () => {
    const { okta } = ssoconfigFieldMap()
    expect(okta.fields[0].paramName).toBe('clientId')
  })

  it('azure_ad has clientSecret field', () => {
    const { azure_ad } = ssoconfigFieldMap()
    const paramNames = azure_ad.fields.map((f) => f.paramName)
    expect(paramNames).toContain('clientSecret')
  })

  it('key_cloak has realms field', () => {
    const { key_cloak } = ssoconfigFieldMap()
    const paramNames = key_cloak.fields.map((f) => f.paramName)
    expect(paramNames).toContain('realms')
  })

  it('google_workspace has domainFilterEnabled switch field', () => {
    const { google_workspace } = ssoconfigFieldMap()
    const domainField = google_workspace.fields.find(
      (f) => f.paramName === 'domainFilterEnabled'
    )
    expect(domainField).toBeDefined()
    expect(domainField.inputType).toBe('switch')
  })
})
