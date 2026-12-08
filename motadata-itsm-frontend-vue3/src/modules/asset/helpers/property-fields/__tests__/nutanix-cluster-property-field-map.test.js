import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => Math.random().toString(36).slice(2)),
}))

vi.mock('../../config', () => ({
  default: { translationKey: 'asset' },
}))

import { NutanixClusterPropertyFieldMap } from '../nutanix-cluster-property-field-map'

describe('NutanixClusterPropertyFieldMap', () => {
  it('returns a non-empty object', () => {
    const result = NutanixClusterPropertyFieldMap()
    expect(Object.keys(result).length).toBeGreaterThan(0)
  })

  it('has fields array in each group', () => {
    const result = NutanixClusterPropertyFieldMap()
    Object.values(result).forEach((group) => {
      expect(Array.isArray(group.fields)).toBe(true)
    })
  })

  it('each field has key, paramName, name, inputType', () => {
    const result = NutanixClusterPropertyFieldMap()
    Object.values(result).forEach((group) => {
      group.fields.forEach((field) => {
        expect(field).toHaveProperty('key')
        expect(field).toHaveProperty('paramName')
        expect(field).toHaveProperty('name')
        expect(field).toHaveProperty('inputType')
      })
    })
  })

  it('includes clusterName field', () => {
    const result = NutanixClusterPropertyFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'clusterName')).toBe(true)
  })

  it('includes UUID field', () => {
    const result = NutanixClusterPropertyFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'UUID')).toBe(true)
  })

  it('includes nodeCount field', () => {
    const result = NutanixClusterPropertyFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'nodeCount')).toBe(true)
  })
})
