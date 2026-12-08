import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getUserSecurityApi: vi.fn().mockResolvedValue({}),
}))

import { useUserSecurityConfigStore } from '../userSecurityConfigStore'

describe('useUserSecurityConfigStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useUserSecurityConfigStore()
  })

  describe('initial state', () => {
    it('has empty config object', () => {
      expect(store.config).toEqual({})
    })
  })

  describe('getters', () => {
    it('lockUserAccount returns config value', () => {
      store.$patch({ config: { lockUserAccount: true } })
      expect(store.lockUserAccount).toBe(true)
    })

    it('loginAttempts returns config value', () => {
      store.$patch({ config: { loginAttempts: 5 } })
      expect(store.loginAttempts).toBe(5)
    })

    it('enableCaptcha returns config value', () => {
      store.$patch({ config: { enableCaptcha: true } })
      expect(store.enableCaptcha).toBe(true)
    })

    it('enabled2fa returns true when enabled2fa=true and type is two_factor', () => {
      store.$patch({
        config: { enabled2fa: true, twoFactorAuthenticationType: 'two_factor' },
      })
      expect(store.enabled2fa).toBe(true)
    })

    it('enabled2fa returns false when type is multi_factor', () => {
      store.$patch({
        config: { enabled2fa: true, twoFactorAuthenticationType: 'multi_factor' },
      })
      expect(store.enabled2fa).toBe(false)
    })

    it('enabledMfa returns true when enabled2fa=true and type is multi_factor', () => {
      store.$patch({
        config: { enabled2fa: true, twoFactorAuthenticationType: 'multi_factor' },
      })
      expect(store.enabledMfa).toBe(true)
    })

    it('enabledMfa returns false when type is two_factor', () => {
      store.$patch({
        config: { enabled2fa: true, twoFactorAuthenticationType: 'two_factor' },
      })
      expect(store.enabledMfa).toBe(false)
    })

    it('sessionIdleTimeOutUnit returns config value', () => {
      store.$patch({ config: { sessionIdleTimeOutUnit: 'minutes' } })
      expect(store.sessionIdleTimeOutUnit).toBe('minutes')
    })

    it('captchaType returns config value', () => {
      store.$patch({ config: { captchaType: 'recaptcha' } })
      expect(store.captchaType).toBe('recaptcha')
    })

    it('loginMethod returns config value', () => {
      store.$patch({ config: { loginMethod: 'email' } })
      expect(store.loginMethod).toBe('email')
    })

    it('all getters return undefined when config is empty', () => {
      expect(store.lockUserAccount).toBeUndefined()
      expect(store.loginAttempts).toBeUndefined()
      expect(store.enableCaptcha).toBeUndefined()
    })
  })

  describe('actions', () => {
    it('init calls fetch', async () => {
      const { getUserSecurityApi } = await import('../api.js')
      getUserSecurityApi.mockResolvedValueOnce({ lockUserAccount: true })
      await store.init()
      expect(getUserSecurityApi).toHaveBeenCalled()
    })

    it('fetch calls API and updates config', async () => {
      const { getUserSecurityApi } = await import('../api.js')
      const mockConfig = { lockUserAccount: true, loginAttempts: 3, enableCaptcha: false }
      getUserSecurityApi.mockResolvedValueOnce(mockConfig)
      await store.fetch()
      expect(store.config).toMatchObject(mockConfig)
    })

    it('fetch returns the fetched data', async () => {
      const { getUserSecurityApi } = await import('../api.js')
      const mockConfig = { lockUserAccount: false }
      getUserSecurityApi.mockResolvedValueOnce(mockConfig)
      const result = await store.fetch()
      expect(result).toEqual(mockConfig)
    })

    it('destroy clears config', () => {
      store.$patch({ config: { lockUserAccount: true, loginAttempts: 5 } })
      store.destroy()
      expect(store.config).toEqual({})
    })
  })
})
