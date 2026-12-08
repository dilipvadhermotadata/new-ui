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

import { cloudDatabseComponentFieldMap } from '../cloud-database-component-field-map'

describe('cloudDatabseComponentFieldMap', () => {
  it('returns a non-empty object', () => {
    const result = cloudDatabseComponentFieldMap()
    expect(Object.keys(result).length).toBeGreaterThan(0)
  })

  it('has a fields array in the component config', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(Array.isArray(config.fields)).toBe(true)
    expect(config.fields.length).toBeGreaterThan(0)
  })

  it('each field has key, paramName, name, inputType', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    config.fields.forEach((field) => {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    })
  })

  it('includes state field', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'state')).toBe(true)
  })

  it('includes region field', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'region')).toBe(true)
  })

  it('includes dbEngine field', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'dbEngine')).toBe(true)
  })

  it('includes allocatedStorage field', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'allocatedStorage')).toBe(true)
  })

  it('has exactly 15 fields', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields).toHaveLength(15)
  })

  it('includes allocatedStorageType field', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'allocatedStorageType')).toBe(true)
  })

  it('includes availabilityZone field', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'availabilityZone')).toBe(true)
  })

  it('includes dbInstanceArn field', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'dbInstanceArn')).toBe(true)
  })

  it('includes dbInstanceClass field', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'dbInstanceClass')).toBe(true)
  })

  it('includes dbResourceId field', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'dbResourceId')).toBe(true)
  })

  it('includes dbEngineVersion field', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'dbEngineVersion')).toBe(true)
  })

  it('includes dbInstanceCreationTime field as dateTime', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    const field = config.fields.find((f) => f.paramName === 'dbInstanceCreationTime')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dateTime')
  })

  it('includes dbLatestRestorableTime field as dateTime', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    const field = config.fields.find((f) => f.paramName === 'dbLatestRestorableTime')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dateTime')
  })

  it('includes dbLicenseModel field', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'dbLicenseModel')).toBe(true)
  })

  it('includes preferredBackupWindow field', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'preferredBackupWindow')).toBe(true)
  })

  it('includes preferredMaintenanceWindow field', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'preferredMaintenanceWindow')).toBe(true)
  })

  it('allocatedStorage field has bytes inputType and mb unit', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    const field = config.fields.find((f) => f.paramName === 'allocatedStorage')
    expect(field.inputType).toBe('bytes')
    expect(field.unit).toBe('mb')
  })

  it('returns new unique keys on each call', () => {
    const r1 = cloudDatabseComponentFieldMap()
    const r2 = cloudDatabseComponentFieldMap()
    const keys1 = Object.values(r1)[0].fields.map((f) => f.key)
    const keys2 = Object.values(r2)[0].fields.map((f) => f.key)
    expect(keys1[0]).not.toBe(keys2[0])
  })

  it('has a title', () => {
    const result = cloudDatabseComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.title).toBeDefined()
  })
})
