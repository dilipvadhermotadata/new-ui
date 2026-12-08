import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('../helpers', () => ({
  transformRegisterData: vi.fn((data) => ({ ...data, transformed: true })),
}))

import {
  registerTenantApi,
  activateTenantApi,
  validateActivationTokenApi,
} from '../tenant-registration-api'

describe('tenant-registration API Layer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('registerTenantApi', () => {
    it('calls POST /public/register with transformed payload and notify:false', async () => {
      api.post.mockResolvedValueOnce({})

      await registerTenantApi({ name: 'Tenant1', email: 'a@b.com' })

      expect(api.post).toHaveBeenCalledWith(
        '/public/register',
        expect.objectContaining({ name: 'Tenant1', email: 'a@b.com', transformed: true }),
        { notify: false }
      )
    })

    it('passes the input through transformRegisterData', async () => {
      api.post.mockResolvedValueOnce({})
      const { transformRegisterData } = await import('../helpers')

      const input = { name: 'X' }
      await registerTenantApi(input)

      expect(transformRegisterData).toHaveBeenCalledWith(input)
    })

    it('returns the api response promise', async () => {
      const response = { id: 99, registered: true }
      api.post.mockResolvedValueOnce(response)

      const result = await registerTenantApi({ name: 'Z' })

      expect(result).toEqual(response)
    })
  })

  describe('activateTenantApi', () => {
    it('calls POST /public/register/activate with userPassword + token and notify:false', async () => {
      api.post.mockResolvedValueOnce({})

      await activateTenantApi('newPass123', 'tok-abc')

      expect(api.post).toHaveBeenCalledWith(
        '/public/register/activate',
        { userPassword: 'newPass123', token: 'tok-abc' },
        { notify: false }
      )
    })

    it('returns the api response promise', async () => {
      const response = { portalUrl: 'https://portal.test' }
      api.post.mockResolvedValueOnce(response)

      const result = await activateTenantApi('p', 't')

      expect(result).toEqual(response)
    })
  })

  describe('validateActivationTokenApi', () => {
    it('calls GET /public/checkvalidity with token query param and notify:false', async () => {
      api.get.mockResolvedValueOnce({})

      await validateActivationTokenApi('tok-xyz')

      expect(api.get).toHaveBeenCalledWith('/public/checkvalidity', {
        notify: false,
        params: { token: 'tok-xyz' },
      })
    })

    it('returns the api response promise', async () => {
      const response = { email: 'a@b.com' }
      api.get.mockResolvedValueOnce(response)

      const result = await validateActivationTokenApi('tok')

      expect(result).toEqual(response)
    })
  })
})
