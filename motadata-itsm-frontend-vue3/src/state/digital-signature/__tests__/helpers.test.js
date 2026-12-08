import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

const { searchProvidersApi, isLoggedIn } = vi.hoisted(() => ({
  searchProvidersApi: vi.fn().mockResolvedValue({ items: [{ id: 1, name: 'A', provider: 'p' }] }),
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchProvidersApi: (...a) => searchProvidersApi(...a),
}))
vi.mock('@utils/auth', () => ({
  isLoggedIn: (...a) => isLoggedIn(...a),
}))

import {
  useDigitalSignatureComputed,
  useDigitalSignatureMethods,
  useDigitalSignatureStore,
} from '../helpers.js'

describe('state/digital-signature/helpers', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('useDigitalSignatureComputed', () => {
    it('exposes providers / providerMap / providerOptions as refs', () => {
      const { providers, providerMap, providerOptions } = useDigitalSignatureComputed()
      expect(providers).toBeDefined()
      expect(providers.value).toEqual([])
      expect(providerMap.value).toEqual({})
      expect(providerOptions.value).toEqual([])
    })

    it('refs reflect store state changes', async () => {
      const { providers } = useDigitalSignatureComputed()
      const store = useDigitalSignatureStore()
      await store.fetchProviders()
      expect(providers.value).toHaveLength(1)
    })
  })

  describe('useDigitalSignatureMethods', () => {
    it('exposes fetchProviders / getProviderName / destroyDigitalSignature / initDigitalSignature', () => {
      const m = useDigitalSignatureMethods()
      expect(typeof m.fetchProviders).toBe('function')
      expect(typeof m.getProviderName).toBe('function')
      expect(typeof m.destroyDigitalSignature).toBe('function')
      expect(typeof m.initDigitalSignature).toBe('function')
    })

    it('fetchProviders proxies to the store fetch', async () => {
      const { fetchProviders } = useDigitalSignatureMethods()
      await fetchProviders()
      expect(searchProvidersApi).toHaveBeenCalled()
    })

    it('initDigitalSignature proxies to the store init', async () => {
      const { initDigitalSignature } = useDigitalSignatureMethods()
      await initDigitalSignature()
      expect(searchProvidersApi).toHaveBeenCalled()
    })

    it('destroyDigitalSignature proxies to store.destroy and clears providers', async () => {
      const { fetchProviders, destroyDigitalSignature } = useDigitalSignatureMethods()
      await fetchProviders()
      const store = useDigitalSignatureStore()
      expect(store.providers).toHaveLength(1)
      destroyDigitalSignature()
      expect(store.providers).toEqual([])
    })

    it('getProviderName proxies to the store action', async () => {
      const { fetchProviders, getProviderName } = useDigitalSignatureMethods()
      await fetchProviders()
      expect(getProviderName(1)).toBe('A')
    })
  })

  describe('useDigitalSignatureStore re-export', () => {
    it('returns a store instance', () => {
      const store = useDigitalSignatureStore()
      expect(store).toBeDefined()
      expect(typeof store.fetchProviders).toBe('function')
    })
  })
})
