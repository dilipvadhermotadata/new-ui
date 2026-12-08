import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

vi.mock('@components/audit/api.js', () => ({
  getAuditApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('../../asset-api', () => ({
  getScanHistoryApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  getChangeLogApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  getAssetMovementAndRepairHistoryApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  getWolHistoryApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  getgetAssetUtilizationHistoryApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('../../helpers/asset', () => ({
  COMPUTER_PROPERTY_GROUP: 'computer_property_group',
  MOBILE_DEVICE_PROPERTY_GROUP: 'mobile_device_property_group',
  CLOUD_DATABASE_COMPONENT: 'cloud_database_component',
  STORAGE_BUCKET_COMPONENT: 'storage_bucket_component',
  APPLICATION_PROPERTY_GROUP: 'application_property_group',
}))

vi.mock('../history-list-container.vue', () => ({
  default: {
    name: 'HistoryListContainer',
    template: '<div />',
    props: ['type', 'moduleName', 'fetchFn'],
  },
}))

vi.mock('./history-list-container.vue', () => ({
  default: {
    name: 'HistoryListContainer',
    template: '<div />',
    props: ['type', 'moduleName', 'fetchFn'],
  },
}))

vi.mock('../../components/baseline/baseline-history-tab/baseline-history-tab.vue', () => ({
  default: {
    name: 'BaselineHistoryTab',
    props: { resourceId: Number, startDate: Number, endDate: Number },
    template: '<div />',
  },
}))

vi.mock('../../components/baseline/variance-history-tab/variance-history-tab.vue', () => ({
  default: {
    name: 'VarianceHistoryTab',
    props: { resourceId: Number, startDate: Number, endDate: Number },
    template: '<div />',
  },
}))

import { ref } from 'vue'
import History, { ASSET_HISTORY_TYPE_KEY } from '../../components/history/history.vue'

describe('History', () => {
  const defaultProps = {
    moduleName: 'asset_hardware',
    assetConfigInfo: { property: [], component: [] },
    resource: { id: 1, name: 'Test Asset', origin: 'manual' },
    resourceId: 1,
  }

  const createWrapper = (props = {}) =>
    shallowMount(History, {
      props: { ...defaultProps, ...props },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(History.name).toBe('History')
  })

  it('always includes audit_trail tab', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    const keys = state.allTabs.map((t) => t.key)
    expect(keys).toContain('audit_trail')
  })

  it('includes change_log tab when assetConfigInfo has computer_property_group', () => {
    const wrapper = createWrapper({
      assetConfigInfo: { property: ['computer_property_group'], component: [] },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.allTabs.map((t) => t.key)
    expect(keys).toContain('change_log')
  })

  it('includes scan_history tab when allowScanHistory is true', () => {
    const wrapper = createWrapper({
      assetConfigInfo: { property: ['computer_property_group'], component: [] },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.allTabs.map((t) => t.key)
    expect(keys).toContain('scan_history')
  })

  it('does NOT include change_log for generic asset (no matching property groups)', () => {
    const wrapper = createWrapper({
      assetConfigInfo: { property: [], component: [], discoveryDeviceProtocol: 'other' },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.allTabs.map((t) => t.key)
    expect(keys).not.toContain('change_log')
  })

  it('includes wol_history tab when discoveryDeviceProtocol is wmi and not CMDB', () => {
    const wrapper = createWrapper({
      moduleName: 'asset_hardware',
      assetConfigInfo: { property: [], component: [], discoveryDeviceProtocol: 'wmi' },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.allTabs.map((t) => t.key)
    expect(keys).toContain('wol_history')
  })

  it('does NOT include wol_history tab when moduleName is CMDB', () => {
    const wrapper = createWrapper({
      moduleName: 'cmdb',
      assetConfigInfo: { property: [], component: [], discoveryDeviceProtocol: 'wmi' },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.allTabs.map((t) => t.key)
    expect(keys).not.toContain('wol_history')
  })

  it('includes movement_history and repair_history for asset_hardware', () => {
    const wrapper = createWrapper({ moduleName: 'asset_hardware' })
    const state = wrapper.vm.$.setupState
    const keys = state.allTabs.map((t) => t.key)
    expect(keys).toContain('movement_history')
    expect(keys).toContain('repair_history')
  })

  it('does NOT include movement_history for asset_software', () => {
    const wrapper = createWrapper({ moduleName: 'asset_software' })
    const state = wrapper.vm.$.setupState
    const keys = state.allTabs.map((t) => t.key)
    expect(keys).not.toContain('movement_history')
  })

  it('does NOT include movement_history for asset_consumable', () => {
    const wrapper = createWrapper({ moduleName: 'asset_consumable' })
    const state = wrapper.vm.$.setupState
    const keys = state.allTabs.map((t) => t.key)
    expect(keys).not.toContain('movement_history')
  })

  it('includes asset_utilization_history for agent-origin hardware asset with active agentActiveStatus', () => {
    const wrapper = createWrapper({
      moduleName: 'asset_hardware',
      resource: { id: 1, origin: 'agent', agentActiveStatus: 'active' },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.allTabs.map((t) => t.key)
    expect(keys).toContain('asset_utilization_history')
  })

  it('does NOT include asset_utilization_history for non-agent hardware asset', () => {
    const wrapper = createWrapper({
      moduleName: 'asset_hardware',
      resource: { id: 1, origin: 'manual' },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.allTabs.map((t) => t.key)
    expect(keys).not.toContain('asset_utilization_history')
  })

  it('isSnmpAsset returns true when discoveryDeviceProtocol is snmp', () => {
    const wrapper = createWrapper({
      assetConfigInfo: { property: [], component: [], discoveryDeviceProtocol: 'snmp' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.isSnmpAsset).toBe(true)
  })

  it('isSnmpAsset returns false when protocol is not snmp', () => {
    const wrapper = createWrapper({
      assetConfigInfo: { property: [], component: [], discoveryDeviceProtocol: 'wmi' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.isSnmpAsset).toBe(false)
  })

  it('isMobileDeviceAsset returns true when property includes mobile_device_property_group', () => {
    const wrapper = createWrapper({
      assetConfigInfo: { property: ['mobile_device_property_group'], component: [] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.isMobileDeviceAsset).toBe(true)
  })

  it('fetchFn returns a function for audit_trail', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(typeof state.fetchFn('audit_trail')).toBe('function')
  })

  it('fetchFn returns a function for scan_history', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(typeof state.fetchFn('scan_history')).toBe('function')
  })

  it('fetchFn returns a function for change_log', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(typeof state.fetchFn('change_log')).toBe('function')
  })

  it('fetchFn returns a function for movement_history', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(typeof state.fetchFn('movement_history')).toBe('function')
  })

  it('fetchFn returns undefined for unknown tabKey', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.fetchFn('unknown_tab')).toBeUndefined()
  })

  it('currentTab defaults to audit_trail', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.currentTab).toBe('audit_trail')
  })

  it('includes change_log tab when storage_bucket_component in assetConfigInfo', () => {
    const wrapper = createWrapper({
      assetConfigInfo: { property: [], component: ['storage_bucket_component'] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.allTabs.map((t) => t.key)).toContain('change_log')
  })

  // ── Baseline / variance history entries ──

  it('does NOT list baseline/variance history unless showBaselineHistory is set', () => {
    const keys = createWrapper().vm.$.setupState.allTabs.map((t) => t.key)
    expect(keys).not.toContain('baseline_history')
    expect(keys).not.toContain('variance_history')
  })

  it('lists baseline_history and variance_history when showBaselineHistory is set', () => {
    const keys = createWrapper({ showBaselineHistory: true }).vm.$.setupState.allTabs.map(
      (t) => t.key
    )
    expect(keys).toContain('baseline_history')
    expect(keys).toContain('variance_history')
  })

  it('opens on the injected history type and clears the request', () => {
    const requested = ref('variance_history')
    const wrapper = shallowMount(History, {
      props: { ...defaultProps, showBaselineHistory: true },
      global: { provide: { [ASSET_HISTORY_TYPE_KEY]: requested } },
    })
    expect(wrapper.vm.$.setupState.currentTab).toBe('variance_history')
    expect(requested.value).toBeNull()
    expect(wrapper.findComponent({ name: 'VarianceHistoryTab' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'HistoryListContainer' }).exists()).toBe(false)
  })

  it('renders BaselineHistoryTab with the resource id for baseline_history', async () => {
    const wrapper = createWrapper({ showBaselineHistory: true })
    wrapper.vm.$.setupState.currentTab = 'baseline_history'
    await wrapper.vm.$nextTick()
    const tab = wrapper.findComponent({ name: 'BaselineHistoryTab' })
    expect(tab.exists()).toBe(true)
    expect(tab.props('resourceId')).toBe(1)
    expect(tab.props('startDate')).toBe(wrapper.vm.$.setupState.startDate)
    expect(tab.props('endDate')).toBe(wrapper.vm.$.setupState.endDate)
  })

  it('refreshes the active history table when the toolbar applies a filter', async () => {
    const wrapper = createWrapper({ showBaselineHistory: true })
    wrapper.vm.$.setupState.currentTab = 'baseline_history'
    await wrapper.vm.$nextTick()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.historyTabRef = { refresh }
    wrapper.findComponent({ name: 'HistoryToolbar' }).vm.$emit('apply')
    expect(refresh).toHaveBeenCalled()
  })
})
