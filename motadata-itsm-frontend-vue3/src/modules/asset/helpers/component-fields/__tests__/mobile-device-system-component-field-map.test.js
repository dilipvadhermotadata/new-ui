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

import { mobileDeviceSystemComponentFieldMap } from '../mobile-device-system-component-field-map'

describe('mobileDeviceSystemComponentFieldMap', () => {
  it('returns a non-empty object', () => {
    const result = mobileDeviceSystemComponentFieldMap()
    expect(Object.keys(result).length).toBeGreaterThan(0)
  })

  it('has a fields array in the component config', () => {
    const result = mobileDeviceSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(Array.isArray(config.fields)).toBe(true)
    expect(config.fields.length).toBeGreaterThan(0)
  })

  it('each field has key, paramName, name, inputType', () => {
    const result = mobileDeviceSystemComponentFieldMap()
    const config = Object.values(result)[0]
    config.fields.forEach((field) => {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    })
  })

  it('includes deviceName field', () => {
    const result = mobileDeviceSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'deviceName')).toBe(true)
  })

  it('includes manufacturerId field', () => {
    const result = mobileDeviceSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'manufacturerId')).toBe(true)
  })

  it('includes uuid field', () => {
    const result = mobileDeviceSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'uuid')).toBe(true)
  })
})
