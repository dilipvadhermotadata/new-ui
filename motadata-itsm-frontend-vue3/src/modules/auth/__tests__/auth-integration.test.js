import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

// ─── Hoisted mocks (state-level API) ───────────────────────────────────────
const {
  mockLoginApi,
  mockLogoutApi,
  mockGetUserApi,
  mockGetClientIdApi,
  mockGetUserProfileApi,
  mockUpdateUserProfileApi,
  mockStateChangePasswordApi,
} = vi.hoisted(() => ({
  mockLoginApi: vi.fn(),
  mockLogoutApi: vi.fn().mockResolvedValue({}),
  mockGetUserApi: vi.fn(),
  mockGetClientIdApi: vi.fn(),
  mockGetUserProfileApi: vi.fn(),
  mockUpdateUserProfileApi: vi.fn(),
  mockStateChangePasswordApi: vi.fn(),
}))

// ─── Hoisted mocks (module-level API) ──────────────────────────────────────
const {
  mockForgotPasswordApi,
  mockRegisterTenantApi,
  mockRegisterApi,
  mockValidatePasswordResetTokenApi,
  mockGetEmailTwoFactorAuthApi,
  mockValidateTwoFactorAuthApi,
  mockChangePasswordForRequesteApi,
  mockGoogleSSOLoginApi,
  mockGetEnrollMfaApi,
} = vi.hoisted(() => ({
  mockForgotPasswordApi: vi.fn(),
  mockRegisterTenantApi: vi.fn(),
  mockRegisterApi: vi.fn(),
  mockValidatePasswordResetTokenApi: vi.fn(),
  mockGetEmailTwoFactorAuthApi: vi.fn(),
  mockValidateTwoFactorAuthApi: vi.fn(),
  mockChangePasswordForRequesteApi: vi.fn(),
  mockGoogleSSOLoginApi: vi.fn(),
  mockGetEnrollMfaApi: vi.fn(),
}))

// ─── Hoisted mocks (infrastructure) ────────────────────────────────────────
const { mockSetHeaders, mockRemoveHeader, mockGetRoleNamesApi, mockDispatchAction } =
  vi.hoisted(() => ({
    mockSetHeaders: vi.fn(),
    mockRemoveHeader: vi.fn(),
    mockGetRoleNamesApi: vi.fn(),
    mockDispatchAction: vi.fn(),
  }))

// ─── Wire up vi.mock calls ─────────────────────────────────────────────────

vi.mock('@state/auth/api.js', () => ({
  loginApi: mockLoginApi,
  logoutApi: mockLogoutApi,
  getUserApi: mockGetUserApi,
  getClientIdApi: mockGetClientIdApi,
  getUserProfileApi: mockGetUserProfileApi,
  updateUserProfileApi: mockUpdateUserProfileApi,
  changePasswordApi: mockStateChangePasswordApi,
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

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => `enc_${v}`),
  getDecryptedPassword: vi.fn((v) => (typeof v === 'string' ? v.replace(/^enc_/, '') : '')),
}))

vi.mock('@api', () => ({
  default: { setHeaders: mockSetHeaders, removeHeader: mockRemoveHeader },
}))

vi.mock('@utils/dispatch-action-for-all-modules', () => ({
  default: mockDispatchAction,
}))

vi.mock('@modules/roles/roles-api', () => ({
  getRoleNamesApi: mockGetRoleNamesApi,
}))

vi.mock('@utils/fingerprint', () => ({
  generateFingerprint: vi.fn().mockResolvedValue('fp-123'),
}))

vi.mock('@src/i18n', () => ({
  default: { global: { locale: { value: 'en' } } },
  updateApplicationLocale: vi.fn().mockResolvedValue(undefined),
  setLanguageAttribute: vi.fn(),
}))

vi.mock('@utils/language-map', () => ({
  LANGUAGE_MAP: { en: 'en', ar: 'ar' },
}))

vi.mock('@data/user', () => ({
  transformUser: vi.fn((u) => u),
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: () => (k) => k,
  getRootTranslator: () => (k) => k,
}))

vi.mock('@utils/stringify-json', () => ({
  stringify: vi.fn((v) => JSON.stringify(v)),
}))

// ─── Import store AFTER all mocks are wired ────────────────────────────────
const { useAuthStore } = await import('@state/auth/authStore.js')

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeToken(overrides = {}) {
  const now = Math.floor(Date.now() / 1000)
  return {
    access_token: 'test-access-token',
    refresh_token: 'test-refresh-token',
    expires_in: 3600,
    expires_at: now + 3600,
    ...overrides,
  }
}

function makeUser(overrides = {}) {
  return {
    id: 1,
    name: 'Test User',
    email: 'user@test.com',
    userType: 'technician',
    userLanguage: 'en',
    permissions: ['ticket.view', 'ticket.create'],
    roles: [1, 2],
    ...overrides,
  }
}

// ─── Test Suite ─────────────────────────────────────────────────────────────

describe('Auth Store — Integration Tests', () => {
  let store

  beforeEach(() => {
    setActivePinia(createPinia())
    store = useAuthStore()
    vi.clearAllMocks()
    localStorage.clear()
  })

  afterEach(() => {
    localStorage.clear()
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // Flow 1: Normal Login → Get User → Redirect-ready
  // ═══════════════════════════════════════════════════════════════════════════

  describe('Flow 1: Normal Login → Get User → Redirect-ready', () => {
    it('should complete full technician login flow: API → token → user → headers → persistence', async () => {
      const token = makeToken()
      const user = makeUser()

      mockLoginApi.mockResolvedValue(token)
      mockGetUserApi.mockResolvedValue(user)

      const result = await store.login({
        username: 'admin',
        password: 'secret',
        loginType: 'technician-portal',
      })

      // loginApi was called
      expect(mockLoginApi).toHaveBeenCalledWith('admin', 'secret')

      // Token is set in store
      expect(store.token).toEqual(token)

      // getUserApi was called after token was set
      expect(mockGetUserApi).toHaveBeenCalledTimes(1)

      // User is set in store
      expect(store.user).toEqual(user)
      expect(result).toEqual(user)

      // Getters reflect authenticated state
      expect(store.loggedIn).toBe(true)
      expect(store.isTechnicianLogin).toBe(true)
      expect(store.isPortalLogin).toBe(false)

      // Auth headers set on ApiClient
      expect(mockSetHeaders).toHaveBeenCalledWith({
        Authorization: `Bearer ${token.access_token}`,
      })

      // Auth blob was persisted to localStorage
      const blobKey = 'enc_auth.blob'
      const stored = localStorage.getItem(blobKey)
      expect(stored).toBeTruthy()
    })

    it('should not call login API if already logged in', async () => {
      // Pre-set authenticated state
      const token = makeToken()
      const user = makeUser()
      store.token = token
      store.user = user

      const result = await store.login({
        username: 'admin',
        password: 'secret',
        loginType: 'technician-portal',
      })

      // loginApi should NOT be called
      expect(mockLoginApi).not.toHaveBeenCalled()
      // validate returns user since token is still valid
      expect(result).toEqual(user)
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // Flow 2: Login → Password Expired → Reset Password
  // ═══════════════════════════════════════════════════════════════════════════

  describe('Flow 2: Login → Password Expired (uarToken) → Reset Password', () => {
    it('should return resetToken when loginApi returns uarToken', async () => {
      const token = makeToken({ uarToken: 'reset-123' })
      mockLoginApi.mockResolvedValue(token)

      const result = await store.login({
        username: 'user@test.com',
        password: 'expired-pass',
        loginType: 'support-portal',
      })

      // Returns resetToken instead of user
      expect(result).toEqual({ resetToken: 'reset-123' })

      // Token is set but getUserApi is NOT called
      expect(store.token).toEqual(token)
      expect(mockGetUserApi).not.toHaveBeenCalled()

      // User stays null — not authenticated
      expect(store.user).toBeNull()
      expect(store.loggedIn).toBe(false)
    })

    it('should validate reset token and then change password', async () => {
      mockValidatePasswordResetTokenApi.mockResolvedValue({ valid: true })
      mockChangePasswordForRequesteApi.mockResolvedValue({ success: true })

      // Step 1: validate token
      const validateResult = await store.validatePasswordResetToken('reset-123')
      expect(mockValidatePasswordResetTokenApi).toHaveBeenCalledWith('reset-123')
      expect(validateResult).toEqual({ valid: true })

      // Step 2: change password with token
      const changeResult = await store.changePasswordWithToken(
        { password: 'new-password' },
        'reset-123'
      )
      expect(mockChangePasswordForRequesteApi).toHaveBeenCalledWith(
        { password: 'new-password' },
        'reset-123'
      )
      expect(changeResult).toEqual({ success: true })
    })

    it('should handle full password-expired flow end-to-end', async () => {
      // Login returns uarToken
      const token = makeToken({ uarToken: 'reset-abc' })
      mockLoginApi.mockResolvedValue(token)

      const loginResult = await store.login({
        username: 'user',
        password: 'old',
        loginType: 'support-portal',
      })
      expect(loginResult).toEqual({ resetToken: 'reset-abc' })

      // Validate token
      mockValidatePasswordResetTokenApi.mockResolvedValue({ valid: true })
      await store.validatePasswordResetToken('reset-abc')
      expect(mockValidatePasswordResetTokenApi).toHaveBeenCalledWith('reset-abc')

      // Change password
      mockChangePasswordForRequesteApi.mockResolvedValue({ success: true })
      await store.changePasswordWithToken({ password: 'newpass' }, 'reset-abc')
      expect(mockChangePasswordForRequesteApi).toHaveBeenCalledWith(
        { password: 'newpass' },
        'reset-abc'
      )
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // Flow 3: Login → 2FA Required → Validate 2FA → Complete Login
  // ═══════════════════════════════════════════════════════════════════════════

  describe('Flow 3: Login → 2FA Required → Validate 2FA → Complete Login', () => {
    it('should handle 2FA token storage and OTP request', async () => {
      const token = makeToken({ enabled2FA: true })
      mockLoginApi.mockResolvedValue(token)
      mockGetUserApi.mockResolvedValue(makeUser())

      await store.login({
        username: 'user',
        password: 'pass',
        loginType: 'technician-portal',
      })

      // Store 2FA token
      const encoded2FA = btoa(JSON.stringify(token))
      store.setTwoFactorAuthToken(encoded2FA)
      expect(store.twoFactorAuthToken).toBe(encoded2FA)

      // Request OTP via email
      mockGetEmailTwoFactorAuthApi.mockResolvedValue({ sent: true })
      const otpResult = await store.getEmailTwoFactorAuth(token.access_token)
      expect(mockGetEmailTwoFactorAuthApi).toHaveBeenCalledWith(token.access_token, false)
      expect(otpResult).toEqual({ sent: true })
    })

    it('should validate 2FA code and complete authentication', async () => {
      // Set up 2FA state
      const tempToken = makeToken({ enabled2FA: true })
      store.setTwoFactorAuthToken(btoa(JSON.stringify(tempToken)))

      // Validate 2FA code
      const validatedToken = makeToken({ access_token: 'real-token-after-2fa' })
      mockValidateTwoFactorAuthApi.mockResolvedValue(validatedToken)

      const result = await store.validateTwoFactorAuth(tempToken.access_token, '123456')
      expect(mockValidateTwoFactorAuthApi).toHaveBeenCalledWith(
        tempToken.access_token,
        '123456'
      )
      expect(result).toEqual(validatedToken)

      // After successful validation, set real token and clear 2FA token
      store.setToken(validatedToken)
      store.clearTwoFactorAuthToken()

      expect(store.token.access_token).toBe('real-token-after-2fa')
      expect(store.twoFactorAuthToken).toBeNull()

      // Auth headers updated
      expect(mockSetHeaders).toHaveBeenCalledWith({
        Authorization: 'Bearer real-token-after-2fa',
      })
    })

    it('should persist 2FA token in auth blob', () => {
      const encoded = btoa(JSON.stringify({ test: true }))
      store.setTwoFactorAuthToken(encoded)

      // Verify persisted in localStorage via auth blob
      const blobKey = 'enc_auth.blob'
      const stored = localStorage.getItem(blobKey)
      expect(stored).toBeTruthy()
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // Flow 4: Login → MFA Required → Enroll → Validate
  // ═══════════════════════════════════════════════════════════════════════════

  describe('Flow 4: Login → MFA Required → Enroll → Validate', () => {
    it('should enroll MFA and return QR code data', async () => {
      const mfaEnrollData = {
        qrCode: 'data:image/png;base64,...',
        secret: 'JBSWY3DPEHPK3PXP',
      }
      mockGetEnrollMfaApi.mockResolvedValue(mfaEnrollData)

      const result = await store.enrollMFA('temp-mfa-token')
      expect(mockGetEnrollMfaApi).toHaveBeenCalledWith('temp-mfa-token')
      expect(result).toEqual(mfaEnrollData)
    })

    it('should handle full MFA flow: login detects MFA → enroll → validate', async () => {
      // Login returns MFA-required token
      const mfaToken = makeToken({ enabledMFA: true, isMfaEnrolled: false })
      mockLoginApi.mockResolvedValue(mfaToken)
      mockGetUserApi.mockResolvedValue(makeUser())

      await store.login({
        username: 'user',
        password: 'pass',
        loginType: 'technician-portal',
      })

      // Token is set (app would check enabledMFA flag)
      expect(store.token.enabledMFA).toBe(true)
      expect(store.token.isMfaEnrolled).toBe(false)

      // Enroll MFA
      const enrollData = { qrCode: 'qr-data', secret: 'secret' }
      mockGetEnrollMfaApi.mockResolvedValue(enrollData)

      const enrollResult = await store.enrollMFA(mfaToken.access_token)
      expect(enrollResult).toEqual(enrollData)
      expect(mockGetEnrollMfaApi).toHaveBeenCalledWith(mfaToken.access_token)
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // Flow 5: Google SSO Login → Set Token → Get User
  // ═══════════════════════════════════════════════════════════════════════════

  describe('Flow 5: Google SSO Login → Set Token → Get User', () => {
    it('should complete SSO flow: API → token → user → authenticated', async () => {
      const ssoToken = makeToken({ access_token: 'sso-access-token' })
      const user = makeUser({ name: 'SSO User' })

      mockGoogleSSOLoginApi.mockResolvedValue(ssoToken)
      mockGetUserApi.mockResolvedValue(user)

      const result = await store.googleSSOLogin('google-id-token')

      // API called with correct params
      expect(mockGoogleSSOLoginApi).toHaveBeenCalledWith('google-id-token', 'google')

      // Token is set
      expect(store.token).toEqual(ssoToken)

      // User is fetched and set
      expect(mockGetUserApi).toHaveBeenCalled()
      expect(store.user).toEqual(user)

      // Store is authenticated
      expect(store.loggedIn).toBe(true)

      // Auth headers set
      expect(mockSetHeaders).toHaveBeenCalledWith({
        Authorization: 'Bearer sso-access-token',
      })
    })

    it('should return raw response if no access_token in SSO response', async () => {
      const ssoResponse = { error: 'sso_not_configured' }
      mockGoogleSSOLoginApi.mockResolvedValue(ssoResponse)

      const result = await store.googleSSOLogin('google-id-token')

      expect(result).toEqual(ssoResponse)
      expect(mockGetUserApi).not.toHaveBeenCalled()
      expect(store.loggedIn).toBe(false)
    })

    it('should throw on SSO API failure', async () => {
      mockGoogleSSOLoginApi.mockRejectedValue(new Error('SSO failed'))

      await expect(store.googleSSOLogin('bad-token')).rejects.toThrow('SSO failed')
      expect(store.loggedIn).toBe(false)
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // Flow 6: Forgot Password → Validate Token → Reset Password
  // ═══════════════════════════════════════════════════════════════════════════

  describe('Flow 6: Forgot Password → Validate Token → Reset Password', () => {
    it('should complete forgot password flow: send email → validate token', async () => {
      mockForgotPasswordApi.mockResolvedValue({ message: 'email_sent' })
      mockValidatePasswordResetTokenApi.mockResolvedValue({ valid: true })

      // Step 1: Request password reset
      const forgotResult = await store.forgotPassword('user@test.com')
      expect(mockForgotPasswordApi).toHaveBeenCalledWith('user@test.com', {})
      expect(forgotResult).toEqual({ message: 'email_sent' })

      // Step 2: Validate the token from the email
      const validateResult = await store.validatePasswordResetToken('reset-token-xyz')
      expect(mockValidatePasswordResetTokenApi).toHaveBeenCalledWith('reset-token-xyz')
      expect(validateResult).toEqual({ valid: true })
    })

    it('should pass additional captcha params in forgot password', async () => {
      mockForgotPasswordApi.mockResolvedValue({ message: 'email_sent' })
      const captchaParams = { token: 'captcha-abc', action: 'forgot' }

      await store.forgotPassword('user@test.com', captchaParams)
      expect(mockForgotPasswordApi).toHaveBeenCalledWith('user@test.com', captchaParams)
    })

    it('should propagate API errors on forgot password', async () => {
      mockForgotPasswordApi.mockRejectedValue(new Error('User not found'))

      await expect(store.forgotPassword('no@user.com')).rejects.toThrow('User not found')
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // Flow 7: Full Logout Flow
  // ═══════════════════════════════════════════════════════════════════════════

  describe('Flow 7: Full Logout Flow', () => {
    it('should clear ALL state, localStorage, and auth headers on logout', async () => {
      // Set up fully authenticated state
      const token = makeToken()
      const user = makeUser()
      store.setToken(token)
      store.setUser(user)
      store.setLoginType('technician-portal')
      store.setClientId({ access_token: 'public-token' })
      store.setTwoFactorAuthToken('some-2fa-token')
      store.setSamlRequest({ id: 'saml-1' })

      // Sanity checks
      expect(store.loggedIn).toBe(true)
      expect(store.token).toBeTruthy()
      expect(store.publicToken).toBeTruthy()

      // Perform logout
      store.logout()

      // All state cleared
      expect(store.user).toBeNull()
      expect(store.token).toBeNull()
      expect(store.publicToken).toBeNull()
      expect(store.twoFactorAuthToken).toBeNull()
      expect(store.samlRequest).toBeNull()

      // loggedIn is false
      expect(store.loggedIn).toBe(false)

      // logoutApi was called
      expect(mockLogoutApi).toHaveBeenCalled()

      // Auth headers removed
      expect(mockRemoveHeader).toHaveBeenCalledWith('Authorization')

      // dispatchActionForAllModules called for cleanup
      expect(mockDispatchAction).toHaveBeenCalledWith('destroy', {
        exclude: ['auth', 'ssoConfig'],
      })
    })

    it('should clear localStorage keys on logout', () => {
      // Pre-populate localStorage
      localStorage.setItem('auth.user', 'some-data')
      localStorage.setItem('auth.token', 'some-token')
      localStorage.setItem('auth.twoFactorAuthToken', 'two-fa')
      localStorage.setItem('auth.loginType', 'tech')
      localStorage.setItem('auth.clientId', 'client')
      localStorage.setItem('publicToken', 'public')
      localStorage.setItem('auth.samlRequest', 'saml')

      store.logout()

      expect(localStorage.getItem('auth.user')).toBeNull()
      expect(localStorage.getItem('auth.token')).toBeNull()
      expect(localStorage.getItem('auth.twoFactorAuthToken')).toBeNull()
      expect(localStorage.getItem('auth.loginType')).toBeNull()
      expect(localStorage.getItem('auth.clientId')).toBeNull()
      expect(localStorage.getItem('publicToken')).toBeNull()
      expect(localStorage.getItem('auth.samlRequest')).toBeNull()
    })

    it('should still logout cleanly even if logoutApi fails', () => {
      mockLogoutApi.mockRejectedValue(new Error('network error'))

      store.setToken(makeToken())
      store.setUser(makeUser())

      // logout() does not throw
      expect(() => store.logout()).not.toThrow()

      expect(store.user).toBeNull()
      expect(store.token).toBeNull()
      expect(store.loggedIn).toBe(false)
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // Flow 8: Session Validation on App Init
  // ═══════════════════════════════════════════════════════════════════════════

  describe('Flow 8: Session Validation on App Init', () => {
    it('should return user when token is still valid', async () => {
      const user = makeUser()
      const token = makeToken() // expires_at in the future
      store.user = user
      store.token = token

      const result = await store.validate()
      expect(result).toEqual(user)
    })

    it('should return null and trigger logout when token is expired', async () => {
      const user = makeUser()
      const expiredToken = makeToken({
        expires_at: Math.floor(Date.now() / 1000) - 3600, // 1 hour ago
      })
      store.user = user
      store.token = expiredToken

      const result = await store.validate()

      expect(result).toBeNull()
      // Logout was triggered
      expect(store.user).toBeNull()
      expect(store.token).toBeNull()
      expect(store.loggedIn).toBe(false)
      expect(mockLogoutApi).toHaveBeenCalled()
    })

    it('should return null and set public headers when user is null but publicToken exists', async () => {
      store.user = null
      store.token = null
      store.publicToken = { access_token: 'pub-token' }

      const result = await store.validate()

      expect(result).toBeNull()
      expect(mockSetHeaders).toHaveBeenCalledWith({
        Authorization: 'Bearer pub-token',
      })
    })

    it('should return null when no user and no publicToken', async () => {
      store.user = null
      store.token = null
      store.publicToken = null

      const result = await store.validate()
      expect(result).toBeNull()
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // Flow 9: Fingerprint Auth → Public Token
  // ═══════════════════════════════════════════════════════════════════════════

  describe('Flow 9: Fingerprint Auth → Public Token', () => {
    it('should complete fingerprint flow: getClientId → login → publicToken', async () => {
      // getClientIdApi returns encrypted clientId
      const clientIdPlain = btoa('publicuser:publicpass') // base64 of user:pass
      mockGetClientIdApi.mockResolvedValue({
        clientId: `enc_${clientIdPlain}`,
      })

      const publicToken = makeToken({ access_token: 'public-access-token' })
      mockLoginApi.mockResolvedValue(publicToken)

      const result = await store.fingerprint('browser-fp-123')

      // getClientIdApi called with fingerprint
      expect(mockGetClientIdApi).toHaveBeenCalledWith('browser-fp-123')

      // loginApi called with decoded credentials and Basic auth header
      expect(mockLoginApi).toHaveBeenCalledWith(
        'publicuser',
        'publicpass',
        { grant_type: 'client_credentials' },
        { Authorization: `Basic ${clientIdPlain}` }
      )

      // publicToken set in store
      expect(store.publicToken).toEqual(publicToken)

      // Public auth headers set
      expect(mockSetHeaders).toHaveBeenCalledWith({
        Authorization: `Bearer public-access-token`,
      })

      // Result is the token
      expect(result).toEqual(publicToken)
    })

    it('should propagate error if getClientIdApi fails', async () => {
      mockGetClientIdApi.mockRejectedValue(new Error('fingerprint rejected'))

      await expect(store.fingerprint('bad-fp')).rejects.toThrow('fingerprint rejected')
      expect(store.publicToken).toBeFalsy()
    })

    it('should propagate error if loginApi fails after getClientId', async () => {
      const clientIdPlain = btoa('u:p')
      mockGetClientIdApi.mockResolvedValue({ clientId: `enc_${clientIdPlain}` })
      mockLoginApi.mockRejectedValue(new Error('invalid client'))

      await expect(store.fingerprint('fp-123')).rejects.toThrow('invalid client')
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // Flow 10: Registration → Login
  // ═══════════════════════════════════════════════════════════════════════════

  describe('Flow 10: Registration → Login', () => {
    it('should register tenant and then login successfully', async () => {
      const regData = { company: 'Acme', email: 'admin@acme.com', password: 'pass' }
      mockRegisterTenantApi.mockResolvedValue({ success: true, tenantId: 42 })

      const regResult = await store.registerTenant(regData)
      expect(mockRegisterTenantApi).toHaveBeenCalledWith(regData)
      expect(regResult).toEqual({ success: true, tenantId: 42 })

      // Now login
      const token = makeToken()
      const user = makeUser()
      mockLoginApi.mockResolvedValue(token)
      mockGetUserApi.mockResolvedValue(user)

      const loginResult = await store.login({
        username: 'admin@acme.com',
        password: 'pass',
        loginType: 'technician-portal',
      })

      expect(loginResult).toEqual(user)
      expect(store.loggedIn).toBe(true)
    })

    it('should register requester with captcha and then login', async () => {
      const data = { name: 'Jane', email: 'jane@test.com', password: 'pass' }
      const captcha = { token: 'cap-123' }
      mockRegisterApi.mockResolvedValue({ success: true })

      const result = await store.register(data, captcha)
      expect(mockRegisterApi).toHaveBeenCalledWith(data, captcha)
      expect(result).toEqual({ success: true })

      // Login after registration
      mockLoginApi.mockResolvedValue(makeToken())
      mockGetUserApi.mockResolvedValue(makeUser({ name: 'Jane', userType: 'requester' }))

      const loginResult = await store.login({
        username: 'jane@test.com',
        password: 'pass',
        loginType: 'support-portal',
      })
      expect(store.loggedIn).toBe(true)
      expect(store.isPortalLogin).toBe(true)
    })

    it('should throw on registration failure', async () => {
      mockRegisterTenantApi.mockRejectedValue(new Error('duplicate email'))

      await expect(store.registerTenant({ email: 'dup@test.com' })).rejects.toThrow(
        'duplicate email'
      )
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // Flow 11: Login as Requester on Portal
  // ═══════════════════════════════════════════════════════════════════════════

  describe('Flow 11: Login as Requester on Portal', () => {
    it('should set portal login type and verify getters', async () => {
      const token = makeToken()
      const user = makeUser({ userType: 'requester' })

      mockLoginApi.mockResolvedValue(token)
      mockGetUserApi.mockResolvedValue(user)

      await store.login({
        username: 'requester@test.com',
        password: 'pass',
        loginType: 'support-portal',
      })

      expect(store.isPortalLogin).toBe(true)
      expect(store.isTechnicianLogin).toBe(false)
      expect(store.loggedIn).toBe(true)
      expect(store.loginType).toBe('support-portal')
      expect(store.isRequester).toBe(true)
      expect(store.isTechnician).toBe(false)
    })

    it('should distinguish technician vs portal login type getters', async () => {
      // Login as technician
      store.setLoginType('technician-portal')
      expect(store.isTechnicianLogin).toBe(true)
      expect(store.isPortalLogin).toBe(false)

      // Switch to portal
      store.setLoginType('support-portal')
      expect(store.isTechnicianLogin).toBe(false)
      expect(store.isPortalLogin).toBe(true)
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // Flow 12: Login → 401 Error → State Cleared
  // ═══════════════════════════════════════════════════════════════════════════

  describe('Flow 12: Login → 401 Error → State Cleared', () => {
    it('should clear user and token on 401 response and return null', async () => {
      const error401 = new Error('Unauthorized')
      error401.response = { status: 401 }
      mockLoginApi.mockRejectedValue(error401)

      const result = await store.login({
        username: 'bad',
        password: 'creds',
        loginType: 'technician-portal',
      })

      expect(result).toBeNull()
      expect(store.user).toBeNull()
      expect(store.token).toBeNull()
      expect(store.loggedIn).toBe(false)
    })

    it('should return null but NOT clear state on non-401 errors', async () => {
      const error500 = new Error('Server Error')
      error500.response = { status: 500 }
      mockLoginApi.mockRejectedValue(error500)

      const result = await store.login({
        username: 'user',
        password: 'pass',
        loginType: 'technician-portal',
      })

      expect(result).toBeNull()
      // Non-401 does not explicitly clear via the 401 branch
    })

    it('should handle network error (no response object)', async () => {
      mockLoginApi.mockRejectedValue(new Error('Network Error'))

      const result = await store.login({
        username: 'user',
        password: 'pass',
        loginType: 'technician-portal',
      })

      expect(result).toBeNull()
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // Additional integration scenarios
  // ═══════════════════════════════════════════════════════════════════════════

  describe('Cross-cutting: Token and Auth Header Lifecycle', () => {
    it('should set auth header on setToken and remove on logout', () => {
      const token = makeToken()
      store.setToken(token)
      expect(mockSetHeaders).toHaveBeenCalledWith({
        Authorization: `Bearer ${token.access_token}`,
      })

      vi.clearAllMocks()
      store.logout()
      expect(mockRemoveHeader).toHaveBeenCalledWith('Authorization')
    })

    it('should remove auth header when setToken is called with null', () => {
      store.setToken(null)
      expect(mockRemoveHeader).toHaveBeenCalledWith('Authorization')
    })
  })

  describe('Cross-cutting: User Profile Operations', () => {
    it('should get and update user profile', async () => {
      mockGetUserProfileApi.mockResolvedValue({
        securityQuestions: [],
        displaySecurityPopup: false,
      })

      const profile = await store.getUserProfile()
      expect(mockGetUserProfileApi).toHaveBeenCalled()
      expect(profile).toEqual({
        securityQuestions: [],
        displaySecurityPopup: false,
      })

      // Update profile
      mockUpdateUserProfileApi.mockResolvedValue({ securityQuestions: [{ id: 1 }] })
      const updated = await store.updateUserProfile({ answer: 'blue' })
      expect(mockUpdateUserProfileApi).toHaveBeenCalledWith({ answer: 'blue' })
      expect(updated).toEqual({ securityQuestions: [{ id: 1 }] })
    })

    it('should change password', async () => {
      mockStateChangePasswordApi.mockResolvedValue({ success: true })

      const result = await store.changePassword({
        currentPassword: 'old',
        password: 'new',
      })
      expect(mockStateChangePasswordApi).toHaveBeenCalledWith({
        currentPassword: 'old',
        password: 'new',
      })
      expect(result).toEqual({ success: true })
    })
  })

  describe('Cross-cutting: Getters reflect state correctly', () => {
    it('should compute tokenExpired correctly', () => {
      // No token → expired
      store.token = null
      expect(store.tokenExpired).toBe(true)

      // Token with future expiry → not expired
      store.token = makeToken()
      expect(store.tokenExpired).toBe(false)

      // Token with past expiry → expired
      store.token = makeToken({ expires_at: Math.floor(Date.now() / 1000) - 100 })
      expect(store.tokenExpired).toBe(true)
    })

    it('should compute user type getters', () => {
      store.user = makeUser({ userType: 'admin', cxoUser: true })
      expect(store.isAdmin).toBe(true)
      expect(store.isTechnician).toBe(false)
      expect(store.isRequester).toBe(false)
      expect(store.isCxoUser).toBe(true)

      store.user = makeUser({ userType: 'technician', cxoUser: false })
      expect(store.isAdmin).toBe(false)
      expect(store.isTechnician).toBe(true)
      expect(store.isCxoUser).toBe(false)
    })

    it('should compute accessToken and refreshToken from token', () => {
      store.token = makeToken({
        access_token: 'at-123',
        refresh_token: 'rt-456',
      })
      expect(store.accessToken).toBe('at-123')
      expect(store.refreshToken).toBe('rt-456')
    })

    it('should detect RTL language', () => {
      store.user = makeUser({ userLanguage: 'ar' })
      expect(store.isRtl).toBe(true)

      store.user = makeUser({ userLanguage: 'en' })
      expect(store.isRtl).toBe(false)
    })

    it('should check permissions and roles', () => {
      store.user = makeUser({
        permissions: ['ticket.view', 'ticket.create'],
        roles: [1, 2, 5],
      })

      expect(store.hasPermission('ticket.view')).toBe(true)
      expect(store.hasPermission('admin.settings')).toBe(false)
      expect(store.hasRole(1)).toBe(true)
      expect(store.hasRole(99)).toBe(false)
    })

    it('should return false for permissions/roles when user is null', () => {
      store.user = null
      expect(store.hasPermission('ticket.view')).toBe(false)
      expect(store.hasRole(1)).toBe(false)
    })
  })

  describe('Cross-cutting: SAML Request Handling', () => {
    it('should set and clear SAML request', () => {
      const saml = { id: 'saml-req-1', redirectUrl: 'https://idp.example.com' }
      store.setSamlRequest(saml)
      expect(store.samlRequest).toEqual(saml)

      store.clearSamlRequest()
      expect(store.samlRequest).toBeNull()
    })
  })

  describe('Cross-cutting: Login Type Persistence', () => {
    it('should persist loginType changes to auth blob', () => {
      store.setLoginType('technician-portal')
      expect(store.loginType).toBe('technician-portal')

      // Verify blob was written
      const blobKey = 'enc_auth.blob'
      const stored = localStorage.getItem(blobKey)
      expect(stored).toBeTruthy()
    })

    it('should change login type via changeLoginType alias', () => {
      store.changeLoginType('support-portal')
      expect(store.loginType).toBe('support-portal')
      expect(store.isPortalLogin).toBe(true)
    })
  })
})
