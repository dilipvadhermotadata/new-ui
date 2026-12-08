import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

const { searchProvidersApi, isLoggedIn } = vi.hoisted(() => ({
  searchProvidersApi: vi.fn(),
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchProvidersApi: (...a) => searchProvidersApi(...a),
}))
vi.mock('@utils/auth', () => ({
  isLoggedIn: (...a) => isLoggedIn(...a),
}))

import { useDigitalSignatureStore } from '../digitalSignatureStore.js'

describe('state/digital-signature/digitalSignatureStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    searchProvidersApi.mockResolvedValue({
      items: [
        { id: 1, name: 'Adobe Sign', provider: 'adobe' },
        { id: 2, name: 'DocuSign', provider: 'docusign' },
      ],
    })
  })

  it('initializes with empty providers state', () => {
    const store = useDigitalSignatureStore()
    expect(store.providers).toEqual([])
  })

  it('providerMap getter is empty initially', () => {
    const store = useDigitalSignatureStore()
    expect(store.providerMap).toEqual({})
  })

  it('providerOptions getter is [] initially', () => {
    const store = useDigitalSignatureStore()
    expect(store.providerOptions).toEqual([])
  })

  describe('fetchProviders', () => {
    it('calls searchProvidersApi(null, 1000, 0) and stores frozen items', async () => {
      const store = useDigitalSignatureStore()
      await store.fetchProviders()
      expect(searchProvidersApi).toHaveBeenCalledWith(null, 1000, 0)
      expect(store.providers).toHaveLength(2)
      expect(Object.isFrozen(store.providers)).toBe(true)
    })

    it('returns the providers array', async () => {
      const store = useDigitalSignatureStore()
      const result = await store.fetchProviders()
      expect(result).toBe(store.providers)
    })

    it('falls back to empty array when API returns no items key', async () => {
      searchProvidersApi.mockResolvedValueOnce({})
      const store = useDigitalSignatureStore()
      await store.fetchProviders()
      expect(store.providers).toEqual([])
    })
  })

  describe('init', () => {
    it('calls fetchProviders when isLoggedIn is true', async () => {
      const store = useDigitalSignatureStore()
      await store.init()
      expect(searchProvidersApi).toHaveBeenCalled()
    })

    it('does NOT call fetchProviders when isLoggedIn is false', async () => {
      isLoggedIn.mockReturnValue(false)
      const store = useDigitalSignatureStore()
      await store.init()
      expect(searchProvidersApi).not.toHaveBeenCalled()
    })
  })

  describe('providerMap (after fetch)', () => {
    it('keys providers by id', async () => {
      const store = useDigitalSignatureStore()
      await store.fetchProviders()
      expect(store.providerMap[1]).toMatchObject({ id: 1, name: 'Adobe Sign' })
      expect(store.providerMap[2]).toMatchObject({ id: 2, name: 'DocuSign' })
    })
  })

  describe('providerOptions (after fetch)', () => {
    it('maps each provider to a select-option shape', async () => {
      const store = useDigitalSignatureStore()
      await store.fetchProviders()
      expect(store.providerOptions[0]).toEqual({
        key: 1,
        id: 1,
        value: 1,
        text: 'Adobe Sign',
        label: 'Adobe Sign',
        provider: 'adobe',
      })
    })
  })

  describe('getProviderName', () => {
    it('returns the name for a known id', async () => {
      const store = useDigitalSignatureStore()
      await store.fetchProviders()
      expect(store.getProviderName(1)).toBe('Adobe Sign')
    })

    it('returns empty string for an unknown id', async () => {
      const store = useDigitalSignatureStore()
      await store.fetchProviders()
      expect(store.getProviderName(999)).toBe('')
    })

    it('returns empty string when providers list is empty', () => {
      const store = useDigitalSignatureStore()
      expect(store.getProviderName(1)).toBe('')
    })
  })

  describe('destroy', () => {
    it('clears the providers array', async () => {
      const store = useDigitalSignatureStore()
      await store.fetchProviders()
      expect(store.providers).toHaveLength(2)
      store.destroy()
      expect(store.providers).toEqual([])
    })
  })
})
