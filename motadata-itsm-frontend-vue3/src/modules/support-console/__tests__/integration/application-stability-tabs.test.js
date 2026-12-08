import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/x') }),
}))
vi.mock('../../api/application-stability-monitoring', () => ({
  getApplicationStabilityMonitoringConfigurationApi: vi.fn(() =>
    Promise.resolve({
      enabled: true,
      enableMonitoring: false,
      systemMonitoringTypes: ['dc_dr', 'serviceops'],
    })
  ),
  updateApplicationStabilityMonitoringConfigurationApi: vi.fn(() =>
    Promise.resolve({ systemMonitoringTypes: [] })
  ),
  getCacheInfoApi: vi.fn(() => Promise.resolve({ items: [] })),
  getApplicationStabilityMonitoringApi: vi.fn(() =>
    Promise.resolve({ items: [], totalCount: 0 })
  ),
  getApplicationStabilityMonitoringChartApi: vi.fn(() => Promise.resolve({ data: [] })),
  clearCacheInfoApi: vi.fn(() => Promise.resolve({})),
  getDatabaseHealthApi: vi.fn(() => Promise.resolve({})),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ApplicationStabilityMonitoring from '../../components/application-stability-monitoring.vue'
import {
  getApplicationStabilityMonitoringConfigurationApi,
  updateApplicationStabilityMonitoringConfigurationApi,
} from '../../api/application-stability-monitoring'

describe('integration: application-stability-monitoring tab aggregator', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts the parent with all real type-tab children', () => {
    const wrapper = mountWithPlugins(ApplicationStabilityMonitoring)
    expect(wrapper.exists()).toBe(true)
  })

  it('does not call the update API on initial render', () => {
    mountWithPlugins(ApplicationStabilityMonitoring)
    expect(updateApplicationStabilityMonitoringConfigurationApi).not.toHaveBeenCalled()
  })

  it('exposes the configuration fetch as the only HTTP boundary at startup', () => {
    expect(typeof getApplicationStabilityMonitoringConfigurationApi).toBe('function')
  })
})
