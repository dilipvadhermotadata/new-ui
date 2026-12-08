import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
  transformAvailableQualification: vi.fn((d) => d),
  transformBatchQualForServer: vi.fn((q, op) => ({ batch: q, op })),
}))

import Api from '@api'
import {
  updateDnsConfigurationApi,
  getDnsConfigurationApi,
} from '../../api/dns-configuration-api'

import api from '@api'

describe('dns-configuration API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getDnsConfigurationApi', () => {
    it('GETs /dnsconfig and transforms response', async () => {
      api.get.mockResolvedValueOnce({
        id: 1,
        primaryDns: '8.8.8.8',
        secondaryDns: '8.8.4.4',
        baseUrl: 'http://example.com',
      })
      const result = await getDnsConfigurationApi()
      expect(api.get).toHaveBeenCalledWith('/dnsconfig')
      expect(result).toHaveProperty('id', 1)
      expect(result).toHaveProperty('primaryDns', '8.8.8.8')
      expect(result).toHaveProperty('secondaryDns', '8.8.4.4')
      expect(result).toHaveProperty('baseUrl', 'http://example.com')
    })

    it('returns transformed object with all expected keys', async () => {
      api.get.mockResolvedValueOnce({ id: 2, primaryDns: '1.1.1.1', secondaryDns: '', baseUrl: '' })
      const result = await getDnsConfigurationApi()
      expect(Object.keys(result)).toEqual(expect.arrayContaining(['id', 'primaryDns', 'secondaryDns', 'baseUrl']))
    })
  })

  describe('updateDnsConfigurationApi', () => {
    it('patches /dnsconfig with transformed data', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateDnsConfigurationApi({
        id: 1,
        primaryDns: '8.8.8.8',
        secondaryDns: '8.8.4.4',
        baseUrl: 'http://example.com',
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/dnsconfig',
        expect.objectContaining({ primaryDns: '8.8.8.8' }),
        expect.any(Object)
      )
    })

    it('sends message option', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateDnsConfigurationApi({ id: 1, primaryDns: '', secondaryDns: '', baseUrl: '' })
      const [, , options] = api.patch.mock.calls[0]
      expect(options).toHaveProperty('message')
    })
  })
})
