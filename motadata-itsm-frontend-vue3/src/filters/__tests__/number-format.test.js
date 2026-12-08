import { describe, it, expect } from 'vitest'
import kFormatter from '@src/filters/number-format'

describe('kFormatter (number-format)', () => {
  // ──────────────────────────────────────────────
  // No suffix (value < 1000, si[0])
  // ──────────────────────────────────────────────
  it('returns number as-is when less than 1000', () => {
    expect(kFormatter(500)).toBe('500')
  })

  it('handles zero', () => {
    expect(kFormatter(0)).toBe('0')
  })

  it('handles small numbers', () => {
    expect(kFormatter(1)).toBe('1')
    expect(kFormatter(99)).toBe('99')
  })

  // ──────────────────────────────────────────────
  // k suffix (1e3, si[1])
  // ──────────────────────────────────────────────
  it('formats thousands with k suffix', () => {
    expect(kFormatter(1500)).toBe('1.5k')
  })

  it('formats exact thousand', () => {
    expect(kFormatter(1000)).toBe('1k')
  })

  it('strips trailing zeros for k', () => {
    expect(kFormatter(2000)).toBe('2k')
    expect(kFormatter(10000)).toBe('10k')
  })

  // ──────────────────────────────────────────────
  // M suffix (1e6, si[2])
  // ──────────────────────────────────────────────
  it('formats millions with M suffix', () => {
    expect(kFormatter(1500000)).toBe('1.5M')
  })

  it('formats exact million', () => {
    expect(kFormatter(1000000)).toBe('1M')
  })

  // ──────────────────────────────────────────────
  // G suffix (1e9, si[3])
  // ──────────────────────────────────────────────
  it('formats billions with G suffix', () => {
    expect(kFormatter(2500000000)).toBe('2.5G')
  })

  it('formats exact billion', () => {
    expect(kFormatter(1000000000)).toBe('1G')
  })

  // ──────────────────────────────────────────────
  // T suffix (1e12, si[4])
  // ──────────────────────────────────────────────
  it('formats trillions with T suffix', () => {
    expect(kFormatter(1000000000000)).toBe('1T')
  })

  it('formats 2.5 trillion', () => {
    expect(kFormatter(2500000000000)).toBe('2.5T')
  })

  // ──────────────────────────────────────────────
  // P suffix (1e15, si[5])
  // ──────────────────────────────────────────────
  it('formats quadrillions with P suffix', () => {
    expect(kFormatter(1000000000000000)).toBe('1P')
  })

  it('formats 3.5 quadrillion with P suffix', () => {
    expect(kFormatter(3500000000000000)).toBe('3.5P')
  })

  // ──────────────────────────────────────────────
  // E suffix (1e18, si[6])
  // ──────────────────────────────────────────────
  it('formats quintillions with E suffix', () => {
    expect(kFormatter(1000000000000000000)).toBe('1E')
  })

  it('formats 2 quintillion with E suffix', () => {
    expect(kFormatter(2000000000000000000)).toBe('2E')
  })

  // ──────────────────────────────────────────────
  // Custom digits parameter
  // ──────────────────────────────────────────────
  it('respects digits=1', () => {
    expect(kFormatter(1234, 1)).toBe('1.2k')
  })

  it('respects digits=3', () => {
    expect(kFormatter(1234, 3)).toBe('1.234k')
  })

  it('respects digits=0', () => {
    expect(kFormatter(1500, 0)).toBe('2k')
  })

  // ──────────────────────────────────────────────
  // Trailing zero stripping via regex (line 11, 18)
  // ──────────────────────────────────────────────
  it('strips .0 from results', () => {
    expect(kFormatter(1000)).toBe('1k')
    // 1000 / 1000 = 1.00 → stripped to '1'
  })

  it('strips trailing zeros but keeps significant decimals', () => {
    expect(kFormatter(1100)).toBe('1.1k')
    // 1100 / 1000 = 1.10 → stripped to '1.1'
  })

  // ──────────────────────────────────────────────
  // Edge: values at exact boundary
  // ──────────────────────────────────────────────
  it('handles value exactly at 1e6 boundary', () => {
    expect(kFormatter(999999)).toBe('1000k')
    // 999999 >= 1e3 but < 1e6, so uses 'k' → 999999/1000 = 999.999... → rounds to 1000.00 → '1000k'
  })
})
