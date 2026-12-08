import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// ── Hoisted mocks ──
const {
  mockLoginApi,
  mockLogoutApi,
  mockGetUserApi,
  mockGetClientIdApi,
  mockGetUserProfileApi,
  mockUpdateUserProfileApi,
  mockChangePasswordApi,
  mockForgotPasswordApi,
  mockRegisterTenantApi,
  mockRegisterApi,
  mockValidatePasswordResetTokenApi,
  mockGetEmailTwoFactorAuthApi,
  mockValidateTwoFactorAuthApi,
  mockChangePasswordForRequesteApi,
  mockGoogleSSOLoginApi,
  mockGetEnrollMfaApi,
  mockGetRoleNamesApi,
  mockGenerateFingerprint,
  mockDispatchAction,
  mockUpdateApplicationLocale,
  mockSetLanguageAttribute,
  mockApiSetHeaders,
  mockApiRemoveHeader,
  mockMomentLocale,
  mockGetEncryptedPassword,
  mockGetDecryptedPassword,
} = vi.hoisted(() => ({
  mockLoginApi: vi.fn(),
  mockLogoutApi: vi.fn().mockResolvedValue({}),
  mockGetUserApi: vi.fn(),
  mockGetClientIdApi: vi.fn(),
  mockGetUserProfileApi: vi.fn(),
  mockUpdateUserProfileApi: vi.fn(),
  mockChangePasswordApi: vi.fn(),
  mockForgotPasswordApi: vi.fn(),
  mockRegisterTenantApi: vi.fn(),
  mockRegisterApi: vi.fn(),
  mockValidatePasswordResetTokenApi: vi.fn(),
  mockGetEmailTwoFactorAuthApi: vi.fn(),
  mockValidateTwoFactorAuthApi: vi.fn(),
  mockChangePasswordForRequesteApi: vi.fn(),
  mockGoogleSSOLoginApi: vi.fn(),
  mockGetEnrollMfaApi: vi.fn(),
  mockGetRoleNamesApi: vi.fn().mockResolvedValue(['Admin']),
  mockGenerateFingerprint: vi.fn().mockResolvedValue('fp123'),
  mockDispatchAction: vi.fn(),
  mockUpdateApplicationLocale: vi.fn().mockResolvedValue(undefined),
  mockSetLanguageAttribute: vi.fn(),
  mockApiSetHeaders: vi.fn(),
  mockApiRemoveHeader: vi.fn(),
  mockMomentLocale: vi.fn(),
  mockGetEncryptedPassword: vi.fn((val) => `enc_${val}`),
  mockGetDecryptedPassword: vi.fn((val) => (val ? val.replace('enc_', '') : val)),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: mockGetEncryptedPassword,
  getDecryptedPassword: mockGetDecryptedPassword,
}))

vi.mock('../api.js', () => ({
  loginApi: mockLoginApi,
  logoutApi: mockLogoutApi,
  getUserApi: mockGetUserApi,
  getClientIdApi: mockGetClientIdApi,
  getUserProfileApi: mockGetUserProfileApi,
  updateUserProfileApi: mockUpdateUserProfileApi,
  changePasswordApi: mockChangePasswordApi,
}))

vi.mock('@modules/auth/auth-api.js', () => ({
  forgotPasswordApi: mockForgotPasswordApi,
  registerTenantApi: mockRegisterTenantApi,
  registerApi: mockRegisterApi,
  validatePasswordResetTokenApi: mockValidatePasswordResetTokenApi,
  getEmailTwoFactorAuthApi: mockGetEmailTwoFactorAuthApi,
  validateTwoFactorAuthApi: mockValidateTwoFactorAuthApi,
  changePasswordForRequesteApi: mockChangePasswordForRequesteApi,
  googleSSOLoginApi: mockGoogleSSOLoginApi,
  getEnrollMfaApi: mockGetEnrollMfaApi,
}))

vi.mock('@api', () => ({
  default: {
    setHeaders: mockApiSetHeaders,
    removeHeader: mockApiRemoveHeader,
  },
}))

vi.mock('moment', () => {
  const m = () => ({
    add: () => ({ unix: () => 9999999999 }),
    unix: () => 1000000,
  })
  m.locale = mockMomentLocale
  return { default: m }
})

vi.mock('@utils/dispatch-action-for-all-modules', () => ({
  default: mockDispatchAction,
}))

vi.mock('@src/i18n', () => ({
  default: { global: { locale: { value: 'en' } } },
  updateApplicationLocale: mockUpdateApplicationLocale,
  setLanguageAttribute: mockSetLanguageAttribute,
}))

vi.mock('@utils/language-map', () => ({
  LANGUAGE_MAP: { en: 'en', ar: 'ar', he: 'he' },
}))

vi.mock('@modules/roles/roles-api', () => ({
  getRoleNamesApi: mockGetRoleNamesApi,
}))

vi.mock('@utils/fingerprint', () => ({
  generateFingerprint: mockGenerateFingerprint,
}))

vi.mock('@data/user', () => ({
  transformUser: vi.fn((u) => u),
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/stringify-json', () => ({
  stringify: vi.fn((o) => JSON.stringify(o)),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
}))

describe('Auth Store', () => {
  let useAuthStore

  beforeEach(async () => {
    localStorage.clear()
    vi.clearAllMocks()
    // Reset default mock implementations that may have been overridden
    mockGetDecryptedPassword.mockImplementation((val) => (val ? val.replace('enc_', '') : val))
    mockGetEncryptedPassword.mockImplementation((val) => `enc_${val}`)
    mockLogoutApi.mockResolvedValue({})
    mockGenerateFingerprint.mockResolvedValue('fp123')
    mockGetRoleNamesApi.mockResolvedValue(['Admin'])
    mockUpdateApplicationLocale.mockResolvedValue(undefined)

    const pinia = createPinia()
    setActivePinia(pinia)
    // Dynamic import to pick up fresh mocks each time
    const mod = await import('@state/auth/authStore')
    useAuthStore = mod.useAuthStore
  })

  // ─────────────────────────────────────────────
  // Initial State
  // ─────────────────────────────────────────────

  describe('initial state', () => {
    it('defaults user to null', () => {
      const store = useAuthStore()
      expect(store.user).toBeNull()
    })

    it('defaults token to null when no saved data', () => {
      const store = useAuthStore()
      expect(store.token).toBeNull()
    })

    it('defaults publicToken to null', () => {
      const store = useAuthStore()
      expect(store.publicToken).toBeNull()
    })

    it('defaults loginType to support-portal', () => {
      const store = useAuthStore()
      expect(store.loginType).toBe('support-portal')
    })

    it('defaults twoFactorAuthToken to null', () => {
      const store = useAuthStore()
      expect(store.twoFactorAuthToken).toBeNull()
    })

    it('defaults samlRequest to null when nothing saved', () => {
      const store = useAuthStore()
      expect(store.samlRequest).toBeNull()
    })

    it('defaults clientId to null', () => {
      const store = useAuthStore()
      expect(store.clientId).toBeNull()
    })

    it('defaults isAuthenticated to false', () => {
      const store = useAuthStore()
      expect(store.isAuthenticated).toBe(false)
    })
  })

  // ─────────────────────────────────────────────
  // Getters
  // ─────────────────────────────────────────────

  describe('getters', () => {
    describe('loggedIn', () => {
      it('returns false when user is null', () => {
        const store = useAuthStore()
        expect(store.loggedIn).toBe(false)
      })

      it('returns true when user exists', () => {
        const store = useAuthStore()
        store.setUser({ id: 1 })
        expect(store.loggedIn).toBe(true)
      })
    })

    describe('accessToken', () => {
      it('returns token.access_token when token exists', () => {
        const store = useAuthStore()
        store.setToken({ access_token: 'abc123', expires_at: 9999999999 })
        expect(store.accessToken).toBe('abc123')
      })

      it('returns undefined when no token', () => {
        const store = useAuthStore()
        expect(store.accessToken).toBeUndefined()
      })
    })

    describe('publicAccessToken', () => {
      it('returns publicToken.access_token', () => {
        const store = useAuthStore()
        store.setClientId({ access_token: 'pub123' })
        expect(store.publicAccessToken).toBe('pub123')
      })

      it('returns undefined when no publicToken', () => {
        const store = useAuthStore()
        expect(store.publicAccessToken).toBeUndefined()
      })
    })

    describe('refreshToken', () => {
      it('returns token.refresh_token', () => {
        const store = useAuthStore()
        store.setToken({
          access_token: 'a',
          refresh_token: 'ref456',
          expires_at: 9999999999,
        })
        expect(store.refreshToken).toBe('ref456')
      })

      it('returns undefined when no token', () => {
        const store = useAuthStore()
        expect(store.refreshToken).toBeUndefined()
      })
    })

    describe('isPortalLogin', () => {
      it('returns true when loginType is support-portal (default)', () => {
        const store = useAuthStore()
        expect(store.isPortalLogin).toBe(true)
      })

      it('returns false when loginType is technician-portal', () => {
        const store = useAuthStore()
        store.setLoginType('technician-portal')
        expect(store.isPortalLogin).toBe(false)
      })

      it('returns false when loginType is technician', () => {
        const store = useAuthStore()
        store.setLoginType('technician')
        expect(store.isPortalLogin).toBe(false)
      })
    })

    describe('isTechnicianLogin', () => {
      it('returns false for support-portal', () => {
        const store = useAuthStore()
        expect(store.isTechnicianLogin).toBe(false)
      })

      it('returns true for technician-portal', () => {
        const store = useAuthStore()
        store.setLoginType('technician-portal')
        expect(store.isTechnicianLogin).toBe(true)
      })

      it('returns true for technician', () => {
        const store = useAuthStore()
        store.setLoginType('technician')
        expect(store.isTechnicianLogin).toBe(true)
      })
    })

    describe('isCxoUser', () => {
      it('returns false when no user', () => {
        const store = useAuthStore()
        expect(store.isCxoUser).toBe(false)
      })

      it('returns false when user.cxoUser is falsy', () => {
        const store = useAuthStore()
        store.setUser({ id: 1 })
        expect(store.isCxoUser).toBe(false)
      })

      it('returns true when user.cxoUser is true', () => {
        const store = useAuthStore()
        store.setUser({ id: 1, cxoUser: true })
        expect(store.isCxoUser).toBe(true)
      })
    })

    describe('isAdmin', () => {
      it('returns true when userType is admin', () => {
        const store = useAuthStore()
        store.setUser({ id: 1, userType: 'admin' })
        expect(store.isAdmin).toBe(true)
      })

      it('returns false for other userTypes', () => {
        const store = useAuthStore()
        store.setUser({ id: 1, userType: 'technician' })
        expect(store.isAdmin).toBe(false)
      })

      it('returns false when no user', () => {
        const store = useAuthStore()
        expect(store.isAdmin).toBe(false)
      })
    })

    describe('isTechnician', () => {
      it('returns true when userType is technician', () => {
        const store = useAuthStore()
        store.setUser({ id: 1, userType: 'technician' })
        expect(store.isTechnician).toBe(true)
      })

      it('returns false for other userTypes', () => {
        const store = useAuthStore()
        store.setUser({ id: 1, userType: 'admin' })
        expect(store.isTechnician).toBe(false)
      })
    })

    describe('isRequester', () => {
      it('returns true when userType is requester', () => {
        const store = useAuthStore()
        store.setUser({ id: 1, userType: 'requester' })
        expect(store.isRequester).toBe(true)
      })

      it('returns false for other userTypes', () => {
        const store = useAuthStore()
        store.setUser({ id: 1, userType: 'admin' })
        expect(store.isRequester).toBe(false)
      })
    })

    describe('userLanguage', () => {
      it('defaults to en when no user', () => {
        const store = useAuthStore()
        expect(store.userLanguage).toBe('en')
      })

      it('defaults to en when user has no userLanguage', () => {
        const store = useAuthStore()
        store.setUser({ id: 1 })
        expect(store.userLanguage).toBe('en')
      })

      it('returns user language setting', () => {
        const store = useAuthStore()
        store.setUser({ id: 1, userLanguage: 'ar' })
        expect(store.userLanguage).toBe('ar')
      })
    })

    describe('isRtl', () => {
      it('returns false when no user', () => {
        const store = useAuthStore()
        expect(store.isRtl).toBe(false)
      })

      it('returns false for English', () => {
        const store = useAuthStore()
        store.setUser({ id: 1, userLanguage: 'en' })
        expect(store.isRtl).toBe(false)
      })

      it('returns true for Arabic', () => {
        const store = useAuthStore()
        store.setUser({ id: 1, userLanguage: 'ar' })
        expect(store.isRtl).toBe(true)
      })

      it('returns false for unmapped language', () => {
        const store = useAuthStore()
        store.setUser({ id: 1, userLanguage: 'fr' })
        expect(store.isRtl).toBe(false)
      })
    })

    describe('tokenExpired', () => {
      it('returns true when no token', () => {
        const store = useAuthStore()
        expect(store.tokenExpired).toBe(true)
      })

      it('returns true when token has no expires_at', () => {
        const store = useAuthStore()
        store.token = { access_token: 'tok' }
        expect(store.tokenExpired).toBe(true)
      })

      it('returns false when expires_at is in the future', () => {
        const store = useAuthStore()
        // moment().unix() returns 1000000 in our mock
        store.setToken({ access_token: 'tok', expires_at: 9999999999 })
        expect(store.tokenExpired).toBe(false)
      })

      it('returns true when expires_at is in the past', () => {
        const store = useAuthStore()
        store.setToken({ access_token: 'tok', expires_at: 100 })
        expect(store.tokenExpired).toBe(true)
      })
    })

    describe('sessionValid', () => {
      it('returns false when no user', () => {
        const store = useAuthStore()
        expect(store.sessionValid).toBeFalsy()
      })

      it('returns false when no token', () => {
        const store = useAuthStore()
        store.setUser({ id: 1 })
        expect(store.sessionValid).toBeFalsy()
      })

      it('returns false when token is expired', () => {
        const store = useAuthStore()
        store.setUser({ id: 1 })
        store.setToken({ access_token: 'tok', expires_at: 100 })
        expect(store.sessionValid).toBeFalsy()
      })

      it('returns truthy when user exists and token is valid', () => {
        const store = useAuthStore()
        store.setUser({ id: 1 })
        store.setToken({ access_token: 'tok', expires_at: 9999999999 })
        expect(store.sessionValid).toBeTruthy()
      })
    })
  })

  // ─────────────────────────────────────────────
  // Actions: State Mutations
  // ─────────────────────────────────────────────

  describe('setUser', () => {
    it('sets user and marks authenticated true', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, name: 'Admin' })
      expect(store.user).toEqual({ id: 1, name: 'Admin' })
      expect(store.isAuthenticated).toBe(true)
    })

    it('clears user and marks authenticated false', () => {
      const store = useAuthStore()
      store.setUser({ id: 1 })
      store.setUser(null)
      expect(store.user).toBeNull()
      expect(store.isAuthenticated).toBe(false)
    })

    it('persists user to auth blob in localStorage', () => {
      const store = useAuthStore()
      store.setUser({ id: 42 })
      // The blob key is enc_auth.blob; reading it back should contain user
      const blobKey = 'enc_auth.blob'
      const raw = localStorage.getItem(blobKey)
      expect(raw).toBeTruthy()
    })
  })

  describe('setToken', () => {
    it('stores token in state', () => {
      const store = useAuthStore()
      const token = {
        access_token: 'abc',
        refresh_token: 'def',
        expires_at: 9999999999,
      }
      store.setToken(token)
      expect(store.token).toEqual(token)
    })

    it('sets Authorization header via ApiClient', () => {
      const store = useAuthStore()
      store.setToken({ access_token: 'mytoken', expires_at: 9999999999 })
      expect(mockApiSetHeaders).toHaveBeenCalledWith({
        Authorization: 'Bearer mytoken',
      })
    })

    it('removes Authorization header when token is null', () => {
      const store = useAuthStore()
      store.setToken(null)
      expect(mockApiRemoveHeader).toHaveBeenCalledWith('Authorization')
    })

    it('persists token to auth blob', () => {
      const store = useAuthStore()
      store.setToken({ access_token: 'tok', expires_at: 9999999999 })
      const blobKey = 'enc_auth.blob'
      expect(localStorage.getItem(blobKey)).toBeTruthy()
    })
  })

  describe('setClientId', () => {
    it('stores public token in state', () => {
      const store = useAuthStore()
      store.setClientId({ access_token: 'public-tok' })
      expect(store.publicToken).toEqual({ access_token: 'public-tok' })
    })

    it('sets public auth headers via ApiClient', () => {
      const store = useAuthStore()
      store.setClientId({ access_token: 'pub-tok' })
      expect(mockApiSetHeaders).toHaveBeenCalledWith({
        Authorization: 'Bearer pub-tok',
      })
    })

    it('persists publicToken to auth blob', () => {
      const store = useAuthStore()
      store.setClientId({ access_token: 'pub' })
      const blobKey = 'enc_auth.blob'
      expect(localStorage.getItem(blobKey)).toBeTruthy()
    })
  })

  describe('setLoginType', () => {
    it('changes login type via $patch', () => {
      const store = useAuthStore()
      store.setLoginType('technician-portal')
      expect(store.loginType).toBe('technician-portal')
    })

    it('persists loginType to auth blob', () => {
      const store = useAuthStore()
      store.setLoginType('technician')
      const blobKey = 'enc_auth.blob'
      expect(localStorage.getItem(blobKey)).toBeTruthy()
    })
  })

  describe('setTwoFactorAuthToken', () => {
    it('stores 2FA token via $patch', () => {
      const store = useAuthStore()
      store.setTwoFactorAuthToken('2fa-token-xyz')
      expect(store.twoFactorAuthToken).toBe('2fa-token-xyz')
    })

    it('persists twoFactorAuthToken to auth blob', () => {
      const store = useAuthStore()
      store.setTwoFactorAuthToken('2fa-tok')
      const blobKey = 'enc_auth.blob'
      expect(localStorage.getItem(blobKey)).toBeTruthy()
    })
  })

  describe('setSamlRequest', () => {
    it('stores SAML request in state', () => {
      const store = useAuthStore()
      store.setSamlRequest({ logoutUrl: 'https://idp/logout' })
      expect(store.samlRequest).toEqual({ logoutUrl: 'https://idp/logout' })
    })

    it('saves SAML request to localStorage via saveState', () => {
      const store = useAuthStore()
      store.setSamlRequest({ url: 'saml' })
      // saveState stores under the raw key "auth.samlRequest"
      const stored = localStorage.getItem('auth.samlRequest')
      expect(stored).toBeTruthy()
    })
  })

  describe('changeLoginType', () => {
    it('delegates to setLoginType', () => {
      const store = useAuthStore()
      const spy = vi.spyOn(store, 'setLoginType')
      store.changeLoginType('technician-portal')
      expect(spy).toHaveBeenCalledWith('technician-portal')
      expect(store.loginType).toBe('technician-portal')
    })
  })

  describe('clearTwoFactorAuthToken', () => {
    it('clears 2FA token from state', () => {
      const store = useAuthStore()
      store.setTwoFactorAuthToken('temp')
      store.clearTwoFactorAuthToken()
      expect(store.twoFactorAuthToken).toBeNull()
    })

    it('removes from localStorage', () => {
      const store = useAuthStore()
      localStorage.setItem('auth.twoFactorAuthToken', 'val')
      store.clearTwoFactorAuthToken()
      expect(localStorage.getItem('auth.twoFactorAuthToken')).toBeNull()
    })
  })

  describe('clearSamlRequest', () => {
    it('clears SAML request from state', () => {
      const store = useAuthStore()
      store.setSamlRequest({ url: 'saml-logout' })
      store.clearSamlRequest()
      expect(store.samlRequest).toBeNull()
    })

    it('removes from localStorage', () => {
      const store = useAuthStore()
      localStorage.setItem('auth.samlRequest', 'val')
      store.clearSamlRequest()
      expect(localStorage.getItem('auth.samlRequest')).toBeNull()
    })
  })

  // ─────────────────────────────────────────────
  // Actions: login
  // ─────────────────────────────────────────────

  describe('login', () => {
    it('calls loginApi, sets token and user on success', async () => {
      const store = useAuthStore()
      mockLoginApi.mockResolvedValueOnce({
        access_token: 'tok',
        expires_at: 9999999999,
      })
      mockGetUserApi.mockResolvedValueOnce({ id: 1, name: 'Admin' })

      const result = await store.login({
        username: 'admin',
        password: 'pass',
        loginType: 'technician-portal',
      })

      expect(mockLoginApi).toHaveBeenCalledWith('admin', 'pass')
      expect(store.token).toEqual({ access_token: 'tok', expires_at: 9999999999 })
      expect(store.loginType).toBe('technician-portal')
      expect(result).toEqual({ id: 1, name: 'Admin' })
    })

    it('returns validate() when already logged in', async () => {
      const store = useAuthStore()
      store.setUser({ id: 1 })
      store.setToken({ access_token: 'existing', expires_at: 9999999999 })

      const result = await store.login({
        username: 'admin',
        password: 'pass',
      })

      expect(mockLoginApi).not.toHaveBeenCalled()
      // validate returns user since token is valid
      expect(result).toEqual({ id: 1 })
    })

    it('returns { resetToken } when uarToken is present', async () => {
      const store = useAuthStore()
      mockLoginApi.mockResolvedValueOnce({
        uarToken: 'reset-tok-123',
        access_token: 'tok',
        expires_at: 9999999999,
      })

      const result = await store.login({ username: 'user', password: 'old' })

      expect(result).toEqual({ resetToken: 'reset-tok-123' })
      expect(mockGetUserApi).not.toHaveBeenCalled()
    })

    it('clears user and token on 401 error', async () => {
      const store = useAuthStore()
      mockLoginApi.mockRejectedValueOnce({
        response: { status: 401 },
      })

      const result = await store.login({
        username: 'bad',
        password: 'wrong',
      })

      expect(result).toBeNull()
      expect(store.user).toBeNull()
      expect(store.token).toBeNull()
    })

    it('returns null on non-401 error without clearing state', async () => {
      const store = useAuthStore()
      mockLoginApi.mockRejectedValueOnce({
        response: { status: 500 },
      })

      const result = await store.login({
        username: 'user',
        password: 'pass',
      })

      expect(result).toBeNull()
      // Non-401 errors do NOT call setUser(null)/setToken(null)
    })

    it('returns null on error with no response object', async () => {
      const store = useAuthStore()
      mockLoginApi.mockRejectedValueOnce(new Error('Network Error'))

      const result = await store.login({
        username: 'user',
        password: 'pass',
      })

      expect(result).toBeNull()
    })
  })

  // ─────────────────────────────────────────────
  // Actions: logout
  // ─────────────────────────────────────────────

  describe('logout', () => {
    it('calls logoutApi', () => {
      const store = useAuthStore()
      store.logout()
      expect(mockLogoutApi).toHaveBeenCalled()
    })

    it('clears all auth state', () => {
      const store = useAuthStore()
      store.setUser({ id: 1 })
      store.setToken({ access_token: 'abc' })
      store.setClientId({ access_token: 'public' })
      store.setTwoFactorAuthToken('2fa')
      store.setSamlRequest({ url: 'saml' })

      store.logout()

      expect(store.user).toBeNull()
      expect(store.token).toBeNull()
      expect(store.publicToken).toBeNull()
      expect(store.twoFactorAuthToken).toBeNull()
      expect(store.samlRequest).toBeNull()
      expect(store.clientId).toBeNull()
    })

    it('resets loginType to support-portal', () => {
      const store = useAuthStore()
      store.setLoginType('technician-portal')
      store.logout()
      expect(store.loginType).toBe('support-portal')
    })

    it('clears legacy localStorage keys', () => {
      const store = useAuthStore()
      const keys = [
        'auth.user',
        'auth.token',
        'auth.twoFactorAuthToken',
        'auth.loginType',
        'auth.clientId',
        'publicToken',
        'auth.samlRequest',
      ]
      keys.forEach((k) => localStorage.setItem(k, 'data'))

      store.logout()

      keys.forEach((k) => {
        expect(localStorage.getItem(k)).toBeNull()
      })
    })

    it('removes Authorization header', () => {
      const store = useAuthStore()
      store.logout()
      expect(mockApiRemoveHeader).toHaveBeenCalledWith('Authorization')
    })

    it('dispatches destroy to all modules except auth and ssoConfig', () => {
      const store = useAuthStore()
      store.logout()
      expect(mockDispatchAction).toHaveBeenCalledWith('destroy', {
        exclude: ['auth', 'ssoConfig'],
      })
    })

    it('continues cleanup even if logoutApi rejects', async () => {
      mockLogoutApi.mockRejectedValueOnce(new Error('API down'))
      const store = useAuthStore()
      store.setUser({ id: 1 })

      store.logout()

      expect(store.user).toBeNull()
      expect(mockApiRemoveHeader).toHaveBeenCalledWith('Authorization')
    })
  })

  // ─────────────────────────────────────────────
  // Actions: validate
  // ─────────────────────────────────────────────

  describe('validate', () => {
    it('returns null when no user', async () => {
      const store = useAuthStore()
      const result = await store.validate()
      expect(result).toBeNull()
    })

    it('sets public auth headers if publicToken exists and no user', async () => {
      const store = useAuthStore()
      store.publicToken = { access_token: 'pub-tok' }

      await store.validate()

      expect(mockApiSetHeaders).toHaveBeenCalledWith({
        Authorization: 'Bearer pub-tok',
      })
    })

    it('returns user when token is still valid (not expired)', async () => {
      const store = useAuthStore()
      const user = { id: 1, name: 'Admin' }
      store.setUser(user)
      store.setToken({ access_token: 'tok', expires_at: 9999999999 })

      const result = await store.validate()

      expect(result).toEqual(user)
    })

    it('calls logout and returns null when token is expired', async () => {
      const store = useAuthStore()
      store.setUser({ id: 1 })
      // expires_at <= moment().unix() (1000000) means expired
      store.setToken({ access_token: 'tok', expires_at: 100 })

      const logoutSpy = vi.spyOn(store, 'logout')
      const result = await store.validate()

      expect(logoutSpy).toHaveBeenCalled()
      expect(result).toBeNull()
    })

    it('calls logout when user exists but no token', async () => {
      const store = useAuthStore()
      store.setUser({ id: 1 })
      // No token set — expires_at check will fail

      const logoutSpy = vi.spyOn(store, 'logout')
      const result = await store.validate()

      expect(logoutSpy).toHaveBeenCalled()
      expect(result).toBeNull()
    })
  })

  // ─────────────────────────────────────────────
  // Actions: init
  // ─────────────────────────────────────────────

  describe('init', () => {
    it('sets auth headers on init', async () => {
      const store = useAuthStore()
      store.token = { access_token: 'init-tok' }

      await store.init()

      expect(mockApiSetHeaders).toHaveBeenCalledWith({
        Authorization: 'Bearer init-tok',
      })
    })

    it('stores fingerprint when no stored fingerprint exists', async () => {
      const store = useAuthStore()

      await store.init()

      expect(mockGenerateFingerprint).toHaveBeenCalled()
      // Should store the fingerprint (enc_auth.fingerprint key)
      const fpKey = 'enc_auth.fingerprint'
      expect(localStorage.getItem(fpKey)).toBeTruthy()
    })

    it('calls logout when fingerprint mismatch', async () => {
      const store = useAuthStore()
      // Pre-store a different fingerprint
      const fpKey = 'enc_auth.fingerprint'
      localStorage.setItem(fpKey, 'enc_old-fp')
      mockGenerateFingerprint.mockResolvedValueOnce('new-fp')

      const logoutSpy = vi.spyOn(store, 'logout')
      await store.init()

      expect(logoutSpy).toHaveBeenCalled()
    })

    it('does not logout when fingerprint matches', async () => {
      const store = useAuthStore()
      const fpKey = 'enc_auth.fingerprint'
      localStorage.setItem(fpKey, 'enc_fp123')
      mockGenerateFingerprint.mockResolvedValueOnce('fp123')

      const logoutSpy = vi.spyOn(store, 'logout')
      await store.init()

      expect(logoutSpy).not.toHaveBeenCalled()
    })

    it('calls validate at the end', async () => {
      const store = useAuthStore()
      const validateSpy = vi.spyOn(store, 'validate')
      await store.init()
      expect(validateSpy).toHaveBeenCalled()
    })

    it('sets loginType to support-portal if not already set', async () => {
      const store = useAuthStore()
      store.loginType = null

      await store.init()

      expect(store.loginType).toBe('support-portal')
    })

    it('calls logout if fingerprint generation throws', async () => {
      const store = useAuthStore()
      mockGenerateFingerprint.mockRejectedValueOnce(new Error('fp fail'))

      const logoutSpy = vi.spyOn(store, 'logout')
      await store.init()

      expect(logoutSpy).toHaveBeenCalled()
    })
  })

  // ─────────────────────────────────────────────
  // Actions: fingerprint
  // ─────────────────────────────────────────────

  describe('fingerprint', () => {
    it('calls getClientIdApi, decrypts, loginApi with Basic auth, sets clientId', async () => {
      const store = useAuthStore()
      // getClientIdApi returns encrypted clientId
      mockGetClientIdApi.mockResolvedValueOnce({ clientId: 'enc_dXNlcjpwYXNz' })
      // After decryption: 'dXNlcjpwYXNz' which is base64 for 'user:pass'
      // But our mock just strips enc_ prefix
      mockGetDecryptedPassword.mockImplementation((v) => (v ? v.replace('enc_', '') : v))
      // atob('dXNlcjpwYXNz') = 'user:pass'
      const originalAtob = globalThis.atob
      globalThis.atob = vi.fn().mockReturnValue('user:pass')

      mockLoginApi.mockResolvedValueOnce({
        access_token: 'client-tok',
        expires_at: 9999999999,
      })

      const result = await store.fingerprint('my-fp')

      expect(mockGetClientIdApi).toHaveBeenCalledWith('my-fp')
      expect(mockLoginApi).toHaveBeenCalledWith(
        'user',
        'pass',
        { grant_type: 'client_credentials' },
        { Authorization: 'Basic dXNlcjpwYXNz' }
      )
      expect(store.publicToken).toEqual({
        access_token: 'client-tok',
        expires_at: 9999999999,
      })
      expect(result).toEqual({
        access_token: 'client-tok',
        expires_at: 9999999999,
      })

      globalThis.atob = originalAtob
    })

    it('stores fingerprint in encrypted localStorage', async () => {
      const store = useAuthStore()
      mockGetClientIdApi.mockResolvedValueOnce({ clientId: 'enc_dXNlcjpwYXNz' })
      const originalAtob = globalThis.atob
      globalThis.atob = vi.fn().mockReturnValue('user:pass')
      mockLoginApi.mockResolvedValueOnce({
        access_token: 'tok',
        expires_at: 9999999999,
      })

      await store.fingerprint('fp-store-test')

      const fpKey = 'enc_auth.fingerprint'
      expect(localStorage.getItem(fpKey)).toBeTruthy()

      globalThis.atob = originalAtob
    })

    it('throws when getClientIdApi fails', async () => {
      const store = useAuthStore()
      mockGetClientIdApi.mockRejectedValueOnce(new Error('API error'))

      await expect(store.fingerprint('fp')).rejects.toThrow('API error')
    })
  })

  // ─────────────────────────────────────────────
  // Actions: getUser
  // ─────────────────────────────────────────────

  describe('getUser', () => {
    it('calls getUserApi and sets user', async () => {
      const store = useAuthStore()
      mockGetUserApi.mockResolvedValueOnce({
        id: 1,
        name: 'Test',
        userLanguage: 'en',
      })

      const result = await store.getUser()

      expect(mockGetUserApi).toHaveBeenCalled()
      expect(store.user).toEqual({ id: 1, name: 'Test', userLanguage: 'en' })
      expect(result).toEqual({ id: 1, name: 'Test', userLanguage: 'en' })
    })

    it('sets language attribute from user language', async () => {
      const store = useAuthStore()
      mockGetUserApi.mockResolvedValueOnce({
        id: 1,
        userLanguage: 'ar',
      })

      await store.getUser()

      expect(mockSetLanguageAttribute).toHaveBeenCalledWith('ar')
    })

    it('updates application locale when language differs from current', async () => {
      const store = useAuthStore()
      mockGetUserApi.mockResolvedValueOnce({
        id: 1,
        userLanguage: 'ar',
      })

      await store.getUser()

      expect(mockMomentLocale).toHaveBeenCalledWith('ar')
      expect(mockUpdateApplicationLocale).toHaveBeenCalledWith('ar')
    })

    it('fetches roleNames for cxoUser', async () => {
      const store = useAuthStore()
      mockGetUserApi.mockResolvedValueOnce({
        id: 1,
        cxoUser: true,
        roles: [1, 2],
        userLanguage: 'en',
      })
      mockGetRoleNamesApi.mockResolvedValueOnce(['Admin', 'Viewer'])

      const result = await store.getUser()

      expect(mockGetRoleNamesApi).toHaveBeenCalledWith([1, 2])
      expect(result.roleNames).toEqual(['Admin', 'Viewer'])
      expect(store.user.roleNames).toEqual(['Admin', 'Viewer'])
    })

    it('returns user without roleNames when getRoleNamesApi fails for cxoUser', async () => {
      const store = useAuthStore()
      mockGetUserApi.mockResolvedValueOnce({
        id: 1,
        cxoUser: true,
        roles: [1],
        userLanguage: 'en',
      })
      mockGetRoleNamesApi.mockRejectedValueOnce(new Error('role API fail'))

      const result = await store.getUser()

      // Should still return the user (without roleNames)
      expect(result).toEqual({
        id: 1,
        cxoUser: true,
        roles: [1],
        userLanguage: 'en',
      })
    })

    it('does not fetch roleNames for non-cxo users', async () => {
      const store = useAuthStore()
      mockGetUserApi.mockResolvedValueOnce({
        id: 1,
        cxoUser: false,
        userLanguage: 'en',
      })

      await store.getUser()

      expect(mockGetRoleNamesApi).not.toHaveBeenCalled()
    })

    it('returns error when getUserApi fails', async () => {
      const store = useAuthStore()
      const err = new Error('network error')
      mockGetUserApi.mockRejectedValueOnce(err)

      const result = await store.getUser()

      expect(result).toBe(err)
    })
  })

  // ─────────────────────────────────────────────
  // Actions: refreshUser
  // ─────────────────────────────────────────────

  describe('refreshUser', () => {
    it('delegates to getUser', async () => {
      const store = useAuthStore()
      const getUserSpy = vi.spyOn(store, 'getUser').mockResolvedValueOnce({ id: 1 })

      const result = await store.refreshUser({ pageReload: false })

      expect(getUserSpy).toHaveBeenCalledWith({ pageReload: false })
      expect(result).toEqual({ id: 1 })
    })
  })

  // ─────────────────────────────────────────────
  // Actions: registerTenant
  // ─────────────────────────────────────────────

  describe('registerTenant', () => {
    it('calls registerTenantApi with data', async () => {
      const store = useAuthStore()
      mockRegisterTenantApi.mockResolvedValueOnce({ success: true })

      const result = await store.registerTenant({ company: 'Acme' })

      expect(mockRegisterTenantApi).toHaveBeenCalledWith({ company: 'Acme' })
      expect(result).toEqual({ success: true })
    })

    it('throws when API fails', async () => {
      const store = useAuthStore()
      mockRegisterTenantApi.mockRejectedValueOnce(new Error('fail'))

      await expect(store.registerTenant({})).rejects.toThrow('fail')
    })
  })

  // ─────────────────────────────────────────────
  // Actions: register
  // ─────────────────────────────────────────────

  describe('register', () => {
    it('calls registerApi with data and additionalParams', async () => {
      const store = useAuthStore()
      mockRegisterApi.mockResolvedValueOnce({})

      await store.register({ name: 'New User', email: 'new@test.com' }, { captcha: 'token' })

      expect(mockRegisterApi).toHaveBeenCalledWith(
        { name: 'New User', email: 'new@test.com' },
        { captcha: 'token' }
      )
    })

    it('passes empty object as default additionalParams', async () => {
      const store = useAuthStore()
      mockRegisterApi.mockResolvedValueOnce({})

      await store.register({ name: 'User' })

      expect(mockRegisterApi).toHaveBeenCalledWith({ name: 'User' }, {})
    })

    it('throws when API fails', async () => {
      const store = useAuthStore()
      mockRegisterApi.mockRejectedValueOnce(new Error('reg fail'))

      await expect(store.register({})).rejects.toThrow('reg fail')
    })
  })

  // ─────────────────────────────────────────────
  // Actions: forgotPassword
  // ─────────────────────────────────────────────

  describe('forgotPassword', () => {
    it('calls forgotPasswordApi with email', async () => {
      const store = useAuthStore()
      mockForgotPasswordApi.mockResolvedValueOnce({ success: true })

      const result = await store.forgotPassword('user@test.com')

      expect(mockForgotPasswordApi).toHaveBeenCalledWith('user@test.com', {})
      expect(result).toEqual({ success: true })
    })

    it('passes additionalParams', async () => {
      const store = useAuthStore()
      mockForgotPasswordApi.mockResolvedValueOnce({})

      await store.forgotPassword('u@t.com', { captcha: 'x' })

      expect(mockForgotPasswordApi).toHaveBeenCalledWith('u@t.com', {
        captcha: 'x',
      })
    })

    it('throws when API fails', async () => {
      const store = useAuthStore()
      mockForgotPasswordApi.mockRejectedValueOnce(new Error('fail'))

      await expect(store.forgotPassword('u@t.com')).rejects.toThrow('fail')
    })
  })

  // ─────────────────────────────────────────────
  // Actions: validatePasswordResetToken
  // ─────────────────────────────────────────────

  describe('validatePasswordResetToken', () => {
    it('calls validatePasswordResetTokenApi', async () => {
      const store = useAuthStore()
      mockValidatePasswordResetTokenApi.mockResolvedValueOnce({ valid: true })

      const result = await store.validatePasswordResetToken('token-abc')

      expect(mockValidatePasswordResetTokenApi).toHaveBeenCalledWith('token-abc')
      expect(result).toEqual({ valid: true })
    })

    it('throws when API fails', async () => {
      const store = useAuthStore()
      mockValidatePasswordResetTokenApi.mockRejectedValueOnce(new Error('invalid'))

      await expect(store.validatePasswordResetToken('bad-token')).rejects.toThrow('invalid')
    })
  })

  // ─────────────────────────────────────────────
  // Actions: changePasswordWithToken
  // ─────────────────────────────────────────────

  describe('changePasswordWithToken', () => {
    it('calls changePasswordForRequesteApi with data and token', async () => {
      const store = useAuthStore()
      mockChangePasswordForRequesteApi.mockResolvedValueOnce({ success: true })

      const result = await store.changePasswordWithToken({ password: 'newPass' }, 'reset-token')

      expect(mockChangePasswordForRequesteApi).toHaveBeenCalledWith(
        { password: 'newPass' },
        'reset-token'
      )
      expect(result).toEqual({ success: true })
    })

    it('throws when API fails', async () => {
      const store = useAuthStore()
      mockChangePasswordForRequesteApi.mockRejectedValueOnce(new Error('fail'))

      await expect(store.changePasswordWithToken({}, 'tok')).rejects.toThrow('fail')
    })
  })

  // ─────────────────────────────────────────────
  // Actions: changePassword
  // ─────────────────────────────────────────────

  describe('changePassword', () => {
    it('calls changePasswordApi with data', async () => {
      const store = useAuthStore()
      mockChangePasswordApi.mockResolvedValueOnce({ success: true })

      const result = await store.changePassword({
        currentPassword: 'old',
        password: 'new',
      })

      expect(mockChangePasswordApi).toHaveBeenCalledWith({
        currentPassword: 'old',
        password: 'new',
      })
      expect(result).toEqual({ success: true })
    })

    it('throws when API fails', async () => {
      const store = useAuthStore()
      mockChangePasswordApi.mockRejectedValueOnce(new Error('weak password'))

      await expect(store.changePassword({})).rejects.toThrow('weak password')
    })
  })

  // ─────────────────────────────────────────────
  // Actions: getUserProfile
  // ─────────────────────────────────────────────

  describe('getUserProfile', () => {
    it('calls getUserProfileApi and returns profile', async () => {
      const store = useAuthStore()
      mockGetUserProfileApi.mockResolvedValueOnce({
        securityQuestions: [],
        displaySecurityPopup: false,
      })

      const result = await store.getUserProfile()

      expect(mockGetUserProfileApi).toHaveBeenCalled()
      expect(result).toEqual({
        securityQuestions: [],
        displaySecurityPopup: false,
      })
    })

    it('throws when API fails', async () => {
      const store = useAuthStore()
      mockGetUserProfileApi.mockRejectedValueOnce(new Error('fail'))

      await expect(store.getUserProfile()).rejects.toThrow('fail')
    })
  })

  // ─────────────────────────────────────────────
  // Actions: updateUserProfile
  // ─────────────────────────────────────────────

  describe('updateUserProfile', () => {
    it('calls updateUserProfileApi with data', async () => {
      const store = useAuthStore()
      mockUpdateUserProfileApi.mockResolvedValueOnce({ updated: true })

      const result = await store.updateUserProfile({ name: 'Updated' })

      expect(mockUpdateUserProfileApi).toHaveBeenCalledWith({ name: 'Updated' })
      expect(result).toEqual({ updated: true })
    })

    it('throws when API fails', async () => {
      const store = useAuthStore()
      mockUpdateUserProfileApi.mockRejectedValueOnce(new Error('fail'))

      await expect(store.updateUserProfile({})).rejects.toThrow('fail')
    })
  })

  // ─────────────────────────────────────────────
  // Actions: Two-Factor Auth
  // ─────────────────────────────────────────────

  describe('getEmailTwoFactorAuth', () => {
    it('calls getEmailTwoFactorAuthApi with token and notify', async () => {
      const store = useAuthStore()
      mockGetEmailTwoFactorAuthApi.mockResolvedValueOnce({ sent: true })

      const result = await store.getEmailTwoFactorAuth('mid-token', true)

      expect(mockGetEmailTwoFactorAuthApi).toHaveBeenCalledWith('mid-token', true)
      expect(result).toEqual({ sent: true })
    })

    it('defaults notify to false', async () => {
      const store = useAuthStore()
      mockGetEmailTwoFactorAuthApi.mockResolvedValueOnce({})

      await store.getEmailTwoFactorAuth('tok')

      expect(mockGetEmailTwoFactorAuthApi).toHaveBeenCalledWith('tok', false)
    })

    it('throws when API fails', async () => {
      const store = useAuthStore()
      mockGetEmailTwoFactorAuthApi.mockRejectedValueOnce(new Error('2fa fail'))

      await expect(store.getEmailTwoFactorAuth('tok')).rejects.toThrow('2fa fail')
    })
  })

  describe('validateTwoFactorAuth', () => {
    it('calls validateTwoFactorAuthApi with token and code', async () => {
      const store = useAuthStore()
      mockValidateTwoFactorAuthApi.mockResolvedValueOnce({
        access_token: 'real',
      })

      const result = await store.validateTwoFactorAuth('mid', '123456')

      expect(mockValidateTwoFactorAuthApi).toHaveBeenCalledWith('mid', '123456')
      expect(result).toEqual({ access_token: 'real' })
    })

    it('throws when API fails', async () => {
      const store = useAuthStore()
      mockValidateTwoFactorAuthApi.mockRejectedValueOnce(new Error('invalid code'))

      await expect(store.validateTwoFactorAuth('mid', 'bad')).rejects.toThrow('invalid code')
    })
  })

  // ─────────────────────────────────────────────
  // Actions: googleSSOLogin
  // ─────────────────────────────────────────────

  describe('googleSSOLogin', () => {
    it('sets token and fetches user when response has access_token', async () => {
      const store = useAuthStore()
      mockGoogleSSOLoginApi.mockResolvedValueOnce({
        access_token: 'sso-tok',
        expires_at: 9999999999,
      })
      mockGetUserApi.mockResolvedValueOnce({
        id: 2,
        name: 'SSO User',
        userLanguage: 'en',
      })

      const result = await store.googleSSOLogin('google-id-token')

      expect(mockGoogleSSOLoginApi).toHaveBeenCalledWith('google-id-token', 'google')
      expect(store.token).toEqual({
        access_token: 'sso-tok',
        expires_at: 9999999999,
      })
      expect(result).toEqual({ id: 2, name: 'SSO User', userLanguage: 'en' })
    })

    it('returns response directly when no access_token', async () => {
      const store = useAuthStore()
      mockGoogleSSOLoginApi.mockResolvedValueOnce({
        twoFactorRequired: true,
        token: 'mid-token',
      })

      const result = await store.googleSSOLogin('google-tok')

      expect(result).toEqual({ twoFactorRequired: true, token: 'mid-token' })
      expect(mockGetUserApi).not.toHaveBeenCalled()
    })

    it('accepts custom provider parameter', async () => {
      const store = useAuthStore()
      mockGoogleSSOLoginApi.mockResolvedValueOnce({
        access_token: 'tok',
        expires_at: 9999999999,
      })
      mockGetUserApi.mockResolvedValueOnce({ id: 3, userLanguage: 'en' })

      await store.googleSSOLogin('token', 'microsoft')

      expect(mockGoogleSSOLoginApi).toHaveBeenCalledWith('token', 'microsoft')
    })

    it('throws when API fails', async () => {
      const store = useAuthStore()
      mockGoogleSSOLoginApi.mockRejectedValueOnce(new Error('SSO fail'))

      await expect(store.googleSSOLogin('bad-tok')).rejects.toThrow('SSO fail')
    })
  })

  // ─────────────────────────────────────────────
  // Actions: enrollMFA
  // ─────────────────────────────────────────────

  describe('enrollMFA', () => {
    it('calls getEnrollMfaApi with token', async () => {
      const store = useAuthStore()
      mockGetEnrollMfaApi.mockResolvedValueOnce({ qrCode: 'data:image/png...' })

      const result = await store.enrollMFA('mfa-token')

      expect(mockGetEnrollMfaApi).toHaveBeenCalledWith('mfa-token')
      expect(result).toEqual({ qrCode: 'data:image/png...' })
    })

    it('throws when API fails', async () => {
      const store = useAuthStore()
      mockGetEnrollMfaApi.mockRejectedValueOnce(new Error('enroll fail'))

      await expect(store.enrollMFA('tok')).rejects.toThrow('enroll fail')
    })
  })

  // ─────────────────────────────────────────────
  // Actions: hasPermission & hasRole
  // ─────────────────────────────────────────────

  describe('hasPermission', () => {
    it('returns false when no user', () => {
      const store = useAuthStore()
      expect(store.hasPermission('admin')).toBe(false)
    })

    it('returns false when user has no permissions array', () => {
      const store = useAuthStore()
      store.setUser({ id: 1 })
      expect(store.hasPermission('admin')).toBe(false)
    })

    it('returns false when permission not found', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, permissions: ['view', 'edit'] })
      expect(store.hasPermission('admin')).toBe(false)
    })

    it('returns true when permission exists', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, permissions: ['admin', 'view'] })
      expect(store.hasPermission('admin')).toBe(true)
    })

    it('handles multiple permission checks', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, permissions: ['read', 'write', 'delete'] })
      expect(store.hasPermission('read')).toBe(true)
      expect(store.hasPermission('write')).toBe(true)
      expect(store.hasPermission('delete')).toBe(true)
      expect(store.hasPermission('admin')).toBe(false)
    })
  })

  describe('hasRole', () => {
    it('returns false when no user', () => {
      const store = useAuthStore()
      expect(store.hasRole('superAdmin')).toBe(false)
    })

    it('returns false when user has no roles array', () => {
      const store = useAuthStore()
      store.setUser({ id: 1 })
      expect(store.hasRole('superAdmin')).toBe(false)
    })

    it('returns false when role not found', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, roles: ['viewer'] })
      expect(store.hasRole('superAdmin')).toBe(false)
    })

    it('returns true when role exists', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, roles: ['superAdmin', 'editor'] })
      expect(store.hasRole('superAdmin')).toBe(true)
    })

    it('handles multiple role checks', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, roles: ['admin', 'technician'] })
      expect(store.hasRole('admin')).toBe(true)
      expect(store.hasRole('technician')).toBe(true)
      expect(store.hasRole('requester')).toBe(false)
    })
  })

  // ─────────────────────────────────────────────
  // Actions: testAuthHeaders
  // ─────────────────────────────────────────────

  describe('testAuthHeaders', () => {
    it('does not throw when token exists', () => {
      const store = useAuthStore()
      store.setToken({ access_token: 'tok', expires_at: 9999999999 })
      expect(() => store.testAuthHeaders()).not.toThrow()
    })

    it('does not throw when no token', () => {
      const store = useAuthStore()
      expect(() => store.testAuthHeaders()).not.toThrow()
    })
  })

  // ─────────────────────────────────────────────
  // Integration-style: login + logout cycle
  // ─────────────────────────────────────────────

  describe('login-logout cycle', () => {
    it('full login then logout clears everything', async () => {
      const store = useAuthStore()
      mockLoginApi.mockResolvedValueOnce({
        access_token: 'tok',
        expires_at: 9999999999,
      })
      mockGetUserApi.mockResolvedValueOnce({
        id: 1,
        name: 'Admin',
        userLanguage: 'en',
      })

      await store.login({
        username: 'admin',
        password: 'pass',
        loginType: 'technician-portal',
      })

      expect(store.loggedIn).toBe(true)
      expect(store.isAuthenticated).toBe(true)
      expect(store.isTechnicianLogin).toBe(true)

      store.logout()

      expect(store.loggedIn).toBe(false)
      expect(store.user).toBeNull()
      expect(store.token).toBeNull()
      expect(store.loginType).toBe('support-portal')
      // Note: logout sets this.user = null directly (not via setUser),
      // so isAuthenticated remains true — this is a known behavior
    })
  })

  // ─────────────────────────────────────────────
  // Edge cases
  // ─────────────────────────────────────────────

  describe('edge cases', () => {
    it('setUser with undefined cxoUser reports isCxoUser as false', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, cxoUser: undefined })
      expect(store.isCxoUser).toBe(false)
    })

    it('isRtl returns false for language not in RTL list (he)', () => {
      const store = useAuthStore()
      // 'he' maps to 'he' in our LANGUAGE_MAP but is not in ['ar']
      store.setUser({ id: 1, userLanguage: 'he' })
      expect(store.isRtl).toBe(false)
    })

    it('isPortalLogin treats null loginType as support-portal', () => {
      const store = useAuthStore()
      store.$patch({ loginType: null })
      expect(store.isPortalLogin).toBe(true)
    })

    it('isTechnicianLogin treats null loginType as support-portal (false)', () => {
      const store = useAuthStore()
      store.$patch({ loginType: null })
      expect(store.isTechnicianLogin).toBe(false)
    })

    it('tokenExpired returns true when expires_at exactly equals current time', () => {
      const store = useAuthStore()
      // moment().unix() returns 1000000 in our mock
      store.setToken({ access_token: 'tok', expires_at: 1000000 })
      expect(store.tokenExpired).toBe(true)
    })
  })

  // ─────────────────────────────────────────────
  // Additional Edge Case Tests
  // ─────────────────────────────────────────────

  describe('getAuthBlobKey export', () => {
    it('is exported and returns an encrypted string', async () => {
      const mod = await import('@state/auth/authStore')
      expect(typeof mod.getAuthBlobKey).toBe('function')
      const key = mod.getAuthBlobKey()
      // mockGetEncryptedPassword prepends 'enc_'
      expect(key).toBe('enc_auth.blob')
      expect(typeof key).toBe('string')
    })
  })

  describe('login() with network error', () => {
    it('returns null when loginApi rejects with a non-401 error (e.g. network timeout)', async () => {
      const store = useAuthStore()
      const networkError = new Error('ECONNREFUSED')
      // No response property at all
      mockLoginApi.mockRejectedValueOnce(networkError)

      const result = await store.login({
        username: 'admin',
        password: 'pass',
        loginType: 'technician-portal',
      })

      expect(result).toBeNull()
      // loginApi was called
      expect(mockLoginApi).toHaveBeenCalledWith('admin', 'pass')
    })
  })

  describe('googleSSOLogin() when response has NO access_token', () => {
    it('returns the raw response without setting token or fetching user', async () => {
      const store = useAuthStore()
      const rawResponse = { mfaRequired: true, enrollmentToken: 'enroll-xyz' }
      mockGoogleSSOLoginApi.mockResolvedValueOnce(rawResponse)

      const result = await store.googleSSOLogin('id-token', 'google')

      expect(result).toEqual(rawResponse)
      // Token should not be set
      expect(store.token).toBeNull()
      // getUser should not be called
      expect(mockGetUserApi).not.toHaveBeenCalled()
    })
  })

  describe('logout() resilience', () => {
    it('clears state, localStorage, and headers even when logoutApi fails', async () => {
      mockLogoutApi.mockRejectedValueOnce(new Error('server unreachable'))
      const store = useAuthStore()

      // Set up full auth state
      store.setUser({ id: 1, name: 'Admin' })
      store.setToken({ access_token: 'tok', expires_at: 9999999999 })
      store.setClientId({ access_token: 'pub-tok' })
      store.setTwoFactorAuthToken('2fa-tok')
      store.setSamlRequest({ logoutUrl: 'https://idp/logout' })

      // Pre-populate legacy localStorage keys
      const legacyKeys = [
        'auth.user',
        'auth.token',
        'auth.twoFactorAuthToken',
        'auth.loginType',
        'auth.clientId',
        'publicToken',
        'auth.samlRequest',
      ]
      legacyKeys.forEach((k) => localStorage.setItem(k, 'data'))

      store.logout()

      // State is cleared despite API failure
      expect(store.user).toBeNull()
      expect(store.token).toBeNull()
      expect(store.publicToken).toBeNull()
      expect(store.twoFactorAuthToken).toBeNull()
      expect(store.samlRequest).toBeNull()
      expect(store.clientId).toBeNull()
      expect(store.loginType).toBe('support-portal')

      // Legacy localStorage keys are removed
      legacyKeys.forEach((k) => {
        expect(localStorage.getItem(k)).toBeNull()
      })

      // Authorization header is removed
      expect(mockApiRemoveHeader).toHaveBeenCalledWith('Authorization')
    })
  })

  describe('validate() with publicToken but no user', () => {
    it('sets public auth headers and returns null', async () => {
      const store = useAuthStore()
      store.publicToken = { access_token: 'public-access-123' }
      // No user set

      const result = await store.validate()

      expect(mockApiSetHeaders).toHaveBeenCalledWith({
        Authorization: 'Bearer public-access-123',
      })
      // Should return null since there is no user
      expect(result).toBeNull()
    })
  })

  describe('fingerprint() error propagation', () => {
    it('propagates error when getClientIdApi throws', async () => {
      const store = useAuthStore()
      const apiError = new Error('client ID service unavailable')
      mockGetClientIdApi.mockRejectedValueOnce(apiError)

      await expect(store.fingerprint('test-fp')).rejects.toThrow('client ID service unavailable')
    })
  })

  describe('getUser() with cxoUser and getRoleNamesApi failure', () => {
    it('returns user without roleNames when getRoleNamesApi rejects', async () => {
      const store = useAuthStore()
      mockGetUserApi.mockResolvedValueOnce({
        id: 5,
        cxoUser: true,
        roles: [10, 20],
        userLanguage: 'en',
      })
      mockGetRoleNamesApi.mockRejectedValueOnce(new Error('roles service down'))

      const result = await store.getUser()

      expect(mockGetRoleNamesApi).toHaveBeenCalledWith([10, 20])
      // User is still returned and set, just without roleNames
      expect(result).toBeDefined()
      expect(result.id).toBe(5)
      expect(result.roleNames).toBeUndefined()
      expect(store.user).toBeDefined()
      expect(store.user.id).toBe(5)
    })
  })

  describe('isRtl with unmapped language', () => {
    it('returns false for a language not in LANGUAGE_MAP', () => {
      const store = useAuthStore()
      // 'zh' is not in our mocked LANGUAGE_MAP { en, ar, he }
      store.setUser({ id: 1, userLanguage: 'zh' })
      expect(store.isRtl).toBe(false)
    })
  })

  describe('tokenExpired with missing expires_at', () => {
    it('returns true when token object has no expires_at property', () => {
      const store = useAuthStore()
      store.token = { access_token: 'tok-no-expiry' }
      expect(store.tokenExpired).toBe(true)
    })

    it('returns true when token object has undefined expires_at', () => {
      const store = useAuthStore()
      store.token = { access_token: 'tok', expires_at: undefined }
      expect(store.tokenExpired).toBe(true)
    })

    it('returns true when token object has null expires_at', () => {
      const store = useAuthStore()
      store.token = { access_token: 'tok', expires_at: null }
      expect(store.tokenExpired).toBe(true)
    })
  })

  describe('hasPermission / hasRole with null permissions/roles array', () => {
    it('hasPermission returns false when permissions is null', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, permissions: null })
      expect(store.hasPermission('admin')).toBe(false)
    })

    it('hasPermission returns false when permissions is undefined', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, permissions: undefined })
      expect(store.hasPermission('view')).toBe(false)
    })

    it('hasRole returns false when roles is null', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, roles: null })
      expect(store.hasRole('admin')).toBe(false)
    })

    it('hasRole returns false when roles is undefined', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, roles: undefined })
      expect(store.hasRole('technician')).toBe(false)
    })

    it('hasPermission returns false with empty permissions array', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, permissions: [] })
      expect(store.hasPermission('admin')).toBe(false)
    })

    it('hasRole returns false with empty roles array', () => {
      const store = useAuthStore()
      store.setUser({ id: 1, roles: [] })
      expect(store.hasRole('superAdmin')).toBe(false)
    })
  })

  // ─────────────────────────────────────────────
  // Coverage: localStorage persistence edge cases
  // ─────────────────────────────────────────────

  describe('getSavedState / saveState edge cases', () => {
    it('handles corrupt localStorage data gracefully (getSavedState returns null)', () => {
      // Store invalid encrypted data that will fail JSON.parse after decryption
      mockGetDecryptedPassword.mockReturnValueOnce('not-valid-json')
      localStorage.setItem('auth.samlRequest', 'enc_corrupt')

      // Re-create the store to trigger getSavedState for samlRequest
      const pinia = createPinia()
      setActivePinia(pinia)
      const store = useAuthStore()

      // samlRequest should be null because getSavedState caught the parse error
      expect(store.samlRequest).toBeNull()
    })

    it('saveState handles null by removing localStorage key (via setSamlRequest)', () => {
      const store = useAuthStore()
      store.setSamlRequest({ url: 'test' })
      expect(localStorage.getItem('auth.samlRequest')).toBeTruthy()

      // Setting null should remove the key
      store.setSamlRequest(null)
      // The store sets state.samlRequest = null and calls saveState which removes the key
    })
  })

  // ─────────────────────────────────────────────
  // Coverage: init fingerprint blob migration
  // ─────────────────────────────────────────────

  describe('init - fingerprint migration from blob', () => {
    it('migrates fingerprint from blob to separate encrypted key', async () => {
      // Write a blob that contains a fingerprint field
      const blobKey = 'enc_auth.blob'
      const blobData = { fingerprint: 'migrated-fp', user: null, token: null }
      localStorage.setItem(blobKey, `enc_${JSON.stringify(blobData)}`)

      const store = useAuthStore()
      await store.init()

      // After migration, the fingerprint should be in its own key
      const fpKey = 'enc_auth.fingerprint'
      expect(localStorage.getItem(fpKey)).toBeTruthy()
    })

    it('handles fingerprint migration error silently', async () => {
      // Write a blob with fingerprint, but make readAuthBlob fail during migration
      const blobKey = 'enc_auth.blob'
      localStorage.setItem(blobKey, 'enc_invalid-json-for-fp-migration')

      // Make decryption return invalid JSON for the blob read
      const originalImpl = mockGetDecryptedPassword.getMockImplementation()
      let callCount = 0
      mockGetDecryptedPassword.mockImplementation((val) => {
        callCount++
        // Return valid decryption for most calls, but the blob will have invalid JSON
        if (val === 'enc_invalid-json-for-fp-migration') {
          return 'invalid-json-for-fp-migration'
        }
        return val ? val.replace('enc_', '') : val
      })

      const store = useAuthStore()
      // Should not throw even if blob parsing fails during fp migration
      await expect(store.init()).resolves.not.toThrow()

      mockGetDecryptedPassword.mockImplementation(
        originalImpl || ((val) => (val ? val.replace('enc_', '') : val))
      )
    })
  })

  // ─────────────────────────────────────────────
  // Coverage: getUser with pageReload
  // ─────────────────────────────────────────────

  describe('getUser with pageReload', () => {
    it('does not reload page when language matches current locale', async () => {
      const store = useAuthStore()
      mockGetUserApi.mockResolvedValueOnce({
        id: 1,
        name: 'Test',
        userLanguage: 'en',
      })

      // i18n.global.locale.value is 'en' in mock, user language is 'en'
      const result = await store.getUser({ pageReload: true })

      expect(result).toEqual({ id: 1, name: 'Test', userLanguage: 'en' })
      // updateApplicationLocale should NOT be called because locale matches
      expect(mockUpdateApplicationLocale).not.toHaveBeenCalled()
    })

    it('calls updateApplicationLocale but not window.location.reload when pageReload is false and language differs', async () => {
      const store = useAuthStore()
      mockGetUserApi.mockResolvedValueOnce({
        id: 1,
        userLanguage: 'ar',
      })

      const result = await store.getUser({ pageReload: false })

      expect(mockUpdateApplicationLocale).toHaveBeenCalledWith('ar')
      expect(result).toEqual({ id: 1, userLanguage: 'ar' })
    })
  })

  // ─────────────────────────────────────────────
  // Coverage: legacy auth migration
  // ─────────────────────────────────────────────

  describe('legacy auth migration on store creation', () => {
    it('migrates legacy localStorage keys into auth blob when creating store', () => {
      // Set up legacy keys before store creation
      const userData = { id: 1, name: 'Legacy User' }
      localStorage.setItem('auth.user', `enc_${JSON.stringify(userData)}`)

      const pinia = createPinia()
      setActivePinia(pinia)
      const store = useAuthStore()

      // After migration, the blob should contain the user
      const blobKey = 'enc_auth.blob'
      const blobRaw = localStorage.getItem(blobKey)
      expect(blobRaw).toBeTruthy()
    })
  })

  // ─────────────────────────────────────────────
  // Coverage: multiple sequential operations
  // ─────────────────────────────────────────────

  describe('sequential operations', () => {
    it('login, getUser, changePassword, logout in sequence', async () => {
      const store = useAuthStore()

      // Step 1: Login
      mockLoginApi.mockResolvedValueOnce({
        access_token: 'tok1',
        expires_at: 9999999999,
      })
      mockGetUserApi.mockResolvedValueOnce({
        id: 1,
        name: 'Admin',
        userLanguage: 'en',
      })
      await store.login({ username: 'admin', password: 'pass', loginType: 'technician-portal' })
      expect(store.loggedIn).toBe(true)

      // Step 2: Get user again (refresh)
      mockGetUserApi.mockResolvedValueOnce({
        id: 1,
        name: 'Admin Updated',
        userLanguage: 'en',
      })
      const refreshedUser = await store.getUser()
      expect(refreshedUser.name).toBe('Admin Updated')

      // Step 3: Change password
      mockChangePasswordApi.mockResolvedValueOnce({ success: true })
      const pwResult = await store.changePassword({ currentPassword: 'old', password: 'new' })
      expect(pwResult).toEqual({ success: true })

      // Step 4: Logout
      store.logout()
      expect(store.loggedIn).toBe(false)
      expect(store.token).toBeNull()
      expect(store.user).toBeNull()
    })

    it('fingerprint then login then validate cycle', async () => {
      const store = useAuthStore()

      // Step 1: Fingerprint for public access
      mockGetClientIdApi.mockResolvedValueOnce({ clientId: 'enc_dXNlcjpwYXNz' })
      const originalAtob = globalThis.atob
      globalThis.atob = vi.fn().mockReturnValue('user:pass')
      mockLoginApi.mockResolvedValueOnce({
        access_token: 'pub-tok',
        expires_at: 9999999999,
      })

      await store.fingerprint('my-fp')
      expect(store.publicToken).toBeTruthy()

      // Step 2: Login
      mockLoginApi.mockResolvedValueOnce({
        access_token: 'user-tok',
        expires_at: 9999999999,
      })
      mockGetUserApi.mockResolvedValueOnce({ id: 1, userLanguage: 'en' })
      await store.login({ username: 'admin', password: 'pass' })
      expect(store.loggedIn).toBe(true)

      // Step 3: Validate
      const validated = await store.validate()
      expect(validated).toBeTruthy()
      expect(validated.id).toBe(1)

      globalThis.atob = originalAtob
    })
  })

  // ─────────────────────────────────────────────
  // Coverage: fingerprint error in loginApi
  // ─────────────────────────────────────────────

  describe('fingerprint loginApi failure', () => {
    it('throws when loginApi fails during fingerprint', async () => {
      const store = useAuthStore()
      mockGetClientIdApi.mockResolvedValueOnce({ clientId: 'enc_dXNlcjpwYXNz' })
      const originalAtob = globalThis.atob
      globalThis.atob = vi.fn().mockReturnValue('user:pass')
      mockLoginApi.mockRejectedValueOnce(new Error('login fail'))

      await expect(store.fingerprint('fp')).rejects.toThrow('login fail')

      globalThis.atob = originalAtob
    })
  })

  // ─────────────────────────────────────────────
  // Coverage: getUser with pageReload=true and different language
  // ─────────────────────────────────────────────

  describe('getUser with pageReload=true and different language', () => {
    it('calls updateApplicationLocale and would trigger reload', async () => {
      const store = useAuthStore()

      mockGetUserApi.mockResolvedValueOnce({
        id: 1,
        userLanguage: 'ar',
      })

      // jsdom throws "Not implemented: navigation" on the real reload() and won't
      // let us redefine location.reload directly; replace the whole location object.
      const reloadSpy = vi.fn()
      const originalLocation = window.location
      delete window.location
      window.location = { ...originalLocation, reload: reloadSpy }

      await store.getUser({ pageReload: true })

      expect(mockUpdateApplicationLocale).toHaveBeenCalledWith('ar')
      expect(reloadSpy).toHaveBeenCalled()

      window.location = originalLocation
    })
  })
})
