import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    attachmentPassword: { value: '' },
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => v || '---'),
}))

vi.mock('@/filters/duration', () => ({
  default: vi.fn((v) => v || '---'),
}))

vi.mock('@modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => v),
}))

vi.mock('@src/modules/reports/reports-api', () => ({
  downloadApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
  buildFlatQualificationStructure: vi.fn(),
}))

vi.mock('moment', () => {
  const m = () => ({
    subtract: () => m(),
    add: () => m(),
    startOf: () => m(),
    endOf: () => m(),
    unix: () => 1000,
  })
  m.subtract = m
  m.add = m
  m.startOf = m
  m.endOf = m
  m.unix = () => 1000
  return { default: m }
})

vi.mock('@components/audit/audit.vue', () => ({ default: { name: 'Audit', template: '<div />' } }))
vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))
vi.mock('@components/data-picker/asset-movement-type-picker.vue', () => ({
  default: { name: 'AssetMovementTypePicker', template: '<div />' },
}))
vi.mock('@components/data-picker/movement-status-picker.vue', () => ({
  default: { name: 'MovementStatusPicker', template: '<div />' },
}))
vi.mock('@components/data-picker/asset-movement-repair-type-picker.vue', () => ({
  default: { name: 'AssetMovementRepairTypePicker', template: '<div />' },
}))
vi.mock('@components/data-picker/asset-picker-drawer.vue', () => ({
  default: { name: 'AssetPickerDrawer', template: '<div />' },
}))
vi.mock('@components/data-picker/asset-movement-returnable-type-picker.vue', () => ({
  default: { name: 'AssetMovementReturnableTypePicker', template: '<div />' },
}))
vi.mock('@components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', template: '<div />' },
}))
vi.mock('../../components/history/view-change-log.vue', () => ({
  default: { name: 'ViweChangeLog', template: '<div />' },
}))
vi.mock('../../components/propery-component-list/property-component-provider.vue', () => ({
  default: { name: 'PropertyComponentProvider', template: '<div><slot /></div>' },
}))
vi.mock('../../components/history/repair-history-view-drawer.vue', () => ({
  default: { name: 'RepairHistoryViewDrawer', template: '<div />' },
}))
vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', template: '<div><slot /><slot name="trigger" /></div>' },
}))

import HistoryListContainer from '../../components/history/history-list-container.vue'

describe('HistoryListContainer', () => {
  const fetchFn = vi.fn().mockResolvedValue({ items: [], total: 0 })

  const defaultProps = {
    resourceId: 1,
    moduleName: 'asset_hardware',
    fetchFn,
    type: 'audit_trail',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(HistoryListContainer, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('HistoryListContainer')
  })

  it('accepts required props', () => {
    const wrapper = wrap()
    expect(wrapper.props('resourceId')).toBe(1)
    expect(wrapper.props('moduleName')).toBe('asset_hardware')
    expect(wrapper.props('type')).toBe('audit_trail')
  })

  it('renders without crashing (contains FlotoCrudContainer stub)', () => {
    const wrapper = wrap()
    expect(wrapper.html()).toContain('stub-FlotoCrudContainer')
  })

  it('renders RepairHistoryViewDrawer', () => {
    const wrapper = wrap()
    expect(wrapper.html()).toContain('repair-history-view-drawer')
  })

  it('defaults applyComponentTypeFilter to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('applyComponentTypeFilter')).toBe(false)
  })

  it('defaults applyDiscoveryMethodFilter to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('applyDiscoveryMethodFilter')).toBe(false)
  })

  it('defaults disabled to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('exposes refresh method', () => {
    const wrapper = wrap()
    expect(typeof wrapper.vm.refresh).toBe('function')
  })

  it('getAuditItems calls fetchFn with correct parameters', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.getAuditItems(10, 0)
    expect(fetchFn).toHaveBeenCalled()
    const callArgs = fetchFn.mock.calls[0]
    expect(callArgs[0]).toHaveProperty('startDate')
    expect(callArgs[0]).toHaveProperty('endDate')
    expect(callArgs[1]).toBe('asset_hardware')
    expect(callArgs[2]).toBe(1)
    expect(callArgs[3]).toBe(10)
    expect(callArgs[4]).toBe(0)
  })

  it('getAuditItems throws when no fetchFn provided', () => {
    const wrapper = shallowMount(HistoryListContainer, {
      props: { ...defaultProps, fetchFn: undefined },
    })
    const state = wrapper.vm.$.setupState
    expect(() => state.getAuditItems(10, 0)).toThrow('no fetch function found')
  })

  it('getAuditItems includes componentType when applyComponentTypeFilter is true', async () => {
    const wrapper = wrap({ applyComponentTypeFilter: true })
    const state = wrapper.vm.$.setupState
    await state.getAuditItems(10, 0)
    const callArgs = fetchFn.mock.calls[0]
    expect(callArgs[0]).toHaveProperty('componentType', 'hardware')
  })

  it('getAuditItems includes discoveryMethod when applyDiscoveryMethodFilter is true', async () => {
    const wrapper = wrap({ applyDiscoveryMethodFilter: true })
    const state = wrapper.vm.$.setupState
    await state.getAuditItems(10, 0)
    const callArgs = fetchFn.mock.calls[0]
    expect(callArgs[0]).toHaveProperty('discoveryMethod', 'all')
  })

  it('asTable returns true for movement_history type', () => {
    const wrapper = wrap({ type: 'movement_history' })
    const state = wrapper.vm.$.setupState
    expect(state.asTable).toBe(true)
  })

  it('asTable returns false for audit_trail type', () => {
    const wrapper = wrap({ type: 'audit_trail' })
    const state = wrapper.vm.$.setupState
    expect(state.asTable).toBe(false)
  })

  it('tableColumns returns movement columns for movement_history', () => {
    const wrapper = wrap({ type: 'movement_history' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('movementDate')
    expect(keys).toContain('movementType')
  })

  it('tableColumns returns repair columns for repair_history', () => {
    const wrapper = wrap({ type: 'repair_history' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('repairType')
    expect(keys).toContain('repairCost')
  })

  it('tableColumns returns empty array for audit_trail', () => {
    const wrapper = wrap({ type: 'audit_trail' })
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns).toEqual([])
  })

  it('fileName returns correct name for movement_history', () => {
    const wrapper = wrap({ type: 'movement_history' })
    const state = wrapper.vm.$.setupState
    expect(state.fileName).toBe('movement_history')
  })

  it('fileName returns correct name for audit_trail', () => {
    const wrapper = wrap({ type: 'audit_trail' })
    const state = wrapper.vm.$.setupState
    expect(state.fileName).toBeTruthy()
  })

  it('openRepairHistoryDrawer sets selectedHistory and opens drawer', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const item = { id: 1, name: 'repair1' }
    state.openRepairHistoryDrawer(item)
    expect(state.selectedHistory).toEqual(item)
    expect(state.showRepairHistoryDrawer).toBe(true)
  })

  it('calculateDuration returns --- when value is falsy', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.calculateDuration({ upTimeDuration: 0 }, 'upTimeDuration')).toBe('---')
    expect(state.calculateDuration(null, 'upTimeDuration')).toBe('---')
  })

  it('calculateDuration returns duration value when present', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = state.calculateDuration({ upTimeDuration: 3600000 }, 'upTimeDuration')
    expect(result).toBeTruthy()
  })

  it('getAvailableAttachmentPassword returns empty string when not enabled', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = state.getAvailableAttachmentPassword({ enabled: false })
    expect(result).toBe('')
  })

  it('componentTypeOptions excludes software for snmp assets', () => {
    const wrapper = wrap({ isSnmpAsset: true })
    const state = wrapper.vm.$.setupState
    const keys = state.componentTypeOptions.map((o) => o.key)
    expect(keys).not.toContain('software')
  })

  it('resetExtraFilters restores the component type and discovery method', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.componentType = 'software'
    state.discoveryMethod = 'agent_based'
    state.resetExtraFilters()
    expect(state.componentType).toBe('hardware')
    expect(state.discoveryMethod).toBe('all')
  })

  // ── Additional function/computed coverage tests ──

  it('fetchAssetData calls searchAssetsApi', async () => {
    const { searchAssetsApi } = await import('@modules/asset/asset-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.fetchAssetData('asset_hardware', {}, 10, 0)
    expect(searchAssetsApi).toHaveBeenCalledWith('asset_hardware', {}, 10, 0)
  })

  it('tableColumns returns wol columns for wol_history', () => {
    const wrapper = wrap({ type: 'wol_history' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('createdTime')
    expect(keys).toContain('executionSource')
    expect(keys).toContain('wolStatus')
    expect(keys).toContain('remark')
    expect(keys).toContain('updatedTime')
  })

  it('tableColumns returns utilization columns for asset_utilization_history', () => {
    const wrapper = wrap({ type: 'asset_utilization_history' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('assetStartTime')
    expect(keys).toContain('assetShutDownTime')
    expect(keys).toContain('upTimeDuration')
    expect(keys).toContain('downTimeDuration')
  })

  it('asTable returns true for repair_history type', () => {
    const wrapper = wrap({ type: 'repair_history' })
    const state = wrapper.vm.$.setupState
    expect(state.asTable).toBe(true)
  })

  it('asTable returns true for wol_history type', () => {
    const wrapper = wrap({ type: 'wol_history' })
    const state = wrapper.vm.$.setupState
    expect(state.asTable).toBe(true)
  })

  it('asTable returns true for asset_utilization_history type', () => {
    const wrapper = wrap({ type: 'asset_utilization_history' })
    const state = wrapper.vm.$.setupState
    expect(state.asTable).toBe(true)
  })

  it('asTable returns false for change_log type', () => {
    const wrapper = wrap({ type: 'change_log' })
    const state = wrapper.vm.$.setupState
    expect(state.asTable).toBe(false)
  })

  it('fileName returns correct name for repair_history', () => {
    const wrapper = wrap({ type: 'repair_history' })
    const state = wrapper.vm.$.setupState
    expect(state.fileName).toBe('repair_history')
  })

  it('fileName returns correct name for wol_history', () => {
    const wrapper = wrap({ type: 'wol_history' })
    const state = wrapper.vm.$.setupState
    expect(state.fileName).toBe('wol_history')
  })

  it('fileName returns correct name for asset_utilization_history', () => {
    const wrapper = wrap({ type: 'asset_utilization_history' })
    const state = wrapper.vm.$.setupState
    expect(state.fileName).toBe('asset_utilization_history')
  })

  it('fileName returns correct name for change_log', () => {
    const wrapper = wrap({ type: 'change_log' })
    const state = wrapper.vm.$.setupState
    expect(state.fileName).toBe('change_log')
  })

  it('fileName returns correct name for scan_history', () => {
    const wrapper = wrap({ type: 'scan_history' })
    const state = wrapper.vm.$.setupState
    expect(state.fileName).toBe('scan_history')
  })

  it('historyTabModuleName maps all known types', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.historyTabModuleName).toBeDefined()
    expect(typeof state.historyTabModuleName).toBe('object')
    expect(state.historyTabModuleName.movement_history).toBeDefined()
    expect(state.historyTabModuleName.repair_history).toBeDefined()
    expect(state.historyTabModuleName.wol_history).toBeDefined()
    expect(state.historyTabModuleName.change_log).toBeDefined()
    expect(state.historyTabModuleName.scan_history).toBeDefined()
    expect(state.historyTabModuleName.audit_trail).toBeDefined()
  })

  it('discoveryMethodOptions has 3 options', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.discoveryMethodOptions).toHaveLength(3)
    expect(state.discoveryMethodOptions[0].key).toBe('all')
    expect(state.discoveryMethodOptions[1].key).toBe('agent_less')
    expect(state.discoveryMethodOptions[2].key).toBe('agent_based')
  })

  it('componentTypeOptions includes hardware always', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const keys = state.componentTypeOptions.map((o) => o.key)
    expect(keys).toContain('hardware')
  })

  it('componentTypeOptions includes software and user for non-snmp non-mobile asset', () => {
    const wrapper = wrap({ isSnmpAsset: false, isMobileDeviceAsset: false })
    const state = wrapper.vm.$.setupState
    const keys = state.componentTypeOptions.map((o) => o.key)
    expect(keys).toContain('software')
    expect(keys).toContain('user')
  })

  it('componentTypeOptions excludes user for mobile device assets', () => {
    const wrapper = wrap({ isMobileDeviceAsset: true })
    const state = wrapper.vm.$.setupState
    const keys = state.componentTypeOptions.map((o) => o.key)
    expect(keys).not.toContain('user')
  })

  it('calculateDuration returns formatted value when item has valid duration', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = state.calculateDuration({ downTimeDuration: 7200000 }, 'downTimeDuration')
    expect(result).toBeTruthy()
    expect(result).not.toBe('---')
  })

  it('getAvailableAttachmentPassword returns encrypted password when enabled with protectedPassword', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = state.getAvailableAttachmentPassword({
      enabled: true,
      protectedPassword: 'secret123',
    })
    expect(result).toBe('secret123') // mock returns value as-is
  })

  it('getAvailableAttachmentPassword uses attachmentPassword when no protectedPassword', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = state.getAvailableAttachmentPassword({ enabled: true })
    // attachmentPassword.value is '' from mock, getEncryptedPassword returns it as-is
    expect(result).toBe('')
  })

  it('handleDownload calls downloadApi with correct requestData', async () => {
    const { downloadApi } = await import('@src/modules/reports/reports-api')
    const wrapper = wrap({ type: 'movement_history' })
    const state = wrapper.vm.$.setupState
    await state.handleDownload({ exportFormat: 'pdf', enabled: false })
    expect(downloadApi).toHaveBeenCalled()
    const callArg = downloadApi.mock.calls[0][1]
    expect(callArg.exportFormat).toBe('pdf')
    expect(callArg.auditExportDataRest).toBeDefined()
    expect(callArg.auditExportDataRest.refModel).toBe('asset_hardware')
    expect(callArg.auditExportDataRest.refId).toBe(1)
  })

  it('handleDownload includes qualification for scan_history with non-all discoveryMethod', async () => {
    const { downloadApi } = await import('@src/modules/reports/reports-api')
    const { buildRelationalQualificationStructure, buildFlatQualificationStructure } =
      await import('@data/qualification')
    const wrapper = wrap({ type: 'scan_history' })
    const state = wrapper.vm.$.setupState
    state.discoveryMethod = 'agent_based'
    await state.handleDownload({ exportFormat: 'csv', enabled: false })
    expect(buildRelationalQualificationStructure).toHaveBeenCalled()
    expect(buildFlatQualificationStructure).toHaveBeenCalled()
    expect(downloadApi).toHaveBeenCalled()
  })

  it('exposes refresh method', async () => {
    const wrapper = shallowMount(HistoryListContainer, {
      props: {
        resourceId: 1,
        moduleName: 'asset_hardware',
        type: 'audit_trail',
        fetchFn: vi.fn().mockResolvedValue({ items: [], totalCount: 0 }),
      },
    })
    // refresh is exposed via defineExpose
    expect(typeof wrapper.vm.refresh).toBe('function')
  })
})
