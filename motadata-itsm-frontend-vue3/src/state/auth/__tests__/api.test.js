import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    setHeaders: vi.fn(),
    removeHeader: vi.fn(),
  },
}))

vi.mock('@api', () => ({ default: mockApi }))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => `enc_${v}`),
  getDecryptedPassword: vi.fn((v) =>
    v?.startsWith?.('enc_') ? v.slice(4) : 'clientId_clientSecret'
  ),
  encryptLoginPassword: vi.fn((pass, token) => `encrypted_${pass}_${token}`),
  decryptResponse: vi.fn((payload) =>
    payload && typeof payload.data === 'string' ? JSON.parse(payload.data) : payload
  ),
}))

vi.mock('@data/user', () => ({
  transformUser: vi.fn((u) => ({ ...u, transformed: true })),
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k, p) => k,
}))

vi.mock('@utils/stringify-json', () => ({
  stringify: vi.fn((o) => 'stringified'),
}))

vi.mock('moment', () => {
  const m = () => ({ add: () => ({ unix: () => 9999999 }) })
  m.locale = vi.fn()
  return { default: m }
})

import {
  loginApi,
  logoutApi,
  getUserApi,
  getClientIdApi,
  getUserProfileApi,
  updateUserProfileApi,
  changePasswordApi,
} from '../api'
import { isPortalLogin } from '@utils/auth'
import { transformUser } from '@data/user'
import { getEncryptedPassword, encryptLoginPassword } from '@utils/password'

describe('auth/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Reset import.meta.env for loginApi tests
    import.meta.env.VITE_APP_CLIENT_ID = 'enc_testClientId_testSecret'
  })

  // ─── loginApi ───────────────────────────────────────────
  describe('loginApi', () => {
    beforeEach(() => {
      // Mock challenge token fetch
      mockApi.get.mockResolvedValue({ challengeToken: 'test-challenge-token' })
    })

    it('fetches challenge token before posting to /oauth/token', async () => {
      mockApi.post.mockResolvedValueOnce({
        access_token: 'tok',
        expires_in: 3600,
      })

      await loginApi('user', 'pass')

      expect(mockApi.get).toHaveBeenCalledWith('/public/auth/challenge', {
        notify: false,
      })
    })

    it('encrypts password with challenge token using encryptLoginPassword', async () => {
      mockApi.post.mockResolvedValueOnce({
        access_token: 'tok',
        expires_in: 3600,
      })

      await loginApi('user', 'pass')

      expect(encryptLoginPassword).toHaveBeenCalledWith('pass', 'test-challenge-token')
    })

    it('posts to /oauth/token with correct Authorization and Content-Type headers', async () => {
      mockApi.post.mockResolvedValueOnce({
        access_token: 'tok',
        expires_in: 3600,
      })

      await loginApi('user', 'pass')

      expect(mockApi.post).toHaveBeenCalledWith(
        '/oauth/token',
        'stringified',
        expect.objectContaining({
          headers: expect.objectContaining({
            // "Authorization" header built from char codes
            Authorization: expect.stringMatching(/^Basic /),
            'Content-Type': 'application/x-www-form-urlencoded',
          }),
          notify: false,
        })
      )
    })

    it('Authorization header contains "Basic " followed by decrypted client key first part', async () => {
      mockApi.post.mockResolvedValueOnce({
        access_token: 'tok',
        expires_in: 3600,
      })

      await loginApi('user', 'pass')

      const headers = mockApi.post.mock.calls[0][2].headers
      // env is 'enc_testClientId_testSecret', getDecryptedPassword strips 'enc_' => 'testClientId_testSecret'
      // _getKeyValue(0) splits on '_' and takes index 0 => 'testClientId'
      expect(headers.Authorization).toBe('Basic testClientId')
    })

    it('adds expires_at to response derived from expires_in', async () => {
      mockApi.post.mockResolvedValueOnce({
        access_token: 'tok',
        expires_in: 3600,
      })

      const result = await loginApi('user', 'pass')

      expect(result.expires_at).toBe(9999999)
    })

    it('passes encrypted password and additionalParams into the stringified body', async () => {
      mockApi.post.mockResolvedValueOnce({
        access_token: 'tok',
        expires_in: 3600,
      })

      await loginApi('user', 'pass', { tenant: 'acme' })

      // stringify is called with encrypted password (not raw)
      const { stringify } = await import('@utils/stringify-json')
      expect(stringify).toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'user',
          password: 'encrypted_pass_test-challenge-token',
          grant_type: 'password',
          tenant: 'acme',
        })
      )
    })

    it('merges customHeaders into the request headers', async () => {
      mockApi.post.mockResolvedValueOnce({
        access_token: 'tok',
        expires_in: 3600,
      })

      await loginApi('user', 'pass', {}, { 'X-Custom': 'val' })

      const config = mockApi.post.mock.calls[0][2]
      expect(config.headers['X-Custom']).toBe('val')
    })

    it('allows additionalParams to override grant_type', async () => {
      mockApi.post.mockResolvedValueOnce({
        access_token: 'tok',
        expires_in: 3600,
      })

      await loginApi('user', 'pass', { grant_type: 'client_credentials' })

      const { stringify } = await import('@utils/stringify-json')
      expect(stringify).toHaveBeenCalledWith(
        expect.objectContaining({
          grant_type: 'client_credentials',
        })
      )
    })

    it('skips challenge token fetch and encryption when grant_type is not password', async () => {
      mockApi.post.mockResolvedValueOnce({
        access_token: 'tok',
        expires_in: 3600,
      })

      await loginApi('user', 'pass', { grant_type: 'client_credentials' })

      expect(mockApi.get).not.toHaveBeenCalled()
      expect(encryptLoginPassword).not.toHaveBeenCalled()

      const { stringify } = await import('@utils/stringify-json')
      expect(stringify).toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'user',
          password: 'pass',
          grant_type: 'client_credentials',
        })
      )
    })

    it('rejects if challenge token fetch fails', async () => {
      mockApi.get.mockRejectedValueOnce(new Error('Network error'))

      await expect(loginApi('user', 'pass')).rejects.toThrow('Network error')
      expect(mockApi.post).not.toHaveBeenCalled()
    })
  })

  // ─── logoutApi ──────────────────────────────────────────
  describe('logoutApi', () => {
    it('posts to /user/logout with notify: false', async () => {
      mockApi.post.mockResolvedValueOnce({})

      await logoutApi()

      expect(mockApi.post).toHaveBeenCalledWith('/user/logout', {
        notify: false,
      })
    })
  })

  // ─── getUserApi ─────────────────────────────────────────
  describe('getUserApi', () => {
    it('calls /cportal/requester/me when isPortalLogin returns true', async () => {
      isPortalLogin.mockReturnValue(true)
      mockApi.get.mockResolvedValueOnce({ id: 2, name: 'Requester' })

      await getUserApi()

      expect(mockApi.get).toHaveBeenCalledWith('/cportal/requester/me')
    })

    it('calls /technician/me when isPortalLogin returns false', async () => {
      isPortalLogin.mockReturnValue(false)
      mockApi.get.mockResolvedValueOnce({ id: 1, name: 'Admin' })

      await getUserApi()

      expect(mockApi.get).toHaveBeenCalledWith('/technician/me')
    })

    it('transforms the response with transformUser', async () => {
      isPortalLogin.mockReturnValue(false)
      mockApi.get.mockResolvedValueOnce({ id: 1, name: 'Admin' })

      const result = await getUserApi()

      expect(transformUser).toHaveBeenCalledWith({ id: 1, name: 'Admin' })
      expect(result.transformed).toBe(true)
    })
  })

  // ─── getClientIdApi ─────────────────────────────────────
  describe('getClientIdApi', () => {
    it('posts encrypted fingerprint to /public/session/register', async () => {
      mockApi.post.mockResolvedValueOnce({ clientId: 'abc' })

      const result = await getClientIdApi('fp123')

      expect(getEncryptedPassword).toHaveBeenCalledWith('fp123')
      expect(mockApi.post).toHaveBeenCalledWith(
        '/public/session/register',
        { fingerPrint: 'enc_fp123' },
        expect.objectContaining({
          headers: { Authorization: null },
        })
      )
      expect(result.clientId).toBe('abc')
    })

    it('sets Authorization header to null to bypass auth', async () => {
      mockApi.post.mockResolvedValueOnce({})

      await getClientIdApi('fp')

      const config = mockApi.post.mock.calls[0][2]
      expect(config.headers.Authorization).toBeNull()
    })
  })

  // ─── getUserProfileApi ──────────────────────────────────
  describe('getUserProfileApi', () => {
    it('gets /user/profile and transforms securityQuestions (key -> name)', async () => {
      mockApi.get.mockResolvedValueOnce({
        securityQuestions: [
          { id: 1, key: 'pet_name' },
          { id: 2, key: 'city' },
        ],
        displaySecurityPopup: true,
      })

      const result = await getUserProfileApi()

      expect(mockApi.get).toHaveBeenCalledWith('/user/profile')
      expect(result.securityQuestions).toEqual([
        { id: 1, name: 'pet_name' },
        { id: 2, name: 'city' },
      ])
      expect(result.displaySecurityPopup).toBe(true)
    })

    it('handles missing securityQuestions gracefully', async () => {
      mockApi.get.mockResolvedValueOnce({
        displaySecurityPopup: false,
      })

      const result = await getUserProfileApi()

      expect(result.securityQuestions).toEqual([])
      expect(result.displaySecurityPopup).toBe(false)
    })

    it('handles empty securityQuestions array', async () => {
      mockApi.get.mockResolvedValueOnce({
        securityQuestions: [],
        displaySecurityPopup: false,
      })

      const result = await getUserProfileApi()

      expect(result.securityQuestions).toEqual([])
    })
  })

  // ─── updateUserProfileApi ───────────────────────────────
  describe('updateUserProfileApi', () => {
    it('patches /user/profile with provided data', async () => {
      mockApi.patch.mockResolvedValueOnce({
        securityQuestions: [{ id: 1, answer: 'Rex' }],
      })

      const result = await updateUserProfileApi({ question: 'test' })

      expect(mockApi.patch).toHaveBeenCalledWith('/user/profile', {
        question: 'test',
      })
      expect(result.securityQuestions).toEqual([{ id: 1, answer: 'Rex' }])
    })
  })

  // ─── changePasswordApi ──────────────────────────────────
  describe('changePasswordApi', () => {
    it('posts to /cportal/user/changepassword without a trailing slash for portal users', async () => {
      isPortalLogin.mockReturnValueOnce(true)
      mockApi.post.mockResolvedValueOnce({})

      await changePasswordApi({ currentPassword: 'oldPass', password: 'newPass' })

      expect(mockApi.post.mock.calls[0][0]).toBe('/cportal/user/changepassword')
    })

    it('posts currentPassword and password to /user/changepassword', async () => {
      mockApi.post.mockResolvedValueOnce({})

      await changePasswordApi({
        currentPassword: 'oldPass',
        password: 'newPass',
      })

      expect(mockApi.post).toHaveBeenCalledWith(
        '/user/changepassword',
        { currentPassword: 'oldPass', password: 'newPass' },
        expect.objectContaining({
          message: expect.any(String),
        })
      )
    })

    it('only sends currentPassword and password fields, not extra data', async () => {
      mockApi.post.mockResolvedValueOnce({})

      await changePasswordApi({
        currentPassword: 'old',
        password: 'new',
        extraField: 'ignored',
      })

      const body = mockApi.post.mock.calls[0][1]
      expect(body).toEqual({ currentPassword: 'old', password: 'new' })
    })
  })
})
