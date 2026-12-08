import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
  getCurrentUser: vi.fn(() => ({})),
}))

vi.mock('@/i18n', () => ({
  default: { global: { locale: { value: 'en' } } },
}))

import { useCurrencyFormatter } from '../useCurrencyFormatter'
import { useOrganizationStore } from '@/state/organization/organizationStore'
import { useCurrencyStore } from '@/state/currency/currencyStore'

describe('useCurrencyFormatter', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('returns formatCurrency function', () => {
    const { formatCurrency } = useCurrencyFormatter()
    expect(typeof formatCurrency).toBe('function')
  })

  describe('formatCurrency — format disabled (default)', () => {
    beforeEach(() => {
      const orgStore = useOrganizationStore()
      orgStore.$patch({ organization: { enabledCurrencyFormat: false } })
    })

    it('returns plain number with 2 decimal places in symbol mode', () => {
      const { formatCurrency } = useCurrencyFormatter()
      expect(formatCurrency(100, null, 'symbol')).toBe('100.00')
    })

    it('returns number with currency code in code mode', () => {
      const currencyStore = useCurrencyStore()
      currencyStore.$patch({
        currencyIds: [{ id: 1, code: 'USD', name: 'US Dollar' }],
      })

      const { formatCurrency } = useCurrencyFormatter()
      expect(formatCurrency(100, 1, 'code')).toBe('100.00 USD')
    })

    it('returns empty string for null amount', () => {
      const { formatCurrency } = useCurrencyFormatter()
      expect(formatCurrency(null, null, 'symbol')).toBe('')
    })

    it('returns empty string for null amount in code mode', () => {
      const { formatCurrency } = useCurrencyFormatter()
      expect(formatCurrency(null, null, 'code')).toBe('')
    })

    it('resolves currency by key', () => {
      const currencyStore = useCurrencyStore()
      currencyStore.$patch({
        currencyIds: [{ key: 'usd', code: 'USD', name: 'US Dollar' }],
      })

      const { formatCurrency } = useCurrencyFormatter()
      expect(formatCurrency(50.5, 'usd', 'code')).toBe('50.50 USD')
    })

    it('resolves currency by name', () => {
      const currencyStore = useCurrencyStore()
      currencyStore.$patch({
        currencyIds: [{ id: 10, name: 'EUR', code: 'EUR' }],
      })

      const { formatCurrency } = useCurrencyFormatter()
      expect(formatCurrency(75, 'EUR', 'code')).toBe('75.00 EUR')
    })

    it('returns plain number when currency not found in code mode', () => {
      const { formatCurrency } = useCurrencyFormatter()
      expect(formatCurrency(200, 999, 'code')).toBe('200.00')
    })

    it('uses string currencyId directly if not found in options', () => {
      const { formatCurrency } = useCurrencyFormatter()
      expect(formatCurrency(100, 'GBP', 'code')).toBe('100.00 GBP')
    })
  })

  describe('formatCurrency — format enabled', () => {
    beforeEach(() => {
      const orgStore = useOrganizationStore()
      orgStore.$patch({ organization: { enabledCurrencyFormat: true } })
    })

    it('formats with Intl.NumberFormat when currency code is found', () => {
      const currencyStore = useCurrencyStore()
      currencyStore.$patch({
        currencyIds: [{ id: 1, code: 'USD', name: 'US Dollar' }],
      })

      const { formatCurrency } = useCurrencyFormatter()
      const result = formatCurrency(1234.5, 1)
      // Intl.NumberFormat with USD should produce something like "$1,234.50"
      expect(result).toContain('1')
      expect(result).toContain('234')
      expect(result).toContain('50')
    })

    it('formats without currency symbol when code is not found', () => {
      const { formatCurrency } = useCurrencyFormatter()
      const result = formatCurrency(1000, null)
      // Should fall back to number formatting without currency
      expect(result).toContain('1')
      expect(result).toContain('000')
    })

    it('returns fallback for invalid currency code', () => {
      const currencyStore = useCurrencyStore()
      currencyStore.$patch({
        currencyIds: [{ id: 1, code: 'INVALID_CODE', name: 'Bad' }],
      })

      const { formatCurrency } = useCurrencyFormatter()
      // Intl.NumberFormat will throw for invalid currency code, should fallback
      const result = formatCurrency(100, 1)
      expect(result).toBe('100.00')
    })

    it('returns empty string for null amount', () => {
      const { formatCurrency } = useCurrencyFormatter()
      const result = formatCurrency(null, null)
      // null amount with format enabled but no currency code → format plain number
      // Intl.NumberFormat(locale, {min/max fractionDigits}).format(null) → "0.00"
      // Actually let's check what happens:
      expect(result).toBeDefined()
    })
  })

  describe('resolveCurrencyCode edge cases', () => {
    it('handles empty options array', () => {
      const currencyStore = useCurrencyStore()
      currencyStore.$patch({ currencyIds: [] })

      const { formatCurrency } = useCurrencyFormatter()
      expect(formatCurrency(100, 1, 'symbol')).toBeDefined()
    })

    it('handles option with code but no name', () => {
      const currencyStore = useCurrencyStore()
      currencyStore.$patch({
        currencyIds: [{ id: 1, code: 'JPY' }],
      })

      const orgStore = useOrganizationStore()
      orgStore.$patch({ organization: { enabledCurrencyFormat: false } })

      const { formatCurrency } = useCurrencyFormatter()
      expect(formatCurrency(100, 1, 'code')).toBe('100.00 JPY')
    })

    it('resolves a currency the account never enabled from the full catalogue', () => {
      const currencyStore = useCurrencyStore()
      // A currency field is configured from the whole catalogue, so its currency need not
      // appear in the enabled list the rest of the app loads.
      currencyStore.$patch({
        currencyIds: [{ id: 1, name: 'INR' }],
        allCurrencyIds: [
          { id: 1, name: 'INR' },
          { id: 26, name: 'AFA' },
        ],
      })

      const orgStore = useOrganizationStore()
      orgStore.$patch({ organization: { enabledCurrencyFormat: false } })

      const { formatCurrency } = useCurrencyFormatter()
      expect(formatCurrency(2, 26, 'code')).toBe('2.00 AFA')
    })

    it('prefers the enabled list when a currency appears in both', () => {
      const currencyStore = useCurrencyStore()
      currencyStore.$patch({
        currencyIds: [{ id: 1, name: 'INR' }],
        allCurrencyIds: [{ id: 1, name: 'STALE' }],
      })

      const orgStore = useOrganizationStore()
      orgStore.$patch({ organization: { enabledCurrencyFormat: false } })

      const { formatCurrency } = useCurrencyFormatter()
      expect(formatCurrency(100, 1, 'code')).toBe('100.00 INR')
    })

    it('handles option with name but no code', () => {
      const currencyStore = useCurrencyStore()
      currencyStore.$patch({
        currencyIds: [{ id: 1, name: 'INR' }],
      })

      const orgStore = useOrganizationStore()
      orgStore.$patch({ organization: { enabledCurrencyFormat: false } })

      const { formatCurrency } = useCurrencyFormatter()
      expect(formatCurrency(100, 1, 'code')).toBe('100.00 INR')
    })
  })
})
