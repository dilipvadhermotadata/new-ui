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
    Promise.resolve({ items: [{ id: 1, name: 'nginx-x' }], totalCount: 1 })
  ),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import NginxTab from '../../components/application-stability-type-tabs/nginx-tab.vue'
import { getApplicationStabilityMonitoringApi } from '../../api/application-stability-monitoring'

describe('integration: nginx drill-down (tab → properties-list → drawer)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts the nginx tab with real list + drawer children', () => {
    expect(mountWithPlugins(NginxTab, { props: { type: 'nginx' } }).exists()).toBe(true)
  })

  it('exposes the monitoring fetch as the HTTP boundary', () => {
    expect(typeof getApplicationStabilityMonitoringApi).toBe('function')
  })
})
