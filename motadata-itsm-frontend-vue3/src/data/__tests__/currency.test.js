import { describe, it, expect } from 'vitest'
import { transformCurrency } from '@data/currency'

describe('currency.js', () => {
  it('maps all fields correctly', () => {
    expect(transformCurrency({ id: 1, name: 'USD', currencyFullName: 'US Dollar', enabled: true })).toEqual({
      id: 1,
      name: 'USD',
      text: 'USD',
      key: 1,
      currencyFullName: 'US Dollar',
      enabled: true,
    })
  })
})
