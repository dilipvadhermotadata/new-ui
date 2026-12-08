import { describe, it, expect, vi } from 'vitest'

// Lives in its own file because remaining-components.test.js mocks
// '../attribute-field-map', which would shadow the real module here.

vi.mock('@/utils/id', () => {
  let n = 0
  return { generateId: vi.fn(() => `id-${++n}`) }
})

vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
}))

const fieldMap = (fields) => ({ fields })

vi.mock('@/modules/asset/helpers/property-fields/computer-property-field-map', () => ({
  ComputerProperyFieldMap: () => ({
    computer_property_group: fieldMap([{ paramName: 'osName', inputType: 'text' }]),
  }),
}))
vi.mock('@/modules/asset/helpers/component-fields/computer-system-component-field-map', () => ({
  computerSystemComponentFieldMap: () => ({
    computer_system_component: fieldMap([{ paramName: 'model', inputType: 'text' }]),
  }),
}))
vi.mock('@/modules/asset/helpers/component-fields/os-component-field-map', () => ({
  osComponentFieldMap: () => ({
    os_component: fieldMap([{ paramName: 'manufacturerId', inputType: 'manufacturer' }]),
  }),
}))
vi.mock('@/modules/asset/helpers/component-fields/bios-component-field-map', () => ({
  biosComponentFieldMap: () => ({
    bios_component: fieldMap([{ paramName: 'biosVersion', inputType: 'text' }]),
  }),
}))
vi.mock('@/modules/asset/helpers/component-fields/ram-component-field-map', () => ({
  // exercises the `fields || []` guard
  ramComponentFieldMap: () => ({ ram_component: { fields: undefined } }),
}))
vi.mock('@/modules/asset/helpers/component-fields/processor-component-field-map', () => ({
  processorComponentFieldMap: () => ({
    processor_component: fieldMap([
      { paramName: 'speed', inputType: 'hertz', unit: 'ghz', rules: { min_value: 1 } },
    ]),
  }),
}))
vi.mock('@/modules/asset/helpers/component-fields/network-adapter-component-field-map', () => ({
  networkAdapterComponentFieldMap: () => ({
    network_adapter_component: fieldMap([{ paramName: 'macAddress', inputType: 'text' }]),
  }),
}))

import { attributeFields } from '../attribute-field-map'

const byParam = (p) => attributeFields().fields.find((f) => f.paramName === p)

describe('attributeFields', () => {
  it('exposes the five ungrouped asset fields unprefixed', () => {
    expect(
      attributeFields()
        .fields.slice(0, 5)
        .map((f) => f.paramName)
    ).toEqual(['locationId', 'assignedDepartmentId', 'productId', 'vendorId', 'companyId'])
  })

  it('maps each ungrouped field to its picker inputType', () => {
    expect(byParam('locationId').inputType).toBe('location')
    expect(byParam('assignedDepartmentId').inputType).toBe('department')
    expect(byParam('productId').inputType).toBe('product')
    expect(byParam('vendorId').inputType).toBe('vendor')
    expect(byParam('companyId').inputType).toBe('company')
  })

  it('prefixes every grouped field with its component group name', () => {
    expect(byParam('ComputerPropertyGroup.osName')).toBeDefined()
    expect(byParam('ComputerSystemComponent.model')).toBeDefined()
    expect(byParam('OsComponent.manufacturerId')).toBeDefined()
    expect(byParam('BiosComponent.biosVersion')).toBeDefined()
    expect(byParam('ProcessorComponent.speed')).toBeDefined()
    expect(byParam('NetworkAdapterComponent.macAddress')).toBeDefined()
  })

  it('does not leak unprefixed grouped paramNames', () => {
    // 'osName' exists in both ComputerPropertyGroup and OsComponent — an
    // unprefixed entry would make the field lookup in the field-element
    // component ambiguous.
    expect(byParam('osName')).toBeUndefined()
    expect(byParam('macAddress')).toBeUndefined()
  })

  it('preserves non-paramName properties while prefixing', () => {
    expect(byParam('ProcessorComponent.speed')).toMatchObject({
      inputType: 'hertz',
      unit: 'ghz',
      rules: { min_value: 1 },
    })
  })

  it('tolerates a component group with no fields', () => {
    expect(attributeFields().fields.some((f) => f.paramName.startsWith('RamComponent.'))).toBe(
      false
    )
  })

  it('assigns a key to every ungrouped field', () => {
    attributeFields()
      .fields.slice(0, 5)
      .forEach((f) => expect(f.key).toMatch(/^id-\d+$/))
  })

  it('returns a fresh array on each call so callers cannot mutate shared state', () => {
    const first = attributeFields().fields
    first.push({ paramName: 'injected' })
    expect(byParam('injected')).toBeUndefined()
  })
})
