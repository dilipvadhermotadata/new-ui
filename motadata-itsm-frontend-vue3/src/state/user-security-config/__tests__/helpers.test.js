import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getUserSecurityApi: vi.fn().mockResolvedValue({}),
}))

import { useUserSecurityConfigComputed, useUserSecurityConfigMethods } from '../helpers'
import { useUserSecurityConfigStore } from '../userSecurityConfigStore'

describe('User Security Config Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useUserSecurityConfigComputed', () => {
    it('returns enabled2fa ref', () => {
      const { enabled2fa } = useUserSecurityConfigComputed()
      expect(enabled2fa.value).toBeUndefined()
    })

    it('enabled2fa updates reactively', () => {
      const store = useUserSecurityConfigStore()
      const { enabled2fa } = useUserSecurityConfigComputed()
      store.$patch({ config: { enabled2fa: true, twoFactorAuthenticationType: 'two_factor' } })
      expect(enabled2fa.value).toBe(true)
    })

    it('returns enableCaptcha ref', () => {
      const { enableCaptcha } = useUserSecurityConfigComputed()
      expect(enableCaptcha.value).toBeUndefined()
    })

    it('returns loginMethod ref', () => {
      const { loginMethod } = useUserSecurityConfigComputed()
      expect(loginMethod.value).toBeUndefined()
    })

    it('loginMethod updates reactively', () => {
      const store = useUserSecurityConfigStore()
      const { loginMethod } = useUserSecurityConfigComputed()
      store.$patch({ config: { loginMethod: 'sso' } })
      expect(loginMethod.value).toBe('sso')
    })
  })

  describe('useUserSecurityConfigMethods', () => {
    it('exposes fetchUserSecurityConfigs function', () => {
      const { fetchUserSecurityConfigs } = useUserSecurityConfigMethods()
      expect(typeof fetchUserSecurityConfigs).toBe('function')
    })

    it('exposes initUserSecurityConfig function', () => {
      const { initUserSecurityConfig } = useUserSecurityConfigMethods()
      expect(typeof initUserSecurityConfig).toBe('function')
    })

    it('exposes destroyUserSecurityConfig function', () => {
      const { destroyUserSecurityConfig } = useUserSecurityConfigMethods()
      expect(typeof destroyUserSecurityConfig).toBe('function')
    })

    it('destroyUserSecurityConfig clears the store', () => {
      const store = useUserSecurityConfigStore()
      store.$patch({ config: { lockUserAccount: true } })
      const { destroyUserSecurityConfig } = useUserSecurityConfigMethods()
      destroyUserSecurityConfig()
      expect(store.config).toEqual({})
    })
  })
})
