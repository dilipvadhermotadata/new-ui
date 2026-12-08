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

import { databasePropertyGroupFieldMap } from '../database-property-group-field-map'

describe('databasePropertyGroupFieldMap', () => {
  it('returns a non-empty object', () => {
    const result = databasePropertyGroupFieldMap()
    expect(Object.keys(result).length).toBeGreaterThan(0)
  })

  it('has fields array in each group', () => {
    const result = databasePropertyGroupFieldMap()
    Object.values(result).forEach((group) => {
      expect(Array.isArray(group.fields)).toBe(true)
    })
  })

  it('each field has key, paramName, name, inputType', () => {
    const result = databasePropertyGroupFieldMap()
    Object.values(result).forEach((group) => {
      group.fields.forEach((field) => {
        expect(field).toHaveProperty('key')
        expect(field).toHaveProperty('paramName')
        expect(field).toHaveProperty('name')
        expect(field).toHaveProperty('inputType')
      })
    })
  })

  it('includes instanceId field', () => {
    const result = databasePropertyGroupFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'instanceId')).toBe(true)
  })

  it('includes engineName field', () => {
    const result = databasePropertyGroupFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'engineName')).toBe(true)
  })

  it('includes allocatedStorage field', () => {
    const result = databasePropertyGroupFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'allocatedStorage')).toBe(true)
  })
})
