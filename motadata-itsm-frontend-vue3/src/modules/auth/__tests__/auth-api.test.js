import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

// Mock dependencies
vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
}))
vi.mock('../helpers', () => ({
  transformRegisterData: vi.fn((data) => ({ ...data, transformed: true })),
}))
vi.mock('../config', () => ({
  default: {
    name: 'auth',
    translationKey: 'auth-module',
    routePrefix: '',
    routeNamePrefix: 'auth',
  },
}))

import {
  registerTenantApi,
  registerApi,
  forgotPasswordApi,
  changePasswordApi,
  validatePasswordResetTokenApi,
  getEmailTwoFactorAuthApi,
  validateTwoFactorAuthApi,
  changePasswordForRequesteApi,
  googleSSOLoginApi,
  getEnrollMfaApi,
  validateMultiFactorAuthApi,
  validateMultiFactorAuthRecoveryApi,
  validateMultiFactorAuthResetApi,
  checkIsExcludeSSOUserAPi,
  getSsoHandshakeApi,
  technicianSignupApi,
  getMtdtHandshakeTokenApi,
} from '@modules/auth/auth-api.js'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('Auth Module API Layer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── Registration APIs ──

  describe('registerTenantApi', () => {
    it('calls POST /public/register with transformed data', async () => {
      Api.post.mockResolvedValueOnce({})

      await registerTenantApi({ name: 'Tenant1' })

      expect(Api.post).toHaveBeenCalledWith(
        '/public/register',
        expect.objectContaining({ transformed: true }),
        { notify: false }
      )
    })
  })

  describe('registerApi', () => {
    it('calls POST /public/requester with captcha info', async () => {
      Api.post.mockResolvedValueOnce({})

      await registerApi({ name: 'User', email: 'u@test.com' }, { token: 'captcha123' })

      expect(Api.post).toHaveBeenCalledWith(
        '/public/requester',
        {
          name: 'User',
          email: 'u@test.com',
          captchaInfo: { token: 'captcha123' },
        },
        { notify: false }
      )
    })

    it('sends empty captchaInfo when no additional params', async () => {
      Api.post.mockResolvedValueOnce({})

      await registerApi({ name: 'User' })

      const payload = Api.post.mock.calls[0][1]
      expect(payload.captchaInfo).toEqual({})
    })
  })

  // ── Password APIs ──

  describe('forgotPasswordApi', () => {
    it('calls POST /public/user/resetPassword', async () => {
      Api.post.mockResolvedValueOnce({})

      await forgotPasswordApi('user@test.com')

      expect(Api.post).toHaveBeenCalledWith(
        '/public/user/resetPassword',
        { email: 'user@test.com', captchaInfo: {} },
        { notify: false }
      )
    })

    it('includes captcha params when provided', async () => {
      Api.post.mockResolvedValueOnce({})

      await forgotPasswordApi('user@test.com', { token: 'cap' })

      const payload = Api.post.mock.calls[0][1]
      expect(payload.captchaInfo).toEqual({ token: 'cap' })
    })
  })

  describe('changePasswordApi', () => {
    it('calls POST /public/user/changePassword with uarToken', async () => {
      Api.post.mockResolvedValueOnce({})

      await changePasswordApi({ password: 'newPass' }, 'reset-token-123')

      expect(Api.post).toHaveBeenCalledWith(
        '/public/user/changePassword',
        { password: 'newPass' },
        expect.objectContaining({
          params: { uarToken: 'reset-token-123' },
        })
      )
    })
  })

  describe('validatePasswordResetTokenApi', () => {
    it('calls GET /public/validateToken with uarToken param', async () => {
      Api.get.mockResolvedValueOnce({ valid: true })

      await validatePasswordResetTokenApi('token-abc')

      expect(Api.get).toHaveBeenCalledWith(
        '/public/validateToken',
        expect.objectContaining({
          params: { uarToken: 'token-abc' },
          notify: false,
        })
      )
    })
  })

  // ── Two-Factor Authentication APIs ──

  describe('getEmailTwoFactorAuthApi', () => {
    it('calls GET /email/2fa with mid token', async () => {
      Api.get.mockResolvedValueOnce({})

      await getEmailTwoFactorAuthApi('mid-token-123')

      expect(Api.get).toHaveBeenCalledWith('/email/2fa', {
        notify: false,
        headers: { Authorization: 'Bearer mid-token-123' },
      })
    })

    it('passes notify param when specified', async () => {
      Api.get.mockResolvedValueOnce({})

      await getEmailTwoFactorAuthApi('mid-123', true)

      expect(Api.get).toHaveBeenCalledWith('/email/2fa', {
        notify: true,
        headers: { Authorization: 'Bearer mid-123' },
      })
    })
  })

  describe('validateTwoFactorAuthApi', () => {
    it('calls GET /validate/2fa with code and token', async () => {
      Api.get.mockResolvedValueOnce({ access_token: 'real-token' })

      await validateTwoFactorAuthApi('mid-123', '654321')

      expect(Api.get).toHaveBeenCalledWith('/validate/2fa?validationcode=654321', {
        headers: { Authorization: 'Bearer mid-123' },
      })
    })

    it('encodes special characters in code', async () => {
      Api.get.mockResolvedValueOnce({})

      await validateTwoFactorAuthApi('mid', 'a&b=c')

      const url = Api.get.mock.calls[0][0]
      expect(url).toContain('validationcode=a%26b%3Dc')
    })
  })

  // ── Multi-Factor Authentication APIs ──

  describe('getEnrollMfaApi', () => {
    it('calls GET /mfa/enrollment with token', async () => {
      Api.get.mockResolvedValueOnce({ secretKey: 'abc' })

      await getEnrollMfaApi('mfa-token')

      expect(Api.get).toHaveBeenCalledWith('/mfa/enrollment', {
        notify: false,
        headers: { Authorization: 'Bearer mfa-token' },
      })
    })
  })

  describe('validateMultiFactorAuthApi', () => {
    it('calls GET /validate/mfa with code and token', async () => {
      Api.get.mockResolvedValueOnce({})

      await validateMultiFactorAuthApi('mid-123', '123456')

      expect(Api.get).toHaveBeenCalledWith('/validate/mfa?validationcode=123456', {
        headers: { Authorization: 'Bearer mid-123' },
      })
    })
  })

  describe('validateMultiFactorAuthRecoveryApi', () => {
    it('calls recovery code endpoint', async () => {
      Api.get.mockResolvedValueOnce({})

      await validateMultiFactorAuthRecoveryApi('mid-123', 'recovery-code')

      expect(Api.get).toHaveBeenCalledWith(
        '/validate/mfa/recoverycode?validationcode=recovery-code',
        { headers: { Authorization: 'Bearer mid-123' } }
      )
    })
  })

  describe('validateMultiFactorAuthResetApi', () => {
    it('calls reset OTP endpoint', async () => {
      Api.get.mockResolvedValueOnce({})

      await validateMultiFactorAuthResetApi('mid-123', 'reset-code')

      expect(Api.get).toHaveBeenCalledWith('/validate/mfaresetotp?validationcode=reset-code', {
        headers: { Authorization: 'Bearer mid-123' },
      })
    })
  })

  describe('MFA validation on the support portal', () => {
    it.each([
      [validateMultiFactorAuthApi, '/cportal/validate/mfa?validationcode=c1'],
      [validateMultiFactorAuthRecoveryApi, '/cportal/validate/mfa/recoverycode?validationcode=c1'],
      [validateMultiFactorAuthResetApi, '/cportal/validate/mfaresetotp?validationcode=c1'],
    ])('calls the cportal twin %#', async (fn, url) => {
      const { isPortalLogin } = await import('@/utils/auth')
      isPortalLogin.mockReturnValueOnce(true)
      Api.get.mockResolvedValueOnce({})

      await fn('mid-123', 'c1')

      expect(Api.get).toHaveBeenCalledWith(url, { headers: { Authorization: 'Bearer mid-123' } })
    })
  })

  // ── SSO APIs ──

  describe('googleSSOLoginApi', () => {
    it('calls POST public/sso/google/login by default', async () => {
      Api.post.mockResolvedValueOnce({ access_token: 'sso-token' })

      await googleSSOLoginApi('google-id-token')

      expect(Api.post).toHaveBeenCalledWith(
        'public/sso/google/login',
        { token: 'google-id-token' },
        { notify: true }
      )
    })

    it('supports custom SSO provider', async () => {
      Api.post.mockResolvedValueOnce({})

      await googleSSOLoginApi('token', 'azure')

      expect(Api.post).toHaveBeenCalledWith(
        'public/sso/azure/login',
        { token: 'token' },
        { notify: true }
      )
    })
  })

  describe('checkIsExcludeSSOUserAPi', () => {
    it('encodes email in query parameter', async () => {
      Api.get.mockResolvedValueOnce({ excluded: false })

      await checkIsExcludeSSOUserAPi('user@test.com')

      const url = Api.get.mock.calls[0][0]
      expect(url).toContain('useridentity=user%40test.com')
    })
  })

  describe('getSsoHandshakeApi', () => {
    it('calls POST /public/sso/handshake', async () => {
      Api.post.mockResolvedValueOnce({})

      await getSsoHandshakeApi('handshake-data')

      expect(Api.post).toHaveBeenCalledWith('/public/sso/handshake', {
        ssoHandshake: 'handshake-data',
      })
    })
  })

  // ── Other APIs ──

  describe('changePasswordForRequesteApi', () => {
    it('calls POST with mid param and notify:false', async () => {
      Api.post.mockResolvedValueOnce({})

      await changePasswordForRequesteApi({ password: 'new' }, 'mid-token')

      expect(Api.post).toHaveBeenCalledWith(
        'user/requester/changeonetimepassword',
        { password: 'new' },
        expect.objectContaining({
          headers: { Authorization: 'Bearer mid-token' },
          notify: false,
        })
      )
    })
  })

  describe('technicianSignupApi', () => {
    it('calls POST /public/technician with uarToken', async () => {
      Api.post.mockResolvedValueOnce({})

      await technicianSignupApi({ name: 'Tech' }, 'uar-token')

      expect(Api.post).toHaveBeenCalledWith(
        '/public/technician',
        { name: 'Tech' },
        expect.objectContaining({
          params: { uarToken: 'uar-token' },
          notify: false,
        })
      )
    })
  })

  describe('getMtdtHandshakeTokenApi', () => {
    it('calls GET socket/handshake-token', async () => {
      Api.get.mockResolvedValueOnce({ token: 'handshake-123' })

      await getMtdtHandshakeTokenApi('some-token')

      expect(Api.get).toHaveBeenCalledWith('socket/handshake-token')
    })
  })
})

// withExpiresAt is applied to every token-returning endpoint; its guard clause
// (a response with no expires_in) was never exercised.
describe('auth-api — token expiry stamping', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('stamps an absolute expiry onto a token response', async () => {
    Api.get.mockResolvedValueOnce({ access_token: 'tok', expires_in: 3600 })
    const result = await validateTwoFactorAuthApi('bearer-tok', '123456')
    expect(result.access_token).toBe('tok')
    expect(typeof result.expires_at).toBe('number')
  })

  it('leaves a response without an expiry untouched', async () => {
    Api.get.mockResolvedValueOnce({ access_token: 'tok' })
    const result = await validateTwoFactorAuthApi('bearer-tok', '123456')
    expect(result).toEqual({ access_token: 'tok' })
    expect(result).not.toHaveProperty('expires_at')
  })

  it('passes a null response straight through', async () => {
    Api.get.mockResolvedValueOnce(null)
    await expect(validateTwoFactorAuthApi('bearer-tok', '123456')).resolves.toBeNull()
  })

  it('passes an undefined response straight through', async () => {
    Api.get.mockResolvedValueOnce(undefined)
    await expect(validateTwoFactorAuthApi('bearer-tok', '123456')).resolves.toBeUndefined()
  })
})
