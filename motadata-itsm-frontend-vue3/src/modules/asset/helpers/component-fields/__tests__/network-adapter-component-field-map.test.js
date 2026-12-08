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

import { networkAdapterComponentFieldMap } from '../network-adapter-component-field-map'

describe('networkAdapterComponentFieldMap', () => {
  it('returns an object with network_adapter_component key', () => {
    const result = networkAdapterComponentFieldMap()
    expect(result).toHaveProperty('network_adapter_component')
  })

  it('has canCreate set to true', () => {
    const { network_adapter_component } = networkAdapterComponentFieldMap()
    expect(network_adapter_component.canCreate).toBe(true)
  })

  it('has a fields array', () => {
    const { network_adapter_component } = networkAdapterComponentFieldMap()
    expect(Array.isArray(network_adapter_component.fields)).toBe(true)
    expect(network_adapter_component.fields.length).toBeGreaterThan(0)
  })

  it('each field has key, paramName, name, inputType', () => {
    const { network_adapter_component } = networkAdapterComponentFieldMap()
    network_adapter_component.fields.forEach((field) => {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    })
  })

  it('includes manufacturerId field', () => {
    const { network_adapter_component } = networkAdapterComponentFieldMap()
    expect(network_adapter_component.fields.some((f) => f.paramName === 'manufacturerId')).toBe(true)
  })

  it('includes macAddress field with mac_address rule', () => {
    const { network_adapter_component } = networkAdapterComponentFieldMap()
    const field = network_adapter_component.fields.find((f) => f.paramName === 'macAddress')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('text')
    expect(field.rules).toEqual({ mac_address: true })
  })

  it('includes ipAddresses field with ip rule', () => {
    const { network_adapter_component } = networkAdapterComponentFieldMap()
    const field = network_adapter_component.fields.find((f) => f.paramName === 'ipAddresses')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('tags')
    expect(field.rules).toMatchObject({ ip: true })
  })

  it('includes deviceStatus dropdown field', () => {
    const { network_adapter_component } = networkAdapterComponentFieldMap()
    const field = network_adapter_component.fields.find((f) => f.paramName === 'deviceStatus')
    expect(field).toBeDefined()
    expect(field.inputType).toBe('dropdown')
  })
})
