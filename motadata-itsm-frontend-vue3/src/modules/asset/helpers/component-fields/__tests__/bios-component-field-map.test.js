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

import { biosComponentFieldMap } from '../bios-component-field-map'

describe('biosComponentFieldMap', () => {
  it('returns an object with bios_component key', () => {
    const result = biosComponentFieldMap()
    expect(result).toHaveProperty('bios_component')
  })

  it('has canCreate set to true', () => {
    const { bios_component } = biosComponentFieldMap()
    expect(bios_component.canCreate).toBe(true)
  })

  it('has maxCreation set to 1', () => {
    const { bios_component } = biosComponentFieldMap()
    expect(bios_component.maxCreation).toBe(1)
  })

  it('has a title', () => {
    const { bios_component } = biosComponentFieldMap()
    expect(bios_component.title).toBeDefined()
  })

  it('has a fields array with 8 items', () => {
    const { bios_component } = biosComponentFieldMap()
    expect(Array.isArray(bios_component.fields)).toBe(true)
    expect(bios_component.fields).toHaveLength(8)
  })

  it('each field has key, paramName, name, inputType', () => {
    const { bios_component } = biosComponentFieldMap()
    bios_component.fields.forEach((field) => {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    })
  })

  it('includes biosName field', () => {
    const { bios_component } = biosComponentFieldMap()
    expect(bios_component.fields.some((f) => f.paramName === 'biosName')).toBe(true)
  })

  it('includes manufacturerId field', () => {
    const { bios_component } = biosComponentFieldMap()
    expect(bios_component.fields.some((f) => f.paramName === 'manufacturerId')).toBe(true)
  })

  it('includes serialNumber field', () => {
    const { bios_component } = biosComponentFieldMap()
    expect(bios_component.fields.some((f) => f.paramName === 'serialNumber')).toBe(true)
  })

  it('includes description field with textarea inputType', () => {
    const { bios_component } = biosComponentFieldMap()
    const field = bios_component.fields.find((f) => f.paramName === 'description')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('textarea')
  })

  it('returns new objects on each call (each key is unique)', () => {
    const r1 = biosComponentFieldMap()
    const r2 = biosComponentFieldMap()
    expect(r1.bios_component.fields[0].key).not.toBe(r2.bios_component.fields[0].key)
  })
})
