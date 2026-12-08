import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getCITypeApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('../../license', () => ({
  useLicenseStore: vi.fn(() => ({
    availableModules: ['cmdb'],
  })),
}))

vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
  },
}))

import { useCiTypeStore } from '../ciTypeStore.js'
import { getCITypeApi } from '../api.js'

describe('useCiTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useCiTypeStore()
  })

  describe('initial state', () => {
    it('initializes with empty ciTypes array', () => {
      expect(store.ciTypes).toEqual([])
    })
  })

  describe('fetch action', () => {
    it('calls getCITypeApi when CMDB module is available', async () => {
      await store.fetch()
      expect(getCITypeApi).toHaveBeenCalledTimes(1)
    })

    it('does not call getCITypeApi when CMDB module is not available', async () => {
      const { useLicenseStore } = await import('../../license')
      useLicenseStore.mockReturnValueOnce({ availableModules: [] })
      await store.fetch()
      expect(getCITypeApi).not.toHaveBeenCalled()
    })

    it('stores fetched CI types', async () => {
      getCITypeApi.mockResolvedValueOnce([
        { id: 1, name: 'Server' },
        { id: 2, name: 'Workstation' },
      ])
      await store.fetch()
      expect(store.ciTypes).toHaveLength(2)
    })

    it('skips fetch when data already exists and force is not set', async () => {
      store.$patch({ ciTypes: [{ id: 1, name: 'Server' }] })
      await store.fetch()
      expect(getCITypeApi).not.toHaveBeenCalled()
    })

    it('refetches when force is true even if data exists', async () => {
      store.$patch({ ciTypes: [{ id: 1, name: 'Server' }] })
      getCITypeApi.mockResolvedValueOnce([{ id: 2, name: 'Updated' }])
      await store.fetch({ force: true })
      expect(getCITypeApi).toHaveBeenCalled()
      expect(store.ciTypes).toHaveLength(1)
      expect(store.ciTypes[0].name).toBe('Updated')
    })
  })

  describe('init action', () => {
    it('calls fetch when user is logged in', async () => {
      const fetchSpy = vi.spyOn(store, 'fetch')
      await store.init()
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })

    it('does not call fetch when user is not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      const fetchSpy = vi.spyOn(store, 'fetch')
      await store.init()
      expect(fetchSpy).not.toHaveBeenCalled()
    })
  })

  describe('destroy action', () => {
    it('resets ciTypes to empty array', async () => {
      getCITypeApi.mockResolvedValueOnce([
        { id: 1, name: 'Server' },
      ])
      await store.fetch()
      expect(store.ciTypes).toHaveLength(1)
      store.destroy()
      expect(store.ciTypes).toEqual([])
    })
  })
})
