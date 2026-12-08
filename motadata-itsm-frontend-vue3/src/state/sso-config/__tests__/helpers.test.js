import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getSsoConfigApi: vi.fn().mockResolvedValue({}),
}))

import { useSsoConfigComputed, useSsoConfigMethods } from '../helpers.js'
import { useSsoConfigStore } from '../ssoConfigStore.js'

describe('SSO Config Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useSsoConfigComputed', () => {
    it('ssoConfig ref is reactive to store changes', () => {
      const store = useSsoConfigStore()
      const { ssoConfig } = useSsoConfigComputed()
      expect(ssoConfig.value).toEqual({})
      store.$patch({ ssoConfig: { ssoEnabled: true } })
      expect(ssoConfig.value).toEqual({ ssoEnabled: true })
    })

    it('ssoConfigOptions ref is reactive to store changes', () => {
      const store = useSsoConfigStore()
      const { ssoConfigOptions } = useSsoConfigComputed()
      expect(ssoConfigOptions.value).toEqual({})
      store.$patch({ ssoConfig: { ssoEnabled: true, ssoType: 'saml' } })
      expect(ssoConfigOptions.value).toEqual({ ssoEnabled: true, ssoType: 'saml' })
    })

    it('exposes ssoConfig and ssoConfigOptions properties', () => {
      const computed = useSsoConfigComputed()
      expect(computed).toHaveProperty('ssoConfig')
      expect(computed).toHaveProperty('ssoConfigOptions')
    })
  })

  describe('useSsoConfigMethods', () => {
    it('exposes fetchSsoConfig function', () => {
      const methods = useSsoConfigMethods()
      expect(typeof methods.fetchSsoConfig).toBe('function')
    })

    it('exposes destroySsoConfig function', () => {
      const methods = useSsoConfigMethods()
      expect(typeof methods.destroySsoConfig).toBe('function')
    })

    it('exposes initSsoConfig function', () => {
      const methods = useSsoConfigMethods()
      expect(typeof methods.initSsoConfig).toBe('function')
    })

    it('destroySsoConfig resets the store', () => {
      const store = useSsoConfigStore()
      store.$patch({ ssoConfig: { ssoEnabled: true } })
      const { destroySsoConfig } = useSsoConfigMethods()
      destroySsoConfig()
      expect(store.ssoConfig).toEqual({})
    })

    it('fetchSsoConfig calls getSsoConfigApi', async () => {
      const { getSsoConfigApi } = await import('../api.js')
      getSsoConfigApi.mockResolvedValueOnce({ ssoEnabled: false })
      const { fetchSsoConfig } = useSsoConfigMethods()
      await fetchSsoConfig()
      expect(getSsoConfigApi).toHaveBeenCalled()
    })

    it('fetchSsoConfig updates the store', async () => {
      const { getSsoConfigApi } = await import('../api.js')
      getSsoConfigApi.mockResolvedValueOnce({ ssoEnabled: true })
      const store = useSsoConfigStore()
      const { fetchSsoConfig } = useSsoConfigMethods()
      await fetchSsoConfig()
      expect(store.ssoConfig).toEqual({ ssoEnabled: true })
    })
  })
})
