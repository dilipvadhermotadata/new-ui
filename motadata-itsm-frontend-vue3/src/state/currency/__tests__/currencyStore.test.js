import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  fetchCurrencyApi: vi.fn().mockResolvedValue([]),
  fetchAllCurrencyApi: vi.fn().mockResolvedValue([]),
}))

import { useCurrencyStore } from '../currencyStore'

describe('useCurrencyStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useCurrencyStore()
  })

  describe('initial state', () => {
    it('has empty currencyIds array', () => {
      expect(store.currencyIds).toEqual([])
    })
  })

  describe('getters', () => {
    it('currencyIdOptions returns currencyIds directly', () => {
      const items = [
        { id: 1, name: 'USD' },
        { id: 2, name: 'EUR' },
      ]
      store.$patch({ currencyIds: items })
      expect(store.currencyIdOptions).toEqual(items)
    })

    it('currencyIdOptions returns empty array when no currencies', () => {
      expect(store.currencyIdOptions).toEqual([])
    })

    it('allCurrencyIdOptions returns allCurrencyIds directly', () => {
      const items = [{ id: 26, name: 'AFA' }]
      store.$patch({ allCurrencyIds: items })
      expect(store.allCurrencyIdOptions).toEqual(items)
    })
  })

  describe('actions', () => {
    it('init fetches when logged in', async () => {
      const { fetchCurrencyApi } = await import('../api.js')
      fetchCurrencyApi.mockResolvedValueOnce([{ id: 1 }])
      await store.init()
      expect(fetchCurrencyApi).toHaveBeenCalled()
    })

    it('init skips fetch when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      const { fetchCurrencyApi } = await import('../api.js')
      await store.init()
      expect(fetchCurrencyApi).not.toHaveBeenCalled()
    })

    it('fetch calls API and updates currencyIds', async () => {
      const { fetchCurrencyApi } = await import('../api.js')
      fetchCurrencyApi.mockResolvedValueOnce([
        { id: 1, name: 'USD' },
        { id: 2, name: 'EUR' },
      ])
      await store.fetch()
      expect(store.currencyIds).toHaveLength(2)
    })

    it('fetch skips when data already exists and force is not set', async () => {
      const { fetchCurrencyApi } = await import('../api.js')
      store.$patch({ currencyIds: [{ id: 1, name: 'USD' }] })
      await store.fetch()
      expect(fetchCurrencyApi).not.toHaveBeenCalled()
    })

    it('fetch replaces data when force is true', async () => {
      const { fetchCurrencyApi } = await import('../api.js')
      store.$patch({ currencyIds: [{ id: 1, name: 'USD' }] })
      fetchCurrencyApi.mockResolvedValueOnce([{ id: 2, name: 'EUR' }])
      await store.fetch({ force: true })
      expect(store.currencyIds).toHaveLength(1)
      expect(store.currencyIds[0].name).toBe('EUR')
    })

    it('fetchAll calls the full-catalogue API and updates allCurrencyIds', async () => {
      const { fetchAllCurrencyApi } = await import('../api.js')
      fetchAllCurrencyApi.mockResolvedValueOnce([
        { id: 1, name: 'USD' },
        { id: 2, name: 'ADP' },
      ])
      await store.fetchAll()
      expect(store.allCurrencyIds).toHaveLength(2)
      expect(store.allCurrencyIdOptions).toHaveLength(2)
    })

    it('fetchAll is cached so several currency fields share one request', async () => {
      const { fetchAllCurrencyApi } = await import('../api.js')
      store.$patch({ allCurrencyIds: [{ id: 1, name: 'USD' }] })
      await store.fetchAll()
      expect(fetchAllCurrencyApi).not.toHaveBeenCalled()
    })

    it('fetchAll refetches when force is true', async () => {
      const { fetchAllCurrencyApi } = await import('../api.js')
      store.$patch({ allCurrencyIds: [{ id: 1, name: 'USD' }] })
      fetchAllCurrencyApi.mockResolvedValueOnce([{ id: 2, name: 'ADP' }])
      await store.fetchAll({ force: true })
      expect(store.allCurrencyIds[0].name).toBe('ADP')
    })

    it('collapses the burst a column of currency cells makes into one request', async () => {
      const { fetchCurrencyApi, fetchAllCurrencyApi } = await import('../api.js')
      // Cache is still empty on every one of these — only an in-flight guard can dedupe them.
      await Promise.all([store.fetch(), store.fetch(), store.fetch()])
      await Promise.all([store.fetchAll(), store.fetchAll(), store.fetchAll()])
      expect(fetchCurrencyApi).toHaveBeenCalledTimes(1)
      expect(fetchAllCurrencyApi).toHaveBeenCalledTimes(1)
    })

    it('destroy clears both currency lists', () => {
      store.$patch({ currencyIds: [{ id: 1 }], allCurrencyIds: [{ id: 2 }] })
      store.destroy()
      expect(store.currencyIds).toEqual([])
      expect(store.allCurrencyIds).toEqual([])
    })
  })
})
