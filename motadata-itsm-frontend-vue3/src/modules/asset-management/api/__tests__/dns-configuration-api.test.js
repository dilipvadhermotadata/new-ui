import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import api from '@api'
import { getDnsConfigurationApi, updateDnsConfigurationApi } from '../dns-configuration-api'

describe('dns-configuration-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getDnsConfigurationApi', () => {
    it('calls api.get with the dnsconfig url', async () => {
      api.get.mockResolvedValue({})
      await getDnsConfigurationApi()
      expect(api.get).toHaveBeenCalledWith('/dnsconfig')
    })

    it('transforms the response to the client shape', async () => {
      api.get.mockResolvedValue({
        id: 7,
        primaryDns: '8.8.8.8',
        secondaryDns: '1.1.1.1',
        baseUrl: 'https://example.test',
      })
      await expect(getDnsConfigurationApi()).resolves.toEqual({
        id: 7,
        primaryDns: '8.8.8.8',
        secondaryDns: '1.1.1.1',
        baseUrl: 'https://example.test',
      })
    })

    it('drops fields outside the transform whitelist', async () => {
      api.get.mockResolvedValue({ id: 1, primaryDns: 'a', extraneous: 'drop-me' })
      const result = await getDnsConfigurationApi()
      expect(result).not.toHaveProperty('extraneous')
      expect(Object.keys(result).sort()).toEqual(['baseUrl', 'id', 'primaryDns', 'secondaryDns'])
    })

    it('yields undefined members when the response is empty', async () => {
      api.get.mockResolvedValue({})
      await expect(getDnsConfigurationApi()).resolves.toEqual({
        id: undefined,
        primaryDns: undefined,
        secondaryDns: undefined,
        baseUrl: undefined,
      })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('network down'))
      await expect(getDnsConfigurationApi()).rejects.toThrow('network down')
    })
  })

  describe('updateDnsConfigurationApi', () => {
    it('calls api.patch with the url, server payload and success message', async () => {
      api.patch.mockResolvedValue({})
      await updateDnsConfigurationApi({
        id: 3,
        primaryDns: '8.8.4.4',
        secondaryDns: '9.9.9.9',
        baseUrl: 'https://base.test',
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/dnsconfig',
        {
          id: 3,
          primaryDns: '8.8.4.4',
          secondaryDns: '9.9.9.9',
          baseUrl: 'https://base.test',
        },
        { message: 'updated_successfully' }
      )
    })

    it('strips fields outside the server whitelist', async () => {
      api.patch.mockResolvedValue({})
      await updateDnsConfigurationApi({ id: 1, primaryDns: 'a', notAField: true })
      expect(api.patch.mock.calls[0][1]).not.toHaveProperty('notAField')
    })

    it('resolves with the raw api response', async () => {
      api.patch.mockResolvedValue({ ok: true })
      await expect(updateDnsConfigurationApi({ id: 1 })).resolves.toEqual({ ok: true })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('bad request'))
      await expect(updateDnsConfigurationApi({ id: 1 })).rejects.toThrow('bad request')
    })
  })
})
