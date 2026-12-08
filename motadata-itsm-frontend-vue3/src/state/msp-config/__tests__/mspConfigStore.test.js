import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

const mockGetMspApi = vi.fn().mockResolvedValue({})

vi.mock('../api.js', () => ({
  getMspApi: (...args) => mockGetMspApi(...args),
}))

import { isLoggedIn } from '@utils/auth'
import { useMspConfigStore } from '../mspConfigStore.js'

describe('useMspConfigStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    mockGetMspApi.mockResolvedValue({})
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useMspConfigStore()
  })

  describe('initial state', () => {
    it('has config as empty object', () => {
      expect(store.config).toEqual({})
    })
  })

  describe('getters', () => {
    it('enableMsp returns undefined when not set', () => {
      expect(store.enableMsp).toBeUndefined()
    })

    it('enableMsp returns true when config.enableMsp is true', () => {
      store.$patch({ config: { enableMsp: true } })
      expect(store.enableMsp).toBe(true)
    })

    it('enableMsp returns false when config.enableMsp is false', () => {
      store.$patch({ config: { enableMsp: false } })
      expect(store.enableMsp).toBe(false)
    })
  })

  describe('init action', () => {
    it('calls fetch when user is logged in', async () => {
      mockGetMspApi.mockResolvedValueOnce({ enableMsp: true })
      await store.init()
      expect(mockGetMspApi).toHaveBeenCalled()
    })

    it('does not call fetch when user is not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      await store.init()
      expect(mockGetMspApi).not.toHaveBeenCalled()
    })
  })

  describe('fetch action', () => {
    it('calls getMspApi and updates config', async () => {
      const mockData = { enableMsp: true }
      mockGetMspApi.mockResolvedValueOnce(mockData)
      await store.fetch()
      expect(mockGetMspApi).toHaveBeenCalled()
      expect(store.config).toEqual(mockData)
    })

    it('returns the fetched data', async () => {
      const mockData = { enableMsp: false }
      mockGetMspApi.mockResolvedValueOnce(mockData)
      const result = await store.fetch()
      expect(result).toEqual(mockData)
    })

    it('updates enableMsp getter after fetch', async () => {
      mockGetMspApi.mockResolvedValueOnce({ enableMsp: true })
      await store.fetch()
      expect(store.enableMsp).toBe(true)
    })

    it('always calls API on fetch even when data exists (caching removed)', async () => {
      store.$patch({ config: { enableMsp: true } })
      mockGetMspApi.mockResolvedValueOnce({ enableMsp: true })
      await store.fetch()
      expect(mockGetMspApi).toHaveBeenCalled()
    })

    it('refetches when force is true even if data exists', async () => {
      store.$patch({ config: { enableMsp: true } })
      mockGetMspApi.mockResolvedValueOnce({ enableMsp: false })
      await store.fetch({ force: true })
      expect(mockGetMspApi).toHaveBeenCalled()
      expect(store.config.enableMsp).toBe(false)
    })
  })

  describe('destroy action', () => {
    it('resets config to empty object', () => {
      store.$patch({ config: { enableMsp: true } })
      store.destroy()
      expect(store.config).toEqual({})
    })
  })
})
