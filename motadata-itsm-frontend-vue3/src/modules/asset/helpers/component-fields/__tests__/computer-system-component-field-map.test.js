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

import { computerSystemComponentFieldMap } from '../computer-system-component-field-map'

describe('computerSystemComponentFieldMap', () => {
  it('returns an object with computer_system_component key', () => {
    const result = computerSystemComponentFieldMap()
    expect(Object.keys(result).length).toBeGreaterThan(0)
  })

  it('has a fields array in the component config', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(Array.isArray(config.fields)).toBe(true)
    expect(config.fields.length).toBeGreaterThan(0)
  })

  it('each field has key, paramName, name, inputType', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    config.fields.forEach((field) => {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    })
  })

  it('includes computerSystemName field', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'computerSystemName')).toBe(true)
  })

  it('includes manufacturerId field', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'manufacturerId')).toBe(true)
  })

  it('includes uuid field', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'uuid')).toBe(true)
  })

  it('has canCreate set to true', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.canCreate).toBe(true)
  })

  it('has maxCreation set to 1', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.maxCreation).toBe(1)
  })

  it('has a title', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.title).toBeDefined()
  })

  it('has exactly 17 fields', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields).toHaveLength(17)
  })

  it('includes domainName field', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'domainName')).toBe(true)
  })

  it('includes modelName field', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'modelName')).toBe(true)
  })

  it('includes systemFamily field', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'systemFamily')).toBe(true)
  })

  it('includes systemType field', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'systemType')).toBe(true)
  })

  it('includes pcSystemType dropdown with contextOptionKey', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    const field = config.fields.find((f) => f.paramName === 'pcSystemType')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dropdown')
    expect(field.contextOptionKey).toBe('pcSystemTypeOptions')
  })

  it('includes bootUpStatus field', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'bootUpStatus')).toBe(true)
  })

  it('includes numberOfLogicalProcessors field as number', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    const field = config.fields.find((f) => f.paramName === 'numberOfLogicalProcessors')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('number')
  })

  it('includes numberOfProcessors field as number', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    const field = config.fields.find((f) => f.paramName === 'numberOfProcessors')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('number')
  })

  it('includes deviceStatus dropdown with contextOptionKey', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    const field = config.fields.find((f) => f.paramName === 'deviceStatus')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dropdown')
    expect(field.contextOptionKey).toBe('deviceStatusOptions')
  })

  it('includes partOfDomain field as boolean', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    const field = config.fields.find((f) => f.paramName === 'partOfDomain')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('boolean')
  })

  it('includes userName field', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    expect(config.fields.some((f) => f.paramName === 'userName')).toBe(true)
  })

  it('includes lastRebootTime field as dateTime', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    const field = config.fields.find((f) => f.paramName === 'lastRebootTime')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dateTime')
  })

  it('includes description field as textarea', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    const field = config.fields.find((f) => f.paramName === 'description')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('textarea')
  })

  it('includes lastLoginDate as a dateTime field', () => {
    const result = computerSystemComponentFieldMap()
    const config = Object.values(result)[0]
    const field = config.fields.find((f) => f.paramName === 'lastLoginDate')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dateTime')
  })

  it('returns new unique keys on each call', () => {
    const r1 = computerSystemComponentFieldMap()
    const r2 = computerSystemComponentFieldMap()
    const keys1 = Object.values(r1)[0].fields.map((f) => f.key)
    const keys2 = Object.values(r2)[0].fields.map((f) => f.key)
    expect(keys1[0]).not.toBe(keys2[0])
  })
})
