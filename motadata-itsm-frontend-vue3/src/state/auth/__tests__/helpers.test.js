import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Mock all transitive dependencies of authStore so it can be instantiated
vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => `enc_${v}`),
  getDecryptedPassword: vi.fn((v) => (v ? v.replace('enc_', '') : v)),
}))
vi.mock('@utils/fingerprint', () => ({
  generateFingerprint: vi.fn().mockResolvedValue('mock-fp'),
}))
vi.mock('@utils/dispatch-action-for-all-modules', () => ({
  default: vi.fn(),
}))
vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@src/i18n', () => ({
  default: { global: { locale: { value: 'en' } } },
  updateApplicationLocale: vi.fn(),
  setLanguageAttribute: vi.fn(),
  createI18n: vi.fn(),
}))
vi.mock('@utils/language-map', () => ({ LANGUAGE_MAP: { en: 'en' } }))
vi.mock('../api', () => ({
  loginApi: vi.fn().mockResolvedValue({ access_token: 'token' }),
  logoutApi: vi.fn().mockResolvedValue({}),
  getUserApi: vi.fn().mockResolvedValue({ id: 1, name: 'Admin' }),
  getClientIdApi: vi.fn().mockResolvedValue({ clientId: 'abc' }),
  getUserProfileApi: vi.fn().mockResolvedValue({ securityQuestions: [] }),
  updateUserProfileApi: vi.fn().mockResolvedValue({}),
  changePasswordApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@modules/auth/auth-api.js', () => ({
  forgotPasswordApi: vi.fn(),
  registerTenantApi: vi.fn(),
  registerApi: vi.fn(),
  validatePasswordResetTokenApi: vi.fn(),
  getEmailTwoFactorAuthApi: vi.fn(),
  validateTwoFactorAuthApi: vi.fn(),
  changePasswordForRequesteApi: vi.fn(),
  googleSSOLoginApi: vi.fn(),
  getEnrollMfaApi: vi.fn(),
}))
vi.mock('@modules/roles/roles-api', () => ({
  getRoleNamesApi: vi.fn(),
}))

import { useAuthComputed, useAuthMethods, useAuth } from '../helpers'
import { useAuthStore } from '../authStore'

describe('auth/helpers.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  // ─── useAuthComputed ───────────────────────────────────
  describe('useAuthComputed', () => {
    const expectedStateKeys = [
      'user',
      'token',
      'publicToken',
      'loginType',
      'twoFactorAuthToken',
      'samlRequest',
      'clientId',
      'isAuthenticated',
    ]

    const expectedGetterKeys = [
      'loggedIn',
      'accessToken',
      'publicAccessToken',
      'refreshToken',
      'isPortalLogin',
      'isTechnicianLogin',
      'isCxoUser',
      'isAdmin',
      'isTechnician',
      'isRequester',
      'userLanguage',
      'isRtl',
      'tokenExpired',
      'sessionValid',
    ]

    it('returns all expected state refs', () => {
      const computed = useAuthComputed()
      for (const key of expectedStateKeys) {
        expect(computed).toHaveProperty(key)
      }
    })

    it('returns all expected getter refs', () => {
      const computed = useAuthComputed()
      for (const key of expectedGetterKeys) {
        expect(computed).toHaveProperty(key)
      }
    })

    it('returned refs are reactive and track store state changes', () => {
      const store = useAuthStore()
      const { user } = useAuthComputed()

      // Initially null
      expect(user.value).toBeNull()

      // Mutate store directly
      store.$patch({ user: { id: 42, name: 'Test User' } })
      expect(user.value).toEqual({ id: 42, name: 'Test User' })
    })

    it('token ref tracks store token changes', () => {
      const store = useAuthStore()
      const { token } = useAuthComputed()

      expect(token.value).toBeNull()

      store.$patch({ token: { access_token: 'abc', expires_at: 9999999 } })
      expect(token.value).toEqual({ access_token: 'abc', expires_at: 9999999 })
    })
  })

  // ─── useAuthMethods ────────────────────────────────────
  describe('useAuthMethods', () => {
    const coreAuthMethods = ['init', 'login', 'logout', 'validate', 'fingerprint']
    const userMethods = ['getUser', 'refreshUser', 'setUser']
    const tokenMethods = ['setToken', 'setClientId']
    const loginTypeMethods = ['setLoginType', 'changeLoginType']
    const twoFactorMethods = [
      'setTwoFactorAuthToken',
      'clearTwoFactorAuthToken',
      'getEmailTwoFactorAuth',
      'validateTwoFactorAuth',
    ]
    const samlMethods = ['setSamlRequest', 'clearSamlRequest']
    const registrationMethods = ['register', 'registerTenant']
    const passwordMethods = [
      'forgotPassword',
      'changePassword',
      'changePasswordWithToken',
      'validatePasswordResetToken',
    ]
    const profileMethods = ['getUserProfile', 'updateUserProfile']
    const ssoMethods = ['googleSSOLogin']
    const mfaMethods = ['enrollMFA']
    const permissionMethods = ['hasPermission', 'hasRole']
    const testingMethods = ['testAuthHeaders']

    const allMethods = [
      ...coreAuthMethods,
      ...userMethods,
      ...tokenMethods,
      ...loginTypeMethods,
      ...twoFactorMethods,
      ...samlMethods,
      ...registrationMethods,
      ...passwordMethods,
      ...profileMethods,
      ...ssoMethods,
      ...mfaMethods,
      ...permissionMethods,
      ...testingMethods,
    ]

    it('returns all expected action methods as functions', () => {
      const methods = useAuthMethods()
      for (const key of allMethods) {
        expect(typeof methods[key]).toBe('function')
      }
    })

    it('returns bound functions for core authentication', () => {
      const methods = useAuthMethods()
      for (const key of coreAuthMethods) {
        expect(typeof methods[key]).toBe('function')
      }
    })

    it('returns bound functions for user management', () => {
      const methods = useAuthMethods()
      for (const key of userMethods) {
        expect(typeof methods[key]).toBe('function')
      }
    })

    it('returns bound functions for token management', () => {
      const methods = useAuthMethods()
      for (const key of tokenMethods) {
        expect(typeof methods[key]).toBe('function')
      }
    })

    it('returns bound functions for two-factor auth', () => {
      const methods = useAuthMethods()
      for (const key of twoFactorMethods) {
        expect(typeof methods[key]).toBe('function')
      }
    })

    it('returns bound functions for password management', () => {
      const methods = useAuthMethods()
      for (const key of passwordMethods) {
        expect(typeof methods[key]).toBe('function')
      }
    })

    it('returns bound functions for profile management', () => {
      const methods = useAuthMethods()
      for (const key of profileMethods) {
        expect(typeof methods[key]).toBe('function')
      }
    })

    it('setUser method actually mutates the store', () => {
      const store = useAuthStore()
      const { setUser } = useAuthMethods()

      setUser({ id: 99, name: 'Bound Test' })

      expect(store.user).toEqual({ id: 99, name: 'Bound Test' })
    })
  })

  // ─── useAuth ───────────────────────────────────────────
  describe('useAuth', () => {
    it('returns combined computed refs and action methods', () => {
      const auth = useAuth()

      // From useAuthComputed
      expect(auth).toHaveProperty('user')
      expect(auth).toHaveProperty('token')
      expect(auth).toHaveProperty('loggedIn')
      expect(auth).toHaveProperty('isPortalLogin')
      expect(auth).toHaveProperty('isAdmin')

      // From useAuthMethods
      expect(typeof auth.login).toBe('function')
      expect(typeof auth.logout).toBe('function')
      expect(typeof auth.getUser).toBe('function')
      expect(typeof auth.setToken).toBe('function')
      expect(typeof auth.changePassword).toBe('function')
    })

    it('computed refs are reactive through useAuth', () => {
      const auth = useAuth()
      const store = useAuthStore()

      // Reset user to null to ensure clean state
      store.$patch({ user: null })
      expect(auth.user.value).toBeNull()

      store.$patch({ user: { id: 7, name: 'Combined' } })
      expect(auth.user.value).toEqual({ id: 7, name: 'Combined' })
    })

    it('methods are callable through useAuth', () => {
      const store = useAuthStore()
      const auth = useAuth()

      auth.setUser({ id: 10, name: 'Via useAuth' })
      expect(store.user).toEqual({ id: 10, name: 'Via useAuth' })
    })
  })
})
