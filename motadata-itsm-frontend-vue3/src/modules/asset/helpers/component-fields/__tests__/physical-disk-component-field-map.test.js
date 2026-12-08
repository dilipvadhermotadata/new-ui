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

import { physicalDiskComponentFieldMap } from '../physical-disk-component-field-map'

describe('physicalDiskComponentFieldMap', () => {
  it('returns an object with physical_disk_component key', () => {
    const result = physicalDiskComponentFieldMap()
    expect(result).toHaveProperty('physical_disk_component')
  })

  it('has canCreate set to true', () => {
    const { physical_disk_component } = physicalDiskComponentFieldMap()
    expect(physical_disk_component.canCreate).toBe(true)
  })

  it('has a fields array', () => {
    const { physical_disk_component } = physicalDiskComponentFieldMap()
    expect(Array.isArray(physical_disk_component.fields)).toBe(true)
    expect(physical_disk_component.fields.length).toBeGreaterThan(0)
  })

  it('each field has key, paramName, name, inputType', () => {
    const { physical_disk_component } = physicalDiskComponentFieldMap()
    physical_disk_component.fields.forEach((field) => {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    })
  })

  it('includes physicalDiskName field', () => {
    const { physical_disk_component } = physicalDiskComponentFieldMap()
    expect(physical_disk_component.fields.some((f) => f.paramName === 'physicalDiskName')).toBe(true)
  })

  it('includes manufacturerId field', () => {
    const { physical_disk_component } = physicalDiskComponentFieldMap()
    expect(physical_disk_component.fields.some((f) => f.paramName === 'manufacturerId')).toBe(true)
  })

  it('includes size field with bytes inputType', () => {
    const { physical_disk_component } = physicalDiskComponentFieldMap()
    const field = physical_disk_component.fields.find((f) => f.paramName === 'size')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('bytes')
  })
})
