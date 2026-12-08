import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import hertz from '@src/filters/hertz'

describe('hertz filter', () => {
  // ──────────────────────────────────────────────
  // GHz conversion (default, line 9-10)
  // ──────────────────────────────────────────────
  it('converts to GHz by default', () => {
    const result = hertz(2500000000)
    expect(result).toBe('2.50 ghz')
  })

  it('converts 1 GHz correctly', () => {
    const result = hertz(1000000000)
    expect(result).toBe('1.00 ghz')
  })

  // ──────────────────────────────────────────────
  // MHz conversion (line 12-13)
  // ──────────────────────────────────────────────
  it('converts to MHz when specified', () => {
    const result = hertz(2400000000, 'mhz')
    expect(result).toBe('2400.00 mhz')
  })

  it('converts small MHz values', () => {
    const result = hertz(1000000, 'mhz')
    expect(result).toBe('1.00 mhz')
  })

  // ──────────────────────────────────────────────
  // Unknown unit — falls through to '---' (line 16)
  // ──────────────────────────────────────────────
  it('returns --- for unknown unit like khz', () => {
    const result = hertz(5000, 'khz')
    expect(result).toBe('---')
  })

  it('returns --- for unknown unit like hz', () => {
    const result = hertz(5000, 'hz')
    expect(result).toBe('---')
  })

  // ──────────────────────────────────────────────
  // Falsy / invalid values → '---' (line 7, 16)
  // ──────────────────────────────────────────────
  it('returns --- for zero', () => {
    expect(hertz(0)).toBe('---')
  })

  it('returns --- for null', () => {
    expect(hertz(null)).toBe('---')
  })

  it('returns --- for undefined', () => {
    expect(hertz(undefined)).toBe('---')
  })

  it('returns --- for NaN string', () => {
    expect(hertz('not a number')).toBe('---')
  })

  it('returns --- for empty string', () => {
    expect(hertz('')).toBe('---')
  })

  // ──────────────────────────────────────────────
  // String numeric values (parseFloat handles them)
  // ──────────────────────────────────────────────
  it('handles string numbers', () => {
    const result = hertz('3000000000')
    expect(result).toBe('3.00 ghz')
  })

  it('handles float string numbers', () => {
    const result = hertz('2500000000.5')
    expect(result).toBe('2.50 ghz')
  })

  // ──────────────────────────────────────────────
  // Decimal precision
  // ──────────────────────────────────────────────
  it('shows two decimal places', () => {
    const result = hertz(1500000000) // 1.5 GHz
    expect(result).toBe('1.50 ghz')
  })

  // ──────────────────────────────────────────────
  // Negative values
  // ──────────────────────────────────────────────
  it('handles negative values for ghz', () => {
    const result = hertz(-2500000000)
    expect(result).toBe('-2.50 ghz')
  })

  it('handles negative values for mhz', () => {
    const result = hertz(-1000000, 'mhz')
    expect(result).toBe('-1.00 mhz')
  })

  // ──────────────────────────────────────────────
  // Very small values
  // ──────────────────────────────────────────────
  it('handles very small ghz values', () => {
    const result = hertz(1)
    expect(result).toBe('0.00 ghz')
  })

  it('handles very small mhz values', () => {
    const result = hertz(1, 'mhz')
    expect(result).toBe('0.00 mhz')
  })
})
