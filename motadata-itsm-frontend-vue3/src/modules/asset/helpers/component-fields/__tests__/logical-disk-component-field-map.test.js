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

import { logicalDiskComponentFieldMap } from '../logical-disk-component-field-map'

describe('logicalDiskComponentFieldMap', () => {
  it('returns an object with logical_disk_component key', () => {
    const result = logicalDiskComponentFieldMap()
    expect(result).toHaveProperty('logical_disk_component')
  })

  it('has canCreate set to true', () => {
    const { logical_disk_component } = logicalDiskComponentFieldMap()
    expect(logical_disk_component.canCreate).toBe(true)
  })

  it('has a fields array', () => {
    const { logical_disk_component } = logicalDiskComponentFieldMap()
    expect(Array.isArray(logical_disk_component.fields)).toBe(true)
    expect(logical_disk_component.fields.length).toBeGreaterThan(0)
  })

  it('each field has key, paramName, name, inputType', () => {
    const { logical_disk_component } = logicalDiskComponentFieldMap()
    logical_disk_component.fields.forEach((field) => {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    })
  })

  it('includes logicalDiskName field', () => {
    const { logical_disk_component } = logicalDiskComponentFieldMap()
    expect(logical_disk_component.fields.some((f) => f.paramName === 'logicalDiskName')).toBe(true)
  })

  it('includes size field with bytes inputType', () => {
    const { logical_disk_component } = logicalDiskComponentFieldMap()
    const field = logical_disk_component.fields.find((f) => f.paramName === 'size')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('bytes')
  })

  it('includes freeSpace field with bytes inputType', () => {
    const { logical_disk_component } = logicalDiskComponentFieldMap()
    const field = logical_disk_component.fields.find((f) => f.paramName === 'freeSpace')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('bytes')
  })

  it('includes driveType dropdown field with contextOptionKey', () => {
    const { logical_disk_component } = logicalDiskComponentFieldMap()
    const field = logical_disk_component.fields.find((f) => f.paramName === 'driveType')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dropdown')
    expect(field.contextOptionKey).toBe('driveTypeOptions')
  })

  it('includes description textarea field', () => {
    const { logical_disk_component } = logicalDiskComponentFieldMap()
    const field = logical_disk_component.fields.find((f) => f.paramName === 'description')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('textarea')
  })
})
