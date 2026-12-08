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

import { mobileDeviceSimComponentFieldMap } from '../mobile-device-sim-component-field-map'

describe('mobileDeviceSimComponentFieldMap', () => {
  it('returns a non-empty object', () => {
    const result = mobileDeviceSimComponentFieldMap()
    expect(Object.keys(result).length).toBeGreaterThan(0)
  })

  it('has a fields array in the component config', () => {
    const result = mobileDeviceSimComponentFieldMap()
    const config = Object.values(result)[0]
    expect(Array.isArray(config.fields)).toBe(true)
    expect(config.fields.length).toBeGreaterThan(0)
  })

  it('each field has key, paramName, name, inputType', () => {
    const result = mobileDeviceSimComponentFieldMap()
    const config = Object.values(result)[0]
    config.fields.forEach((field) => {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    })
  })

  it('includes imeiNumber field', () => {
    const result = mobileDeviceSimComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'imeiNumber')).toBe(true)
  })

  it('includes iCCID field', () => {
    const result = mobileDeviceSimComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'iCCID')).toBe(true)
  })

  it('includes phoneNumber field', () => {
    const result = mobileDeviceSimComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'phoneNumber')).toBe(true)
  })

  it('includes roamingEnabled field', () => {
    const result = mobileDeviceSimComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'roamingEnabled')).toBe(true)
  })
})
