import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getContractTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useContractTypeStore } from '../contractTypeStore.js'
import { getContractTypeApi } from '../api.js'

describe('useContractTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useContractTypeStore()
  })

  describe('initial state', () => {
    it('initializes with empty contractTypes array', () => {
      expect(store.contractTypes).toEqual([])
    })
  })

  describe('contractTypeOptions getter', () => {
    it('returns the contractTypes array', () => {
      store.contractTypes = [
        { key: 1, text: 'AMC', archived: false },
        { key: 2, text: 'Lease', archived: true },
      ]
      expect(store.contractTypeOptions).toEqual([
        { key: 1, text: 'AMC', archived: false },
        { key: 2, text: 'Lease', archived: true },
      ])
    })

    it('returns empty array when contractTypes is empty', () => {
      expect(store.contractTypeOptions).toEqual([])
    })
  })

  describe('fetch action', () => {
    it('calls getContractTypeApi with archived=true', async () => {
      await store.fetch()
      expect(getContractTypeApi).toHaveBeenCalledWith(true)
    })

    it('stores fetched contract types', async () => {
      getContractTypeApi.mockResolvedValueOnce([
        { key: 1, text: 'AMC', archived: false },
        { key: 2, text: 'Lease', archived: true },
      ])
      await store.fetch()
      expect(store.contractTypes).toHaveLength(2)
    })
  })

  describe('init action', () => {
    it('is defined and callable without error', async () => {
      await expect(store.init()).resolves.not.toThrow()
    })
  })

  describe('destroy action', () => {
    it('resets contractTypes to empty array', async () => {
      getContractTypeApi.mockResolvedValueOnce([
        { key: 1, text: 'AMC', archived: false },
      ])
      await store.fetch()
      expect(store.contractTypes).toHaveLength(1)
      store.destroy()
      expect(store.contractTypes).toEqual([])
    })
  })
})
