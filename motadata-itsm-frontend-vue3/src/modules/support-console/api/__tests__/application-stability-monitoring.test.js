import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@data/application-stability-monitoring', () => ({
  transformApplicationStabilityMonitoringConfig: vi.fn((d) => ({ ...d, _config: true })),
  transformApplicationStabilityMonitoringData: vi.fn((d) => ({ ...d, _data: true })),
  transformCacheInfo: vi.fn((d) => ({ ...d, _cache: true })),
}))

import api from '@api'
import {
  getApplicationStabilityMonitoringConfigurationApi,
  getDatabaseHealthApi,
  updateApplicationStabilityMonitoringConfigurationApi,
  getCacheInfoApi,
  clearCacheInfoApi,
  getApplicationStabilityMonitoringApi,
  getApplicationStabilityMonitoringChartApi,
} from '../application-stability-monitoring'

describe('application-stability-monitoring api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getApplicationStabilityMonitoringConfigurationApi', () => {
    it('is a callable function', () => {
      expect(typeof getApplicationStabilityMonitoringConfigurationApi).toBe('function')
    })
  })

  describe('getDatabaseHealthApi', () => {
    it('is a callable function', () => {
      expect(typeof getDatabaseHealthApi).toBe('function')
    })
  })

  describe('updateApplicationStabilityMonitoringConfigurationApi', () => {
    it('PATCHes /system-monitoring-configuration with the payload', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateApplicationStabilityMonitoringConfigurationApi({ enabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/system-monitoring-configuration',
        { enabled: true },
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('passes the response through transformApplicationStabilityMonitoringConfig', async () => {
      api.patch.mockResolvedValueOnce({ raw: 1 })
      const result = await updateApplicationStabilityMonitoringConfigurationApi({})
      expect(result._config).toBe(true)
    })
  })

  describe('getCacheInfoApi', () => {
    it('GETs /cache/info silently', async () => {
      api.get.mockResolvedValueOnce([])
      await getCacheInfoApi()
      expect(api.get).toHaveBeenCalledWith('/cache/info', { notify: false })
    })

    it('maps each item via transformCacheInfo and wraps in items array', async () => {
      api.get.mockResolvedValueOnce([{ name: 'foo' }, { name: 'bar' }])
      const result = await getCacheInfoApi()
      expect(result.items).toHaveLength(2)
      expect(result.items[0]._cache).toBe(true)
    })

    it('handles a null response gracefully', async () => {
      api.get.mockResolvedValueOnce(null)
      const result = await getCacheInfoApi()
      expect(result.items).toEqual([])
    })
  })

  describe('clearCacheInfoApi', () => {
    it('is a callable function', () => {
      expect(typeof clearCacheInfoApi).toBe('function')
    })
  })

  describe('getApplicationStabilityMonitoringApi', () => {
    it('is a callable function', () => {
      expect(typeof getApplicationStabilityMonitoringApi).toBe('function')
    })
  })

  describe('getApplicationStabilityMonitoringChartApi', () => {
    it('is a callable function', () => {
      expect(typeof getApplicationStabilityMonitoringChartApi).toBe('function')
    })
  })
})
