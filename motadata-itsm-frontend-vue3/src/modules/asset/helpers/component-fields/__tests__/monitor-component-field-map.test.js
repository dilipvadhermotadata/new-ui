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

import { monitorComponentFieldMap } from '../monitor-component-field-map'

describe('monitorComponentFieldMap', () => {
  it('returns an object with monitor_component key', () => {
    const result = monitorComponentFieldMap()
    expect(result).toHaveProperty('monitor_component')
  })

  it('has canCreate set to true', () => {
    const { monitor_component } = monitorComponentFieldMap()
    expect(monitor_component.canCreate).toBe(true)
  })

  it('has a fields array with 12 items', () => {
    const { monitor_component } = monitorComponentFieldMap()
    expect(Array.isArray(monitor_component.fields)).toBe(true)
    expect(monitor_component.fields).toHaveLength(12)
  })

  it('each field has key, paramName, name, inputType', () => {
    const { monitor_component } = monitorComponentFieldMap()
    monitor_component.fields.forEach((field) => {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    })
  })

  it('includes manufacturerId field', () => {
    const { monitor_component } = monitorComponentFieldMap()
    expect(monitor_component.fields.some((f) => f.paramName === 'manufacturerId')).toBe(true)
  })

  it('includes size field with number inputType and precision', () => {
    const { monitor_component } = monitorComponentFieldMap()
    const field = monitor_component.fields.find((f) => f.paramName === 'size')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('number')
    expect(field.precision).toBe(2)
  })

  it('includes screenHeight and screenWidth fields', () => {
    const { monitor_component } = monitorComponentFieldMap()
    expect(monitor_component.fields.some((f) => f.paramName === 'screenHeight')).toBe(true)
    expect(monitor_component.fields.some((f) => f.paramName === 'screenWidth')).toBe(true)
  })

  it('includes yearOfManufacture field', () => {
    const { monitor_component } = monitorComponentFieldMap()
    expect(monitor_component.fields.some((f) => f.paramName === 'yearOfManufacture')).toBe(true)
  })
})
