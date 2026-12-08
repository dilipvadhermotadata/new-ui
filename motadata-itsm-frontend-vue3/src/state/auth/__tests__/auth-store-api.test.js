import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

// Mock dependencies that api.js imports
vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
  getDecryptedPassword: vi.fn((val) => (val ? val.replace('enc_', '') : val)),
  decryptResponse: vi.fn((payload) =>
    payload && typeof payload.data === 'string' ? JSON.parse(payload.data) : payload
  ),
}))
vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@utils/stringify-json', () => ({
  stringify: vi.fn((obj) =>
    Object.entries(obj)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&')
  ),
}))
vi.mock('@data/user', () => ({
  transformUser: vi.fn((user) => ({ ...user, transformed: true })),
}))

import {
  loginApi,
  logoutApi,
  getUserApi,
  getClientIdApi,
  getUserProfileApi,
  updateUserProfileApi,
  changePasswordApi,
} from '@state/auth/api.js'
import { isPortalLogin } from '@utils/auth'
import { getEncryptedPassword } from '@utils/password'
import { transformUser } from '@data/user'

describe('Auth Store API Layer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('loginApi', () => {
    it('calls POST /oauth/token', async () => {
      Api.post.mockResolvedValueOnce({
        access_token: 'tok123',
        refresh_token: 'ref456',
        expires_in: 3600,
      })

      await loginApi('admin', 'password')

      expect(Api.post).toHaveBeenCalledWith(
        '/oauth/token',
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/x-www-form-urlencoded',
          }),
          notify: false,
        })
      )
    })

    it('sends username and password as URL-encoded body', async () => {
      Api.post.mockResolvedValueOnce({ expires_in: 3600 })

      await loginApi('user@test.com', 'pass123')

      const body = Api.post.mock.calls[0][1]
      expect(body).toContain('username=user%40test.com')
      expect(body).toContain('password=pass123')
      expect(body).toContain('grant_type=password')
    })

    it('adds expires_at to response', async () => {
      Api.post.mockResolvedValueOnce({
        access_token: 'tok',
        expires_in: 3600,
      })

      const result = await loginApi('admin', 'pass')

      expect(result.expires_at).toBeDefined()
      expect(typeof result.expires_at).toBe('number')
    })

    it('passes additional params to request body', async () => {
      Api.post.mockResolvedValueOnce({ expires_in: 3600 })

      await loginApi('admin', 'pass', { grant_type: 'client_credentials' })

      const body = Api.post.mock.calls[0][1]
      expect(body).toContain('grant_type=client_credentials')
    })

    it('passes custom headers', async () => {
      Api.post.mockResolvedValueOnce({ expires_in: 3600 })
      const customHeaders = { 'X-Custom': 'value' }

      await loginApi('admin', 'pass', {}, customHeaders)

      const config = Api.post.mock.calls[0][2]
      expect(config.headers['X-Custom']).toBe('value')
    })
  })

  describe('logoutApi', () => {
    it('calls POST /user/logout with notify:false', async () => {
      Api.post.mockResolvedValueOnce({})

      await logoutApi()

      expect(Api.post).toHaveBeenCalledWith('/user/logout', {
        notify: false,
      })
    })
  })

  describe('getUserApi', () => {
    it('calls /cportal/requester/me for portal login', async () => {
      isPortalLogin.mockReturnValue(true)
      Api.get.mockResolvedValueOnce({ id: 1, name: 'Requester' })

      await getUserApi()

      expect(Api.get).toHaveBeenCalledWith('/cportal/requester/me')
    })

    it('calls /technician/me for technician login', async () => {
      isPortalLogin.mockReturnValue(false)
      Api.get.mockResolvedValueOnce({ id: 1, name: 'Tech' })

      await getUserApi()

      expect(Api.get).toHaveBeenCalledWith('/technician/me')
    })

    it('transforms user response', async () => {
      isPortalLogin.mockReturnValue(false)
      Api.get.mockResolvedValueOnce({ id: 1, name: 'Tech' })

      const result = await getUserApi()

      expect(result.transformed).toBe(true)
    })

    it('decrypts an EncryptedRest /me response before transforming', async () => {
      isPortalLogin.mockReturnValue(false)
      const user = { id: 7, name: 'Tech', email: 'tech@example.com' }
      Api.get.mockResolvedValueOnce({ data: JSON.stringify(user) })

      const result = await getUserApi()

      expect(transformUser).toHaveBeenCalledWith(user)
      expect(result).toMatchObject({ ...user, transformed: true })
    })

    it('decrypts an EncryptedRest /cportal/requester/me response for portal login', async () => {
      isPortalLogin.mockReturnValue(true)
      const user = { id: 9, name: 'Requester' }
      Api.get.mockResolvedValueOnce({ data: JSON.stringify(user) })

      await getUserApi()

      expect(Api.get).toHaveBeenCalledWith('/cportal/requester/me')
      expect(transformUser).toHaveBeenCalledWith(user)
    })

    it('still accepts a plain (unencrypted) /me response', async () => {
      isPortalLogin.mockReturnValue(false)
      const user = { id: 1, name: 'Tech' }
      Api.get.mockResolvedValueOnce(user)

      await getUserApi()

      expect(transformUser).toHaveBeenCalledWith(user)
    })
  })

  describe('getClientIdApi', () => {
    it('calls POST /public/session/register with encrypted fingerprint', async () => {
      Api.post.mockResolvedValueOnce({ clientId: 'enc_client123' })

      await getClientIdApi('my-fingerprint')

      expect(Api.post).toHaveBeenCalledWith(
        '/public/session/register',
        { fingerPrint: 'enc_my-fingerprint' },
        expect.objectContaining({
          headers: { Authorization: null },
        })
      )
      expect(getEncryptedPassword).toHaveBeenCalledWith('my-fingerprint')
    })
  })

  describe('getUserProfileApi', () => {
    it('calls GET /user/profile and transforms response', async () => {
      Api.get.mockResolvedValueOnce({
        securityQuestions: [{ id: 1, key: 'pet_name' }],
        displaySecurityPopup: true,
      })

      const result = await getUserProfileApi()

      expect(Api.get).toHaveBeenCalledWith('/user/profile')
      expect(result.securityQuestions).toEqual([{ id: 1, name: 'pet_name' }])
      expect(result.displaySecurityPopup).toBe(true)
    })

    it('handles empty security questions', async () => {
      Api.get.mockResolvedValueOnce({ displaySecurityPopup: false })

      const result = await getUserProfileApi()

      expect(result.securityQuestions).toEqual([])
    })
  })

  describe('updateUserProfileApi', () => {
    it('calls PATCH /user/profile with data', async () => {
      Api.patch.mockResolvedValueOnce({ securityQuestions: ['q1'] })

      const result = await updateUserProfileApi({ answer: 'test' })

      expect(Api.patch).toHaveBeenCalledWith('/user/profile', { answer: 'test' })
      expect(result.securityQuestions).toEqual(['q1'])
    })
  })

  describe('changePasswordApi', () => {
    it('calls POST /user/changepassword with correct payload', async () => {
      isPortalLogin.mockReturnValue(false)
      Api.post.mockResolvedValueOnce({})

      await changePasswordApi({
        currentPassword: 'old',
        password: 'new',
      })

      expect(Api.post).toHaveBeenCalledWith(
        '/user/changepassword',
        { currentPassword: 'old', password: 'new' },
        expect.objectContaining({
          message: expect.any(String),
        })
      )
    })
  })
})
