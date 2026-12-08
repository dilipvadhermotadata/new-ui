import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  fetchCurrencyApi: vi.fn().mockResolvedValue([]),
  fetchAllCurrencyApi: vi.fn().mockResolvedValue([]),
}))

import { useCurrencyComputed, useCurrencyMethods } from '../helpers'
import { useCurrencyStore } from '../currencyStore'

describe('Currency Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useCurrencyComputed', () => {
    it('returns reactive currencyIds ref', () => {
      const store = useCurrencyStore()
      const { currencyIds } = useCurrencyComputed()
      expect(currencyIds.value).toEqual([])
      store.$patch({ currencyIds: [{ id: 1 }] })
      expect(currencyIds.value).toHaveLength(1)
    })

    it('returns reactive allCurrencyIdOptions getter ref', () => {
      const store = useCurrencyStore()
      const { allCurrencyIdOptions } = useCurrencyComputed()
      expect(allCurrencyIdOptions.value).toEqual([])
      store.$patch({ allCurrencyIds: [{ id: 1, name: 'ADP' }] })
      expect(allCurrencyIdOptions.value).toHaveLength(1)
    })

    it('returns reactive currencyIdOptions getter ref', () => {
      const store = useCurrencyStore()
      const { currencyIdOptions } = useCurrencyComputed()
      expect(currencyIdOptions.value).toEqual([])
      store.$patch({ currencyIds: [{ id: 1, name: 'USD' }] })
      expect(currencyIdOptions.value).toHaveLength(1)
    })
  })

  describe('useCurrencyMethods', () => {
    it('exposes fetchCurrency function', () => {
      const { fetchCurrency } = useCurrencyMethods()
      expect(typeof fetchCurrency).toBe('function')
    })

    it('exposes fetchAllCurrency function', () => {
      const { fetchAllCurrency } = useCurrencyMethods()
      expect(typeof fetchAllCurrency).toBe('function')
    })

    it('exposes destroyCurrency function', () => {
      const { destroyCurrency } = useCurrencyMethods()
      expect(typeof destroyCurrency).toBe('function')
    })

    it('destroyCurrency clears the store', () => {
      const store = useCurrencyStore()
      store.$patch({ currencyIds: [{ id: 1 }] })
      const { destroyCurrency } = useCurrencyMethods()
      destroyCurrency()
      expect(store.currencyIds).toEqual([])
    })
  })
})
