import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import {
  depreciationDerivationOptions,
  depreciationMethodOptions,
  depreciationTypeOptions,
  salvageValueTypeOptions,
  costFactorOptions,
} from '../depreciation'

describe('asset-management/helpers/depreciation', () => {
  const assertOptions = (fn, expectedLength) => {
    const result = fn()
    expect(Array.isArray(result)).toBe(true)
    if (expectedLength !== undefined) expect(result).toHaveLength(expectedLength)
    result.forEach((opt) => {
      expect(opt).toHaveProperty('text')
      expect(opt).toHaveProperty('key')
      expect(opt).toHaveProperty('value')
    })
  }

  it('depreciationDerivationOptions returns 3 items', () => assertOptions(depreciationDerivationOptions, 3))
  it('depreciationMethodOptions returns 5 items', () => assertOptions(depreciationMethodOptions, 5))
  it('depreciationTypeOptions returns items', () => assertOptions(depreciationTypeOptions))
  it('salvageValueTypeOptions returns items', () => assertOptions(salvageValueTypeOptions))
  it('costFactorOptions returns items', () => assertOptions(costFactorOptions))

  it('depreciationDerivationOptions includes product_level key', () => {
    const result = depreciationDerivationOptions()
    expect(result.some((o) => o.key === 'product_level')).toBe(true)
  })

  it('depreciationDerivationOptions includes do_not_deprecate key', () => {
    const result = depreciationDerivationOptions()
    expect(result.some((o) => o.key === 'do_not_deprecate')).toBe(true)
  })

  it('depreciationMethodOptions includes straight_line key', () => {
    const result = depreciationMethodOptions()
    expect(result.some((o) => o.key === 'straight_line')).toBe(true)
  })

  it('depreciationMethodOptions includes declining_balance key', () => {
    const result = depreciationMethodOptions()
    expect(result.some((o) => o.key === 'declining_balance')).toBe(true)
  })
})
