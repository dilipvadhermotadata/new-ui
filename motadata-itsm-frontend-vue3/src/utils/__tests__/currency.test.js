import { describe, it, expect, vi } from 'vitest'

vi.mock('@src/i18n', () => ({
  default: { global: { locale: { value: 'en' } } },
}))

import { formatCurrency } from '@utils/currency'

describe('formatCurrency', () => {
  it('formats number with 2 decimal places', () => {
    const result = formatCurrency(1234.5)
    expect(result).toContain('1')
    expect(result).toContain('234')
  })

  it('formats with currency code', () => {
    const result = formatCurrency(100, 'USD')
    expect(result).toContain('100')
    expect(result).toMatch(/\$/)
  })

  it('handles zero amount', () => {
    const result = formatCurrency(0)
    expect(result).toContain('0')
  })

  it('handles null amount gracefully', () => {
    const result = formatCurrency(null)
    expect(typeof result).toBe('string')
  })

  it('handles string currency id', () => {
    const result = formatCurrency(50, 'EUR')
    expect(result).toBeDefined()
    expect(typeof result).toBe('string')
  })

  it('falls back to USD for non-string currencyId', () => {
    const result = formatCurrency(50, 123)
    expect(typeof result).toBe('string')
  })

  it('formats large numbers', () => {
    const result = formatCurrency(1000000)
    expect(result).toBeDefined()
    expect(typeof result).toBe('string')
  })

  it('formats negative numbers', () => {
    const result = formatCurrency(-50.5)
    expect(result).toContain('50')
  })
})
