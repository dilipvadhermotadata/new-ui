import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import {
  depreciationDerivationOptions,
  depreciationMethodOptions,
  depreciationTypeOptions,
  salvageValueTypeOptions,
  costFactorOptions,
} from '../../helpers/depreciation'

describe('depreciation helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('depreciationDerivationOptions', () => {
    it('returns array with product_level, asset_level, do_not_deprecate', () => {
      const options = depreciationDerivationOptions()
      expect(Array.isArray(options)).toBe(true)
      const keys = options.map((o) => o.key)
      expect(keys).toContain('product_level')
      expect(keys).toContain('asset_level')
      expect(keys).toContain('do_not_deprecate')
    })

    it('each option has text, key, value', () => {
      depreciationDerivationOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
        expect(opt).toHaveProperty('value')
      })
    })
  })

  describe('depreciationMethodOptions', () => {
    it('returns none, straight_line, declining_balance, etc.', () => {
      const options = depreciationMethodOptions()
      const keys = options.map((o) => o.key)
      expect(keys).toContain('none')
      expect(keys).toContain('straight_line')
      expect(keys).toContain('declining_balance')
      expect(keys).toContain('sum_of_the_years_digit')
      expect(keys).toContain('double_declining_balance')
    })

    it('returns 5 options', () => {
      expect(depreciationMethodOptions().length).toBe(5)
    })
  })

  describe('depreciationTypeOptions', () => {
    it('returns useful_life and percentage', () => {
      const options = depreciationTypeOptions()
      const keys = options.map((o) => o.key)
      expect(keys).toContain('useful_life')
      expect(keys).toContain('percentage')
    })

    it('returns 2 options', () => {
      expect(depreciationTypeOptions().length).toBe(2)
    })
  })

  describe('salvageValueTypeOptions', () => {
    it('returns fixed_amount and percent_amount', () => {
      const options = salvageValueTypeOptions()
      const keys = options.map((o) => o.key)
      expect(keys).toContain('fixed_amount')
      expect(keys).toContain('percent_amount')
    })
  })

  describe('costFactorOptions', () => {
    it('returns purchase, operational, disposal, others, upgrade, repair', () => {
      const options = costFactorOptions()
      const keys = options.map((o) => o.key)
      expect(keys).toContain('purchase')
      expect(keys).toContain('operational')
      expect(keys).toContain('disposal')
      expect(keys).toContain('others')
      expect(keys).toContain('upgrade')
      expect(keys).toContain('repair')
    })

    it('returns 6 options', () => {
      expect(costFactorOptions().length).toBe(6)
    })
  })
})
