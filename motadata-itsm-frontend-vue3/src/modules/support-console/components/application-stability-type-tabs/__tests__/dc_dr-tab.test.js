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

vi.mock('../../../api/application-stability-monitoring', () => ({
  getApplicationStabilityMonitoringApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('@/modules/support-console/components/database-health-drawer.vue', () => ({
  default: {
    name: 'DatabaseHealthDrawer',
    template: '<div class="stub-DatabaseHealthDrawer" />',
  },
}))

vi.mock('@utils/color', () => ({
  colors: {
    success: '#00aa00',
    error: '#aa0000',
    'neutral-light': '#cccccc',
  },
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => String(v)),
}))

vi.mock('@/filters/timeago', () => ({
  default: vi.fn((v) => 'just now'),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import DcDrTab from '../dc_dr-tab.vue'
import { getApplicationStabilityMonitoringApi } from '../../../api/application-stability-monitoring'

describe('DCDRTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(DcDrTab, {
      props: { type: 'dc_dr' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = shallowMountWithPlugins(DcDrTab, {
      props: { type: 'dc_dr' },
    })
    expect(wrapper.html()).toContain('stub-FlotoCrudContainer')
  })

  it('renders DatabaseHealthDrawer component', () => {
    const wrapper = shallowMountWithPlugins(DcDrTab, {
      props: { type: 'dc_dr' },
    })
    expect(
      wrapper.html().includes('stub-DatabaseHealthDrawer') ||
        wrapper.html().includes('database-health-drawer') ||
        wrapper.findComponent({ name: 'DatabaseHealthDrawer' }).exists()
    ).toBe(true)
  })

  it('viewingResource is initially null', () => {
    const wrapper = shallowMountWithPlugins(DcDrTab, {
      props: { type: 'dc_dr' },
    })
    expect(wrapper.vm.$.setupState.viewingResource).toBeNull()
  })

  it('showHistory is initially false', () => {
    const wrapper = shallowMountWithPlugins(DcDrTab, {
      props: { type: 'dc_dr' },
    })
    expect(wrapper.vm.$.setupState.showHistory).toBe(false)
  })

  it('renderCount starts at 1', () => {
    const wrapper = shallowMountWithPlugins(DcDrTab, {
      props: { type: 'dc_dr' },
    })
    expect(wrapper.vm.$.setupState.renderCount).toBe(1)
  })

  it('tableColumns has required keys', () => {
    const wrapper = shallowMountWithPlugins(DcDrTab, {
      props: { type: 'dc_dr' },
    })
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('status')
    expect(keys).toContain('clientIp')
    expect(keys).toContain('state')
    expect(keys).toContain('syncState')
    expect(keys).toContain('writeLag')
    expect(keys).toContain('createdAt')
    expect(keys).toContain('action')
  })

  it('getApplicationStabilityMonitoring calls API with type', async () => {
    const wrapper = shallowMountWithPlugins(DcDrTab, {
      props: { type: 'dc_dr' },
    })
    await wrapper.vm.$.setupState.getApplicationStabilityMonitoring(10, 0)
    expect(getApplicationStabilityMonitoringApi).toHaveBeenCalledWith(
      'dc_dr',
      expect.any(Number),
      0
    )
  })

  it('getApplicationStabilityMonitoring uses limit 1 when showHistory is false', async () => {
    const wrapper = shallowMountWithPlugins(DcDrTab, {
      props: { type: 'dc_dr' },
    })
    const state = wrapper.vm.$.setupState
    state.showHistory = false
    await state.getApplicationStabilityMonitoring(50, 0)
    expect(getApplicationStabilityMonitoringApi).toHaveBeenCalledWith('dc_dr', 1, 0)
  })

  it('getApplicationStabilityMonitoring uses provided limit when showHistory is true', async () => {
    const wrapper = shallowMountWithPlugins(DcDrTab, {
      props: { type: 'dc_dr' },
    })
    const state = wrapper.vm.$.setupState
    state.showHistory = true
    await state.getApplicationStabilityMonitoring(50, 0)
    expect(getApplicationStabilityMonitoringApi).toHaveBeenCalledWith('dc_dr', 50, 0)
  })

  it('showHistory toggle increments renderCount after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(DcDrTab, {
      props: { type: 'dc_dr' },
    })
    const state = wrapper.vm.$.setupState
    const initialCount = state.renderCount
    state.showHistory = true
    await wrapper.vm.$nextTick()
    vi.advanceTimersByTime(600)
    expect(state.renderCount).toBe(initialCount + 1)
    vi.useRealTimers()
  })

  it('accepts different type values', () => {
    const wrapper = shallowMountWithPlugins(DcDrTab, {
      props: { type: 'dr' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders history toggle switch', () => {
    const wrapper = shallowMountWithPlugins(DcDrTab, {
      props: { type: 'dc_dr' },
    })
    expect(wrapper.html()).toContain('stub-MSwitch')
  })
})
