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

import { ComputerProperyFieldMap } from '../computer-property-field-map'

describe('ComputerProperyFieldMap', () => {
  it('returns a non-empty object', () => {
    const result = ComputerProperyFieldMap()
    expect(Object.keys(result).length).toBeGreaterThan(0)
  })

  it('has a fields array in each group', () => {
    const result = ComputerProperyFieldMap()
    Object.values(result).forEach((group) => {
      expect(Array.isArray(group.fields)).toBe(true)
      expect(group.fields.length).toBeGreaterThan(0)
    })
  })

  it('each field has key, paramName, name, inputType', () => {
    const result = ComputerProperyFieldMap()
    Object.values(result).forEach((group) => {
      group.fields.forEach((field) => {
        expect(field).toHaveProperty('key')
        expect(field).toHaveProperty('paramName')
        expect(field).toHaveProperty('name')
        expect(field).toHaveProperty('inputType')
      })
    })
  })

  it('includes osName field', () => {
    const result = ComputerProperyFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'osName')).toBe(true)
  })

  it('includes memorySize field', () => {
    const result = ComputerProperyFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'memorySize')).toBe(true)
  })

  it('includes domainName field', () => {
    const result = ComputerProperyFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'domainName')).toBe(true)
  })

  it('includes lastLoginDate as a dateTime field right after lastLoggedInUser', () => {
    const { fields } = ComputerProperyFieldMap().computer_property_group
    const names = fields.map((f) => f.paramName)
    const field = fields.find((f) => f.paramName === 'lastLoginDate')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dateTime')
    expect(field.name).toBe('last_login_date')
    expect(names.indexOf('lastLoginDate')).toBe(names.indexOf('lastLoggedInUser') + 1)
  })

  it('returns new objects on each call (keys are unique)', () => {
    const r1 = ComputerProperyFieldMap()
    const r2 = ComputerProperyFieldMap()
    const fields1 = Object.values(r1).flatMap((g) => g.fields)
    const fields2 = Object.values(r2).flatMap((g) => g.fields)
    expect(fields1[0].key).not.toBe(fields2[0].key)
  })
})
