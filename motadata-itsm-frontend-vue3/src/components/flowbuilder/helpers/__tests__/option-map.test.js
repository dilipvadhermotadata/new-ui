import { describe, it, expect, vi } from 'vitest'

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', SERVICE_CATALOG: 'service_catalog', APPROVER: 'approver' },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (k) => k,
}))

import { dateInputTypeOptions, refChoiceTypeOptions, refChoiceTypeMap, moduleNameOptions, moduleNameSearchOptions } from '../option-map'

describe('flowbuilder/helpers/option-map', () => {
  it('dateInputTypeOptions returns 2 options', () => {
    const opts = dateInputTypeOptions()
    expect(opts).toHaveLength(2)
    expect(opts[0].key).toBe('date_time')
    expect(opts[1].key).toBe('date')
  })

  it('refChoiceTypeOptions returns array with expected entries', () => {
    const opts = refChoiceTypeOptions()
    expect(opts.length).toBeGreaterThan(5)
    const keys = opts.map((o) => o.key)
    expect(keys).toContain('status')
    expect(keys).toContain('priority')
    expect(keys).toContain('requester')
  })

  it('refChoiceTypeMap has correct mappings', () => {
    expect(refChoiceTypeMap.status).toBe('status')
    expect(refChoiceTypeMap.dropdownField).toBe('dropdown')
    expect(refChoiceTypeMap.radioButtonField).toBe('dropdown')
  })

  it('moduleNameOptions returns array', () => {
    const opts = moduleNameOptions()
    expect(Array.isArray(opts)).toBe(true)
    expect(opts.length).toBe(2)
  })

  it('moduleNameSearchOptions returns 3 entries', () => {
    const opts = moduleNameSearchOptions()
    expect(opts).toHaveLength(3)
  })
})
