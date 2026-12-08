/**
 * Test type: Unit
 * Covers: modules/asset/helpers/stock-level.js — mirrors the server's low-stock rule
 */
import { describe, it, expect } from 'vitest'
import { stockLevel, stockLevelOf } from '../stock-level'

describe('stockLevel', () => {
  it('is unknown until availability loads, and out at zero', () => {
    expect(stockLevel({ available: undefined })).toBeNull()
    expect(stockLevel({ available: 0, minQuantity: 5 })).toBe('out')
  })

  it('stays in stock when no threshold is configured', () => {
    expect(stockLevel({ available: 3, total: 700, minQuantity: 0 })).toBe('in')
  })

  it('compares units directly against a unit threshold', () => {
    expect(stockLevel({ available: 6, minQuantity: 10, minQuantityType: 'unit' })).toBe('low')
    expect(stockLevel({ available: 11, minQuantity: 10, minQuantityType: 'unit' })).toBe('in')
  })

  // 3 of 700 is 0.43% → rounds to 0, which is at or under any percentage threshold.
  it('compares the rounded share of total stock against a percentage threshold', () => {
    const pct = (available, minQuantity) =>
      stockLevel({ available, total: 700, minQuantity, minQuantityType: 'percentage' })
    expect(pct(3, 1)).toBe('low')
    expect(pct(70, 10)).toBe('low')
    expect(pct(77, 10)).toBe('in')
  })

  it('reads the same fields off an asset record', () => {
    expect(
      stockLevelOf({
        availableQuantity: 3,
        totalQuantity: 700,
        minQuantity: 5,
        minQuantityType: 'percentage',
      })
    ).toBe('low')
  })
})
