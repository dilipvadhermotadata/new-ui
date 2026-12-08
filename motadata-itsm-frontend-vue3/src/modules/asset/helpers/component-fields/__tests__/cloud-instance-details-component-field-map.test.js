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

import { cloudInstanceDetailsComponentFieldMap } from '../cloud-instance-details-component-field-map'

describe('cloudInstanceDetailsComponentFieldMap', () => {
  it('returns a non-empty object', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    expect(Object.keys(result).length).toBeGreaterThan(0)
  })

  it('has a fields array in the component config', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(Array.isArray(config.fields)).toBe(true)
    expect(config.fields.length).toBeGreaterThan(0)
  })

  it('each field has key, paramName, name, inputType', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    config.fields.forEach((field) => {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    })
  })

  it('includes amiId field', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'amiId')).toBe(true)
  })

  it('includes state field', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'state')).toBe(true)
  })

  it('includes platform field', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'platform')).toBe(true)
  })

  it('has exactly 12 fields', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields).toHaveLength(12)
  })

  it('has a title', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.title).toBeDefined()
  })

  it('includes amiName field', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'amiName')).toBe(true)
  })

  it('includes description field', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'description')).toBe(true)
  })

  it('includes amiLocation field', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'amiLocation')).toBe(true)
  })

  it('includes amiLaunchIndex field', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'amiLaunchIndex')).toBe(true)
  })

  it('includes stateTransitionReason field', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'stateTransitionReason')).toBe(true)
  })

  it('includes stateTransitionMessage field', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'stateTransitionMessage')).toBe(true)
  })

  it('includes owner field', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'owner')).toBe(true)
  })

  it('includes platformDetails field', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'platformDetails')).toBe(true)
  })

  it('includes resourceName field', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'resourceName')).toBe(true)
  })

  it('state field is dropdown with contextOptionKey deviceStatusOptions', () => {
    const result = cloudInstanceDetailsComponentFieldMap()
    const config = Object.values(result)[0]
    const field = config.fields.find((f) => f.paramName === 'state')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dropdown')
    expect(field.contextOptionKey).toBe('deviceStatusOptions')
  })

  it('returns new unique keys on each call', () => {
    const r1 = cloudInstanceDetailsComponentFieldMap()
    const r2 = cloudInstanceDetailsComponentFieldMap()
    const keys1 = Object.values(r1)[0].fields.map((f) => f.key)
    const keys2 = Object.values(r2)[0].fields.map((f) => f.key)
    expect(keys1[0]).not.toBe(keys2[0])
  })
})
