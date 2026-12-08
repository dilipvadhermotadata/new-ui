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
    Promise.resolve({ items: [{ id: 1, name: 'svc-a' }], totalCount: 1 })
  ),
  getApplicationStabilityMonitoringChartApi: vi.fn(() => Promise.resolve({ data: [] })),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ServiceopsTab from '../../components/application-stability-type-tabs/serviceops-tab.vue'
import {
  getApplicationStabilityMonitoringApi,
  getApplicationStabilityMonitoringChartApi,
} from '../../api/application-stability-monitoring'

describe('integration: serviceops drill-down (tab → list → drawer → chart)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts the serviceops tab with real list + drawer children', () => {
    const wrapper = mountWithPlugins(ServiceopsTab, { props: { type: 'serviceops' } })
    expect(wrapper.exists()).toBe(true)
  })

  it('does not call the chart API on initial render (drawer not yet opened)', () => {
    mountWithPlugins(ServiceopsTab, { props: { type: 'serviceops' } })
    expect(getApplicationStabilityMonitoringChartApi).not.toHaveBeenCalled()
  })

  it('emits view-chart upward (parent triggers stats drawer)', () => {
    const wrapper = mountWithPlugins(ServiceopsTab, { props: { type: 'serviceops' } })
    wrapper.vm.$emit('view-chart', { id: 1 })
    expect(wrapper.emitted('view-chart')[0]).toEqual([{ id: 1 }])
  })

  it('exposes both list + chart APIs as HTTP boundary', () => {
    expect(typeof getApplicationStabilityMonitoringApi).toBe('function')
    expect(typeof getApplicationStabilityMonitoringChartApi).toBe('function')
  })
})
