// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Mock transitive dependencies of authStore
vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
  getDecryptedPassword: vi.fn((val) => (val ? val.replace('enc_', '') : val)),
}))
vi.mock('@utils/fingerprint', () => ({
  generateFingerprint: vi.fn().mockResolvedValue('mock-fp'),
}))
vi.mock('@utils/dispatch-action-for-all-modules', () => ({
  default: vi.fn(),
}))
vi.mock('@state/auth/api.js', () => ({
  getClientIdApi: vi.fn(),
  logoutApi: vi.fn().mockResolvedValue({}),
  getUserApi: vi.fn(),
  loginApi: vi.fn(),
  getUserProfileApi: vi.fn(),
  updateUserProfileApi: vi.fn(),
  changePasswordApi: vi.fn(),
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
vi.mock('@src/i18n', () => ({
  default: { global: { locale: { value: 'en' } } },
  updateApplicationLocale: vi.fn(),
  setLanguageAttribute: vi.fn(),
}))
vi.mock('@utils/language-map', () => ({ LANGUAGE_MAP: { en: 'en', ar: 'ar' } }))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

// Mock stores that auth.js depends on (other than authStore which we use real)
vi.mock('@/state/asset-type/assetTypeStore', () => ({
  useAssetTypeStore: vi.fn(() => ({
    assetTypes: [{ id: 1, name: 'Laptop' }],
  })),
}))
vi.mock('@/state/ci-type/ciTypeStore', () => ({
  useCiTypeStore: vi.fn(() => ({
    ciTypes: [{ id: 10, name: 'Server' }],
  })),
}))
vi.mock('@state/priority/priorityStore', () => ({
  usePriorityStore: vi.fn(() => ({
    priorityOptions: [
      { id: 1, name: 'Low' },
      { id: 2, name: 'High' },
    ],
  })),
}))
vi.mock('@state/leave-type/leaveTypeStore', () => ({
  useLeaveTypeStore: vi.fn(() => ({
    leaveTypeOptions: [{ id: 1, name: 'Sick Leave' }],
  })),
}))
vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: vi.fn(() => ({ appliedTheme: 'light' })),
}))

import {
  token,
  publicToken,
  isLoggedIn,
  isPortalLogin,
  logout,
  getCurrentUser,
  getSamlRequest,
  isCxoUser,
  isCxoTechnician,
  getPriorities,
  getLeaveTypes,
  theme,
  getAssetCiTypes,
} from '@utils/auth'
import { useAuthStore } from '@state/auth/authStore'
import { usePreferenceStore } from '@state/preference/preferenceStore'

describe('utils/auth.js', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    localStorage.clear()
    store = useAuthStore()
  })

  // ─── token() ───────────────────────────────────────────
  describe('token()', () => {
    it('returns falsy when no token is set', () => {
      expect(token()).toBeFalsy()
    })

    it('returns access_token when token object exists', () => {
      store.setToken({ access_token: 'my-token', expires_at: 9999999999 })
      expect(token()).toBe('my-token')
    })

    it('returns undefined when token exists but has no access_token', () => {
      store.$patch({ token: {} })
      expect(token()).toBeUndefined()
    })
  })

  // ─── publicToken() ─────────────────────────────────────
  describe('publicToken()', () => {
    it('returns falsy when no public token is set', () => {
      expect(publicToken()).toBeFalsy()
    })

    it('returns public access_token when set via setClientId', () => {
      store.setClientId({ access_token: 'pub-tok' })
      expect(publicToken()).toBe('pub-tok')
    })
  })

  // ─── isLoggedIn() ──────────────────────────────────────
  describe('isLoggedIn()', () => {
    it('returns false when no user is set', () => {
      expect(isLoggedIn()).toBe(false)
    })

    it('returns true when user exists', () => {
      store.setUser({ id: 1, name: 'Admin' })
      expect(isLoggedIn()).toBe(true)
    })
  })

  // ─── isPortalLogin() ──────────────────────────────────
  describe('isPortalLogin()', () => {
    it('returns true for default support-portal login type', () => {
      // Default loginType in the store is 'support-portal'
      expect(isPortalLogin()).toBe(true)
    })

    it('returns false for technician-portal login type', () => {
      store.setLoginType('technician-portal')
      expect(isPortalLogin()).toBe(false)
    })
  })

  // ─── logout() ──────────────────────────────────────────
  describe('logout()', () => {
    it('clears user and token from the store', () => {
      store.setUser({ id: 1 })
      store.setToken({ access_token: 'abc' })

      logout()

      expect(store.user).toBeNull()
      expect(store.token).toBeNull()
    })
  })

  // ─── getCurrentUser() ──────────────────────────────────
  describe('getCurrentUser()', () => {
    it('returns empty object when no user is set', () => {
      expect(getCurrentUser()).toEqual({})
    })

    it('returns the user object from the store', () => {
      const user = { id: 5, name: 'Jane' }
      store.setUser(user)
      expect(getCurrentUser()).toEqual(user)
    })
  })

  // ─── getSamlRequest() ──────────────────────────────────
  describe('getSamlRequest()', () => {
    it('returns empty object when no SAML request is set', () => {
      expect(getSamlRequest()).toEqual({})
    })

    it('returns samlRequest from the store when set', () => {
      store.$patch({ samlRequest: { url: 'https://idp.example.com' } })
      expect(getSamlRequest()).toEqual({ url: 'https://idp.example.com' })
    })
  })

  // ─── isCxoUser() ───────────────────────────────────────
  describe('isCxoUser()', () => {
    it('returns false when no user is set', () => {
      expect(isCxoUser()).toBe(false)
    })

    it('returns false for non-CXO user', () => {
      store.setUser({ id: 1, cxoUser: false })
      expect(isCxoUser()).toBe(false)
    })

    it('returns true for CXO user', () => {
      store.setUser({ id: 1, cxoUser: true })
      expect(isCxoUser()).toBe(true)
    })
  })

  // ─── isCxoTechnician() ─────────────────────────────────
  describe('isCxoTechnician()', () => {
    it('returns false for non-CXO user', () => {
      store.setUser({ id: 1, cxoUser: false })
      expect(isCxoTechnician()).toBe(false)
    })

    it('returns true for CXO user on technician portal', () => {
      store.setUser({ id: 1, cxoUser: true })
      store.setLoginType('technician-portal')
      expect(isCxoTechnician()).toBe(true)
    })

    it('returns false for CXO user on support portal (portal login)', () => {
      store.setUser({ id: 1, cxoUser: true })
      // default loginType is 'support-portal', so isPortalLogin() returns true
      expect(isCxoTechnician()).toBe(false)
    })
  })

  // ─── getPriorities() ──────────────────────────────────
  describe('getPriorities()', () => {
    it('returns priority options from the priority store', () => {
      const priorities = getPriorities()
      expect(priorities).toEqual([
        { id: 1, name: 'Low' },
        { id: 2, name: 'High' },
      ])
    })
  })

  // ─── getLeaveTypes() ──────────────────────────────────
  describe('getLeaveTypes()', () => {
    it('returns leave type options from the leave type store', () => {
      const types = getLeaveTypes()
      expect(types).toEqual([{ id: 1, name: 'Sick Leave' }])
    })
  })

  // ─── theme() ───────────────────────────────────────────
  describe('theme()', () => {
    it('returns light_theme when appliedTheme is not black', () => {
      // Mock returns appliedTheme: 'light'
      expect(theme()).toBe('light_theme')
    })

    it('returns dark_theme when appliedTheme is black', () => {
      // Re-mock to return 'black'
      usePreferenceStore.mockReturnValue({ appliedTheme: 'black' })
      expect(theme()).toBe('dark_theme')
    })
  })

  // ─── getAssetCiTypes() ─────────────────────────────────
  describe('getAssetCiTypes()', () => {
    it('returns ciTypes from ciTypeStore when moduleName is cmdb', () => {
      const types = getAssetCiTypes('cmdb')
      expect(types).toEqual([{ id: 10, name: 'Server' }])
    })

    it('returns assetTypes from assetTypeStore when moduleName is not cmdb', () => {
      const types = getAssetCiTypes('asset')
      expect(types).toEqual([{ id: 1, name: 'Laptop' }])
    })

    it('returns assetTypes for undefined moduleName', () => {
      const types = getAssetCiTypes(undefined)
      expect(types).toEqual([{ id: 1, name: 'Laptop' }])
    })
  })
})
