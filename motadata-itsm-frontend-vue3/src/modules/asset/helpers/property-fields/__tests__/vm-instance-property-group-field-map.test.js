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

import { vmInstancePropertyGroupFieldMap } from '../vm-instance-property-group-field-map'

describe('vmInstancePropertyGroupFieldMap', () => {
  it('returns a non-empty object', () => {
    const result = vmInstancePropertyGroupFieldMap()
    expect(Object.keys(result).length).toBeGreaterThan(0)
  })

  it('has fields array in each group', () => {
    const result = vmInstancePropertyGroupFieldMap()
    Object.values(result).forEach((group) => {
      expect(Array.isArray(group.fields)).toBe(true)
    })
  })

  it('each field has key, paramName, name, inputType', () => {
    const result = vmInstancePropertyGroupFieldMap()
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
    const result = vmInstancePropertyGroupFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'instanceId')).toBe(true)
  })

  it('includes instanceType field', () => {
    const result = vmInstancePropertyGroupFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'instanceType')).toBe(true)
  })

  it('includes instanceState field', () => {
    const result = vmInstancePropertyGroupFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'instanceState')).toBe(true)
  })
})
