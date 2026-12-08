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

import { osComponentFieldMap } from '../os-component-field-map'

describe('osComponentFieldMap', () => {
  it('returns an object with os_component key', () => {
    const result = osComponentFieldMap()
    expect(result).toHaveProperty('os_component')
  })

  it('has canCreate set to true', () => {
    const { os_component } = osComponentFieldMap()
    expect(os_component.canCreate).toBe(true)
  })

  it('has maxCreation set to 1', () => {
    const { os_component } = osComponentFieldMap()
    expect(os_component.maxCreation).toBe(1)
  })

  it('has a fields array with 12 items', () => {
    const { os_component } = osComponentFieldMap()
    expect(Array.isArray(os_component.fields)).toBe(true)
    expect(os_component.fields).toHaveLength(12)
  })

  it('each field has key, paramName, name, inputType', () => {
    const { os_component } = osComponentFieldMap()
    os_component.fields.forEach((field) => {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    })
  })

  it('includes manufacturerId field', () => {
    const { os_component } = osComponentFieldMap()
    expect(os_component.fields.some((f) => f.paramName === 'manufacturerId')).toBe(true)
  })

  it('includes osName field', () => {
    const { os_component } = osComponentFieldMap()
    expect(os_component.fields.some((f) => f.paramName === 'osName')).toBe(true)
  })

  it('includes architecture dropdown field', () => {
    const { os_component } = osComponentFieldMap()
    const field = os_component.fields.find((f) => f.paramName === 'architecture')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dropdown')
    expect(field.contextOptionKey).toBe('osArchitectureOptions')
  })

  it('includes endOfLifeDate date field', () => {
    const { os_component } = osComponentFieldMap()
    const field = os_component.fields.find((f) => f.paramName === 'endOfLifeDate')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('date')
  })

  it('includes installedDate dateTime field', () => {
    const { os_component } = osComponentFieldMap()
    const field = os_component.fields.find((f) => f.paramName === 'installedDate')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dateTime')
  })
})
