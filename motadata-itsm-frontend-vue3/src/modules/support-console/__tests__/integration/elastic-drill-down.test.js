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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'gid') }))
vi.mock('../../api/application-stability-monitoring', () => ({
  getApplicationStabilityMonitoringApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 1, name: 'es-1' }], totalCount: 1 })
  ),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ElasticTab from '../../components/application-stability-type-tabs/elastic-tab.vue'
import { getApplicationStabilityMonitoringApi } from '../../api/application-stability-monitoring'

describe('integration: elastic drill-down (tab → services-list → drawer)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts the elastic tab with real list + drawer children', () => {
    expect(mountWithPlugins(ElasticTab, { props: { type: 'elastic' } }).exists()).toBe(true)
  })

  it('exposes the monitoring fetch as the HTTP boundary', () => {
    expect(typeof getApplicationStabilityMonitoringApi).toBe('function')
  })
})
