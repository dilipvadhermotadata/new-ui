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

import { mobileDeviceProperyFieldMap } from '../mobile-device-property-field-map'

describe('mobileDeviceProperyFieldMap', () => {
  it('returns a non-empty object', () => {
    const result = mobileDeviceProperyFieldMap()
    expect(Object.keys(result).length).toBeGreaterThan(0)
  })

  it('has fields array in each group', () => {
    const result = mobileDeviceProperyFieldMap()
    Object.values(result).forEach((group) => {
      expect(Array.isArray(group.fields)).toBe(true)
    })
  })

  it('each field has key, paramName, name, inputType', () => {
    const result = mobileDeviceProperyFieldMap()
    Object.values(result).forEach((group) => {
      group.fields.forEach((field) => {
        expect(field).toHaveProperty('key')
        expect(field).toHaveProperty('paramName')
        expect(field).toHaveProperty('name')
        expect(field).toHaveProperty('inputType')
      })
    })
  })

  it('includes os field', () => {
    const result = mobileDeviceProperyFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'os')).toBe(true)
  })

  it('includes imeiNumber field', () => {
    const result = mobileDeviceProperyFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'imeiNumber')).toBe(true)
  })

  it('includes deviceName field', () => {
    const result = mobileDeviceProperyFieldMap()
    const allFields = Object.values(result).flatMap((g) => g.fields)
    expect(allFields.some((f) => f.paramName === 'deviceName')).toBe(true)
  })
})
