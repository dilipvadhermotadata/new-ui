import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k, p) => (p ? `${k}:${p.resource}` : k)),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@data/application-stability-monitoring', () => ({
  transformApplicationStabilityMonitoringConfig: vi.fn((d) => ({ ...d, cfg: true })),
  transformApplicationStabilityMonitoringData: vi.fn((d, type) => ({ ...d, type })),
  transformCacheInfo: vi.fn((d) => ({ ...d, cache: true })),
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

describe('application-stability-monitoring requests', () => {
  beforeEach(() => vi.resetAllMocks())

  it('reads the monitoring configuration silently and transforms it', async () => {
    api.get.mockResolvedValue({ enableMonitoring: true })
    const res = await getApplicationStabilityMonitoringConfigurationApi()
    expect(api.get).toHaveBeenCalledWith('/system-monitoring-configuration', { notify: false })
    expect(res).toEqual({ enableMonitoring: true, cfg: true })
  })

  it('reads database health', () => {
    getDatabaseHealthApi()
    expect(api.get).toHaveBeenCalledWith('/database/health')
  })

  it('patches the configuration with a success message', async () => {
    api.patch.mockResolvedValue({ enableMonitoring: false })
    const res = await updateApplicationStabilityMonitoringConfigurationApi({
      enableMonitoring: false,
    })
    expect(api.patch).toHaveBeenCalledWith(
      '/system-monitoring-configuration',
      { enableMonitoring: false },
      { message: 'updated_successfully:application_monitoring_configuration' }
    )
    expect(res.cfg).toBe(true)
  })

  it('maps cache info rows and tolerates an empty response', async () => {
    api.get.mockResolvedValueOnce([{ name: 'a' }, { name: 'b' }])
    expect(await getCacheInfoApi()).toEqual({
      items: [
        { name: 'a', cache: true },
        { name: 'b', cache: true },
      ],
    })
    expect(api.get).toHaveBeenCalledWith('/cache/info', { notify: false })
    api.get.mockResolvedValueOnce(null)
    expect(await getCacheInfoApi()).toEqual({ items: [] })
  })

  it('clears a cache by name', () => {
    clearCacheInfoApi('users')
    expect(api.get).toHaveBeenCalledWith('/cache/users/clear')
  })

  describe('getApplicationStabilityMonitoringApi', () => {
    it('searches the type with paging params and tags each row with the type', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 7 })
      const res = await getApplicationStabilityMonitoringApi('nsq', 5, 10)
      expect(api.post).toHaveBeenCalledWith(
        'nsq/system-monitoring-data/search/byqual',
        {},
        { params: { offset: 10, size: 5 }, notify: false }
      )
      expect(res).toEqual({ items: [{ id: 1, type: 'nsq' }], total: 7 })
    })

    it('defaults to offset 0 and size 1000 and handles a missing list', async () => {
      api.post.mockResolvedValue({})
      const res = await getApplicationStabilityMonitoringApi('nginx')
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
      expect(res.items).toEqual([])
    })

    it('keeps an explicit limit of 0', async () => {
      api.post.mockResolvedValue({})
      await getApplicationStabilityMonitoringApi('nginx', 0, 0)
      expect(api.post.mock.calls[0][2].params.size).toBe(0)
    })
  })

  describe('getApplicationStabilityMonitoringChartApi', () => {
    it('adds a createdTime between qualification for a date range', () => {
      getApplicationStabilityMonitoringChartApi(
        'serviceops',
        { startDate: 100, endDate: 200 },
        20,
        40
      )
      const [url, body, opts] = api.post.mock.calls[0]
      expect(url).toBe('serviceops/system-monitoring-data/search/byqual')
      expect(JSON.stringify(body.qualDetails)).toContain('createdTime')
      expect(JSON.stringify(body.qualDetails)).toContain('between')
      expect(JSON.stringify(body.qualDetails)).toContain('100')
      expect(opts).toEqual({ params: { offset: 40, size: 20 }, notify: false })
    })

    it.each([[{ startDate: 100 }], [{ endDate: 200 }], [{}]])(
      'sends no qualification for the incomplete range %j',
      (range) => {
        getApplicationStabilityMonitoringChartApi('serviceops', range)
        const [, body, opts] = api.post.mock.calls[0]
        expect(body.qualDetails).toBeUndefined()
        expect(opts.params).toEqual({ offset: 0, size: 1000 })
      }
    )
  })
})
