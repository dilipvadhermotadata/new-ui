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

import { NutanixHostPropertyFieldMap } from '../nutanix-host-property-field-map'

describe('NutanixHostPropertyFieldMap', () => {
  it('returns a non-empty object', () => {
    const result = NutanixHostPropertyFieldMap()
    expect(Object.keys(result).length).toBeGreaterThan(0)
  })

  it('has fields array in each group', () => {
    const result = NutanixHostPropertyFieldMap()
    Object.values(result).forEach((group) => {
      expect(Array.isArray(group.fields)).toBe(true)
    })
  })

  it('each field has key, paramName, name, inputType', () => {
    const result = NutanixHostPropertyFieldMap()
    Object.values(result).forEach((group) => {
      group.fields.forEach((field) => {
        expect(field).toHaveProperty('key')
        expect(field).toHaveProperty('paramName')
        expect(field).toHaveProperty('name')
        expect(field).toHaveProperty('inputType')
      })
    })
  })

  it('includes hostName field', () => {
    const result = NutanixHostPropertyFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'hostName')).toBe(true)
  })

  it('includes memorySize field', () => {
    const result = NutanixHostPropertyFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'memorySize')).toBe(true)
  })

  it('includes state field', () => {
    const result = NutanixHostPropertyFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'state')).toBe(true)
  })
})
