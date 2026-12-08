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

import { motherBoardComponentFieldMap } from '../motherboard-component-field-map'

describe('motherBoardComponentFieldMap', () => {
  it('returns an object with motherboard_component key', () => {
    const result = motherBoardComponentFieldMap()
    expect(result).toHaveProperty('motherboard_component')
  })

  it('has canCreate set to true', () => {
    const { motherboard_component } = motherBoardComponentFieldMap()
    expect(motherboard_component.canCreate).toBe(true)
  })

  it('has maxCreation set to 1', () => {
    const { motherboard_component } = motherBoardComponentFieldMap()
    expect(motherboard_component.maxCreation).toBe(1)
  })

  it('has a fields array with 8 items', () => {
    const { motherboard_component } = motherBoardComponentFieldMap()
    expect(Array.isArray(motherboard_component.fields)).toBe(true)
    expect(motherboard_component.fields).toHaveLength(8)
  })

  it('each field has key, paramName, name, inputType', () => {
    const { motherboard_component } = motherBoardComponentFieldMap()
    motherboard_component.fields.forEach((field) => {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    })
  })

  it('includes manufacturerId field', () => {
    const { motherboard_component } = motherBoardComponentFieldMap()
    expect(motherboard_component.fields.some((f) => f.paramName === 'manufacturerId')).toBe(true)
  })

  it('includes serialNumber field', () => {
    const { motherboard_component } = motherBoardComponentFieldMap()
    expect(motherboard_component.fields.some((f) => f.paramName === 'serialNumber')).toBe(true)
  })

  it('includes partNumber field', () => {
    const { motherboard_component } = motherBoardComponentFieldMap()
    expect(motherboard_component.fields.some((f) => f.paramName === 'partNumber')).toBe(true)
  })

  it('includes deviceStatus dropdown field', () => {
    const { motherboard_component } = motherBoardComponentFieldMap()
    const field = motherboard_component.fields.find((f) => f.paramName === 'deviceStatus')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dropdown')
    expect(field.contextOptionKey).toBe('deviceStatusOptions')
  })
})
