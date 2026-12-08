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
    Promise.resolve({ systemMonitoringTypes: [] })
  ),
  updateApplicationStabilityMonitoringConfigurationApi: vi.fn(() =>
    Promise.resolve({ systemMonitoringTypes: [] })
  ),
  getCacheInfoApi: vi.fn(() => Promise.resolve({ items: [] })),
  getApplicationStabilityMonitoringApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ApplicationStabilityMonitoring from '../application-stability-monitoring.vue'

describe('application-stability-monitoring.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts', () => {
    expect(shallowMountWithPlugins(ApplicationStabilityMonitoring).exists()).toBe(true)
  })
})
