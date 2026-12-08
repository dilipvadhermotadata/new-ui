import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const mockGetSsoConfigApi = vi.fn().mockResolvedValue({})

vi.mock('../api.js', () => ({
  getSsoConfigApi: (...args) => mockGetSsoConfigApi(...args),
}))

import { useSsoConfigStore } from '../ssoConfigStore.js'

describe('useSsoConfigStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSsoConfigApi.mockResolvedValue({})
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useSsoConfigStore()
  })

  describe('initial state', () => {
    it('has ssoConfig as empty object', () => {
      expect(store.ssoConfig).toEqual({})
    })
  })

  describe('getters', () => {
    it('ssoConfigOptions returns the ssoConfig state', () => {
      store.$patch({ ssoConfig: { ssoEnabled: true } })
      expect(store.ssoConfigOptions).toEqual({ ssoEnabled: true })
    })

    it('ssoConfigOptions returns empty object by default', () => {
      expect(store.ssoConfigOptions).toEqual({})
    })
  })

  describe('init action', () => {
    it('calls fetch on init', async () => {
      mockGetSsoConfigApi.mockResolvedValueOnce({ ssoEnabled: false })
      await store.init()
      expect(mockGetSsoConfigApi).toHaveBeenCalled()
    })
  })

  describe('fetch action', () => {
    it('calls getSsoConfigApi with usePublic=true', async () => {
      mockGetSsoConfigApi.mockResolvedValueOnce({ ssoEnabled: true })
      await store.fetch()
      expect(mockGetSsoConfigApi).toHaveBeenCalledWith(true)
    })

    it('updates ssoConfig state with fetched data', async () => {
      const mockData = { ssoEnabled: true, ssoType: 'saml' }
      mockGetSsoConfigApi.mockResolvedValueOnce(mockData)
      await store.fetch()
      expect(store.ssoConfig).toEqual(mockData)
    })

    it('returns the fetched data', async () => {
      const mockData = { ssoEnabled: false }
      mockGetSsoConfigApi.mockResolvedValueOnce(mockData)
      const result = await store.fetch()
      expect(result).toEqual(mockData)
    })

    it('freezes the stored ssoConfig', async () => {
      const mockData = { ssoEnabled: true }
      mockGetSsoConfigApi.mockResolvedValueOnce(mockData)
      await store.fetch()
      expect(Object.isFrozen(store.ssoConfig)).toBe(true)
    })

    it('always calls API on fetch even when data exists (caching removed)', async () => {
      store.$patch({ ssoConfig: { ssoEnabled: true } })
      mockGetSsoConfigApi.mockResolvedValueOnce({ ssoEnabled: true })
      await store.fetch()
      expect(mockGetSsoConfigApi).toHaveBeenCalled()
    })

    it('replaces previous data when force is true', async () => {
      store.$patch({ ssoConfig: { ssoEnabled: true } })
      const newData = { ssoEnabled: false, ssoType: 'oauth' }
      mockGetSsoConfigApi.mockResolvedValueOnce(newData)
      await store.fetch({ force: true })
      expect(store.ssoConfig).toEqual(newData)
    })
  })

  describe('destroy action', () => {
    it('resets ssoConfig to empty object', () => {
      store.$patch({ ssoConfig: { ssoEnabled: true } })
      store.destroy()
      expect(store.ssoConfig).toEqual({})
    })
  })
})
