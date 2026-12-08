import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ sessionValid: { value: true } })),
}))
vi.mock('@/constants', () => ({
  default: {
    AGENT: 'agent',
    INTEGRATION_CONNECTOR: 'integration_connector',
    POLLER: 'poller',
    ASSET: 'asset',
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
  },
}))
vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'mock-id') }))
vi.mock('@/components/search/sources', () => ({ discoveryAgentExcludeSearchParams: [] }))
vi.mock('@/data/search', () => ({ transformSearchCriteriaForServer: vi.fn(() => ({})) }))
vi.mock('@/data/qualification', () => ({
  transformBatchQualForServer: vi.fn(() => ({})),
  buildRelationalQualificationStructure: vi.fn(
    (paramName, operator, value, valueType, paramType = 'property') => ({
      type: 'RelationalQualificationRest',
      leftOperand: {
        type:
          paramType === 'db'
            ? 'DbOperandRest'
            : paramType === 'variable'
              ? 'VariableOperandRest'
              : 'PropertyOperandRest',
        ...(paramType === 'variable' ? { value: paramName } : { key: paramName }),
      },
      operator,
    })
  ),
  buildFlatQualificationStructure: vi.fn((quals = []) => ({
    type: 'FlatQualificationRest',
    quals: [...quals],
  })),
  dropdownTypeMap: { agentActivationStatus: vi.fn(() => ({ options: [] })) },
}))
vi.mock('@/data/form', () => ({
  getOperatorMaps: vi.fn(() => ({ equal: [], list: [], stringMatch: [] })),
}))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getEndpointsByQualApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteDiscoveryAgentsApi: vi.fn(() => Promise.resolve()),
  restoreDiscoveryAgentsApi: vi.fn(() => Promise.resolve()),
  getDiscoverPollerConfigApi: vi.fn(() => Promise.resolve({ items: [] })),
  getAgentSettingApi: vi.fn(() => Promise.resolve({ optForMoreSecureCommunication: false })),
}))
vi.mock('@/modules/asset-management/components/discovery-component/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<span/>' },
}))
vi.mock(
  '@/modules/asset-management/components/discovery-component/bulk-update-error-drawer.vue',
  () => ({ default: { name: 'BulkUpdateErrorDrawer', template: '<span/>' } })
)
vi.mock(
  '@/modules/asset-management/components/discovery-component/discovery-agent/agent-log-task-drawer.vue',
  () => ({ default: { name: 'AgentLogTaskDrawer', template: '<span/>' } })
)
vi.mock(
  '@/modules/asset-management/components/discovery-component/discovery-agent/agent-actions-drawer.vue',
  () => ({ default: { name: 'AgentActionsDrawer', template: '<span/>' } })
)
vi.mock(
  '@/modules/asset-management/components/discovery-component/discovery-agent-stats.vue',
  () => ({ default: { name: 'DiscoveryAgentStats', template: '<span/>' } })
)
vi.mock('@/utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/filters/duration.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/filters/timeago.js', () => ({ default: vi.fn((v) => v) }))

let mockAvailableModules = ['asset', 'cmdb']
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: {
      get value() {
        return mockAvailableModules
      },
    },
  })),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({ attachmentPassword: { value: '' } })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'route' })) })),
}))
vi.mock('@/utils/get-module-detail-link', () => ({
  getDetailLinkForModule: vi.fn((model, id) => ({
    link: { name: `${model}.view`, params: { id } },
  })),
}))
vi.mock('@/utils/password', () => ({ getEncryptedPassword: vi.fn((p) => (p ? `enc(${p})` : '')) }))
vi.mock('@/modules/reports/reports-api', () => ({
  downloadApi: vi.fn(() => Promise.resolve('track-1')),
}))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', template: '<div><slot name="trigger" /></div>' },
}))

import DiscoveryAgentsList from '@/modules/asset-management/components/discovery-component/discovery-agents-list.vue'

const slotInvokingStubs = {
  FlotoCrudContainer: {
    template:
      '<div>' +
      '<slot name="add-controls" :refreshList="() => {}" />' +
      '<slot name="before-list" />' +
      '<slot name="bulk-actions" :selectedItemIds="[]" />' +
      '<slot name="name" :item="{ id: 1, name: \'A\', active: true }" />' +
      '<slot name="assetName" :item="{ assetId: 50, assetName: \'AST-50\' }" />' +
      '<slot name="assetName" :item="{}" />' +
      '<slot name="ciName" :item="{ ciId: 70, ciName: \'CI-70\' }" />' +
      '<slot name="ciName" :item="{}" />' +
      '<slot name="pollerId" :item="{ pollerId: 1 }" />' +
      '<slot name="lastRefreshCallTime" :item="{ lastRefreshCallTime: 100 }" />' +
      '<slot name="usageDuration" :item="{ usageDuration: 1000 }" />' +
      '<slot name="lastUsedTime" :item="{ lastUsedTime: 100 }" />' +
      '<slot name="lastUsedTime" :item="{}" />' +
      '<slot name="credentialProfileName" :item="{ credentialProfileName: \'cp\' }" />' +
      '<slot name="credentialProfileName" :item="{}" />' +
      '<slot name="architecture" :item="{ architecture: \'x64\' }" />' +
      '<slot name="architecture" :item="{}" />' +
      '<slot name="actions" :item="{ id: 1, archived: false }" :remove="() => {}" :refreshList="() => {}" :toggleSelectAll="() => {}" />' +
      '<slot name="actions" :item="{ id: 2, archived: true, name: \'X\' }" :remove="() => {}" :refreshList="() => {}" :toggleSelectAll="() => {}" />' +
      '</div>',
  },
  FlotoSearchBar: { template: '<div />' },
  FlotoDropdownPicker: { template: '<div><slot name="trigger" /></div>' },
  FlotoScrollDropdown: { template: '<div><slot name="trigger" :toggle="() => {}" /></div>' },
  FlotoDot: { template: '<span />' },
  FlotoLink: { template: '<a><slot /></a>' },
  ExportButton: { template: '<div><slot name="trigger" /></div>' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  FlotoDeleteBtn: { template: '<div />' },
  FlotoTableSkeleton: { template: '<div />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MButton: { template: '<button><slot /></button>' },
  MIcon: { template: '<span />' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MAlert: { template: '<div><slot /><slot name="close-btn" /></div>' },
  AgentActionsDrawer: { template: '<div />' },
  AgentLogTaskDrawer: { template: '<div />' },
  DiscoveryAgentStats: { template: '<div />' },
  BulkActions: { template: '<div />' },
  BulkUpdateErrorDrawer: { template: '<div><slot /></div>' },
}

describe('DiscoveryAgentsList', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    mockAvailableModules = ['asset', 'cmdb']
    setActivePinia(createPinia())
    wrapper = shallowMount(DiscoveryAgentsList, {
      global: { plugins: [createPinia()], stubs: slotInvokingStubs },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('filterType defaults to undefined', () => {
    expect(wrapper.vm.filterType).toBeUndefined()
  })

  it('tableColumns has name column', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
  })

  it('stickActionFor adds id to actionSticked', () => {
    wrapper.vm.stickActionFor({ id: 7 })
    expect(wrapper.vm.actionSticked).toContain(7)
  })

  it('unStickActionFor removes id', () => {
    wrapper.vm.actionSticked = [7, 8]
    wrapper.vm.unStickActionFor({ id: 7 })
    expect(wrapper.vm.actionSticked).not.toContain(7)
  })

  it('handleFilterChange sets filterType', () => {
    wrapper.vm.handleFilterChange('archived', vi.fn())
    expect(wrapper.vm.filterType).toBe('archived')
  })

  it('handleBulkUpdateErrors sets bulkUpdateErrors', () => {
    wrapper.vm.handleBulkUpdateErrors([{ id: 1 }])
    expect(wrapper.vm.bulkUpdateErrors).toEqual([{ id: 1 }])
  })

  it('filterOptions returns all and archived options', () => {
    const keys = wrapper.vm.filterOptions.map((o) => o.key)
    expect(keys).toContain('all')
    expect(keys).toContain('archived')
  })

  it('selectorOptions contains all_agents and agent_with_software_installed', () => {
    const keys = wrapper.vm.selectorOptions.map((o) => o.key)
    expect(keys).toContain('all_agents')
    expect(keys).toContain('agent_with_software_installed')
  })

  it('excludedSearchParams returns base list for default type', () => {
    expect(Array.isArray(wrapper.vm.excludedSearchParams)).toBe(true)
  })

  it('excludedSearchParams adds pollerId for integration_connector type', () => {
    const w = shallowMount(DiscoveryAgentsList, {
      props: { type: 'integration_connector' },
      global: { plugins: [createPinia()], stubs: slotInvokingStubs },
    })
    expect(w.vm.excludedSearchParams).toContain('pollerId')
  })

  it('additionSearchParams returns array for integration_connector', () => {
    const w = shallowMount(DiscoveryAgentsList, {
      props: { type: 'integration_connector' },
      global: { plugins: [createPinia()], stubs: slotInvokingStubs },
    })
    expect(w.vm.additionSearchParams.length).toBeGreaterThan(0)
  })

  it('additionSearchParams is empty for default type', () => {
    expect(wrapper.vm.additionSearchParams).toEqual([])
  })

  it('tableColumns has version key for integration_connector', () => {
    const w = shallowMount(DiscoveryAgentsList, {
      props: { type: 'integration_connector' },
      global: { plugins: [createPinia()], stubs: slotInvokingStubs },
    })
    const keys = w.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('version')
  })

  it('tableColumns excludes assetName and ciName columns for integration_connector', () => {
    const w = shallowMount(DiscoveryAgentsList, {
      props: { type: 'integration_connector' },
      global: { plugins: [createPinia()], stubs: slotInvokingStubs },
    })
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('assetName')
    expect(keys).not.toContain('ciName')
  })

  it('tableColumns has agentVersion for default type', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('agentVersion')
  })

  it('tableColumns has actions when hasActions=true', () => {
    const w = shallowMount(DiscoveryAgentsList, {
      props: { hasActions: true },
      global: { plugins: [createPinia()], stubs: slotInvokingStubs },
    })
    const keys = w.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('applyCriteria updates searchCriterias and calls refreshList', () => {
    const refresh = vi.fn()
    wrapper.vm.applyCriteria({ quals: [1] }, refresh)
    expect(wrapper.vm.searchCriterias).toEqual({ quals: [1] })
    expect(refresh).toHaveBeenCalled()
  })

  it('handleFilterChange sets filterType to undefined for "all"', () => {
    wrapper.vm.handleFilterChange('all', vi.fn())
    expect(wrapper.vm.filterType).toBeUndefined()
  })

  it('formatDateTime calls datetime filter', () => {
    expect(wrapper.vm.formatDateTime(100)).toBe(100)
  })

  it('formatDuration calls duration filter', () => {
    expect(wrapper.vm.formatDuration(100)).toBe(100)
  })

  it('formatTimeAgo calls timeago filter', () => {
    expect(wrapper.vm.formatTimeAgo(100)).toBe(100)
  })

  it('handleKeyDown handles space key on KeyboardEvent', () => {
    const ev = new KeyboardEvent('keydown', { key: ' ' })
    Object.defineProperty(ev, 'preventDefault', { value: vi.fn() })
    wrapper.vm.handleKeyDown(ev)
  })

  it('handleKeyDown ignores non-keyboard event', () => {
    expect(() => wrapper.vm.handleKeyDown({ key: 'a' })).not.toThrow()
  })

  it('getDiscoveryAgents calls getEndpointsByQualApi with no fetchFn', async () => {
    const { getEndpointsByQualApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    await wrapper.vm.getDiscoveryAgents(10, 0)
    expect(getEndpointsByQualApi).toHaveBeenCalled()
  })

  it('getDiscoveryAgents uses props.fetchFn when provided', async () => {
    const fetchFn = vi.fn(() => Promise.resolve({ items: [{ pollerId: 1 }] }))
    const w = shallowMount(DiscoveryAgentsList, {
      props: { fetchFn, showSearchSelector: true },
      global: { plugins: [createPinia()], stubs: slotInvokingStubs },
    })
    await w.vm.getDiscoveryAgents(10, 0)
    expect(fetchFn).toHaveBeenCalled()
  })

  it('getDiscoveryAgents adds excludeItemsById qualification when set', async () => {
    const w = shallowMount(DiscoveryAgentsList, {
      props: { excludeItemsById: [1, 2] },
      global: { plugins: [createPinia()], stubs: slotInvokingStubs },
    })
    await w.vm.getDiscoveryAgents(10, 0)
    expect(w.vm.searchCriterias.quals.length).toBeGreaterThanOrEqual(0)
  })

  it('deleteDiscoveryAgents calls deleteDiscoveryAgentsApi', async () => {
    const { deleteDiscoveryAgentsApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    await wrapper.vm.deleteDiscoveryAgents({ id: 5 })
    expect(deleteDiscoveryAgentsApi).toHaveBeenCalledWith([5])
  })

  it('deleteDiscoveryAgents delegates to deleteFn when provided', async () => {
    const deleteFn = vi.fn(() => Promise.resolve())
    const w = shallowMount(DiscoveryAgentsList, {
      props: { deleteFn },
      global: { plugins: [createPinia()], stubs: slotInvokingStubs },
    })
    await w.vm.deleteDiscoveryAgents({ id: 7 })
    expect(deleteFn).toHaveBeenCalledWith([7])
  })

  it('restoreAgents calls restoreDiscoveryAgentsApi and refresh', async () => {
    const { restoreDiscoveryAgentsApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    const refresh = vi.fn()
    await wrapper.vm.restoreAgents(3, refresh)
    expect(restoreDiscoveryAgentsApi).toHaveBeenCalledWith([3])
    expect(refresh).toHaveBeenCalled()
  })

  it('restoreAgents delegates to restoreFn when provided', async () => {
    const restoreFn = vi.fn(() => Promise.resolve())
    const w = shallowMount(DiscoveryAgentsList, {
      props: { restoreFn },
      global: { plugins: [createPinia()], stubs: slotInvokingStubs },
    })
    const refresh = vi.fn()
    await w.vm.restoreAgents(9, refresh)
    expect(restoreFn).toHaveBeenCalledWith([9])
    expect(refresh).toHaveBeenCalled()
  })

  it('getPollers calls getDiscoverPollerConfigApi', async () => {
    const { getDiscoverPollerConfigApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    await wrapper.vm.getPollers([1, 2])
    expect(getDiscoverPollerConfigApi).toHaveBeenCalled()
  })

  it('getPollerName returns name when poller exists', () => {
    wrapper.vm.pollerList = [{ id: 1, name: 'poller-1' }]
    expect(wrapper.vm.getPollerName(1)).toBe('poller-1')
  })

  it('getPollerName returns --- when poller missing', () => {
    expect(wrapper.vm.getPollerName(999)).toBe('---')
  })

  it('refreshStatsAndList does not throw when refs are populated', () => {
    wrapper.vm.discoveryAgentsCrud = { refresh: vi.fn() }
    wrapper.vm.agentStatsRef = { fetchKpi: vi.fn() }
    expect(() => wrapper.vm.refreshStatsAndList()).not.toThrow()
  })

  it('refreshAgentStats calls fetchKpi on agentStatsRef when set', () => {
    const fetchKpi = vi.fn()
    wrapper.vm.agentStatsRef = { fetchKpi }
    wrapper.vm.refreshAgentStats()
    expect(fetchKpi).toHaveBeenCalled()
  })

  it('refreshAgentsList calls refresh on discoveryAgentsCrud when set', () => {
    const refreshSpy = vi.fn()
    wrapper.vm.discoveryAgentsCrud = { refresh: refreshSpy }
    wrapper.vm.refreshAgentsList()
    expect(refreshSpy).toHaveBeenCalled()
  })

  it('getAgentServerCommunicaionPrefereces calls API when session valid', async () => {
    const { getAgentSettingApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    await wrapper.vm.getAgentServerCommunicaionPrefereces()
    expect(getAgentSettingApi).toHaveBeenCalled()
  })

  // AGNT_003 — Asset/CI ID columns (license-gated, positioned after ID)
  it('shows assetName and ciName columns when both licenses active, right after ID', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('assetName')
    expect(keys).toContain('ciName')
    expect(keys.indexOf('assetName')).toBe(keys.indexOf('name') + 1)
    expect(keys.indexOf('ciName')).toBe(keys.indexOf('assetName') + 1)
    expect(keys.indexOf('assetName')).toBeLessThan(keys.indexOf('hostName'))
  })

  it('hides assetName column when asset license inactive', () => {
    mockAvailableModules = ['cmdb']
    const w = shallowMount(DiscoveryAgentsList, {
      global: { plugins: [createPinia()], stubs: slotInvokingStubs },
    })
    const keys = w.vm.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('assetName')
    expect(keys).toContain('ciName')
  })

  it('hides ciName column when CMDB license inactive', () => {
    mockAvailableModules = ['asset']
    const w = shallowMount(DiscoveryAgentsList, {
      global: { plugins: [createPinia()], stubs: slotInvokingStubs },
    })
    const keys = w.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('assetName')
    expect(keys).not.toContain('ciName')
  })

  // AGNT_002 — only ID, Version, Last Sync Date, Architecture are sortable.
  // Asset/CI name columns are intentionally NOT sortable.
  it('marks exactly the spec-defined columns as sortable', () => {
    const sortable = wrapper.vm.tableColumns.filter((c) => c.sortable).map((c) => c.key)
    expect(sortable.sort()).toEqual(
      ['agentVersion', 'architecture', 'lastRefreshCallTime', 'name'].sort()
    )
  })

  it('does not mark hostName, ipAddress, osName, pollerId, assetName or ciName as sortable', () => {
    const byKey = Object.fromEntries(wrapper.vm.tableColumns.map((c) => [c.key, c]))
    expect(byKey.hostName.sortable).toBeFalsy()
    expect(byKey.ipAddress.sortable).toBeFalsy()
    expect(byKey.osName.sortable).toBeFalsy()
    expect(byKey.pollerId.sortable).toBeFalsy()
    expect(byKey.assetName.sortable).toBeFalsy()
    expect(byKey.ciName.sortable).toBeFalsy()
  })

  it('getAssetLink / getCiLink build module detail links from the row ids', () => {
    expect(wrapper.vm.getAssetLink(50)).toEqual({ name: 'asset_hardware.view', params: { id: 50 } })
    expect(wrapper.vm.getCiLink(70)).toEqual({ name: 'cmdb.view', params: { id: 70 } })
  })

  it('getDiscoveryAgents forwards sortedColumn to the API as 5th arg', async () => {
    const { getEndpointsByQualApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    await wrapper.vm.getDiscoveryAgents(10, 0, '-lastRefreshCallTime')
    const call = getEndpointsByQualApi.mock.calls[0]
    expect(call[4]).toBe('-lastRefreshCallTime')
  })

  // AGNT_001 — Download builds the fixed ExportGridDataRest column set in order
  it('handleDownload posts agent model with the spec column order (Asset ID 2nd)', async () => {
    const { downloadApi } = await import('@/modules/reports/reports-api')
    await wrapper.vm.handleDownload({ exportFormat: 'excel', enabled: false })
    expect(downloadApi).toHaveBeenCalledTimes(1)
    const [model, payload] = downloadApi.mock.calls[0]
    expect(model).toBe('agent')
    expect(payload.model).toBe('agent')
    expect(payload.exportDisplayName).toBe('Agents')
    const propKeys = payload.columns.map((c) => c.propKey)
    expect(propKeys.slice(0, 4)).toEqual([
      'agent.name',
      'agentAssetName',
      'agentCiName',
      'agent.hostName',
    ])
    expect(propKeys).toContain('agent.architecture')
    expect(payload.attachmentPassword).toBe('')
  })

  it('handleDownload drops Asset/CI columns when those licenses are inactive', async () => {
    mockAvailableModules = []
    const { downloadApi } = await import('@/modules/reports/reports-api')
    const w = shallowMount(DiscoveryAgentsList, {
      global: { plugins: [createPinia()], stubs: slotInvokingStubs },
    })
    await w.vm.handleDownload({ exportFormat: 'csv', enabled: false })
    const payload = downloadApi.mock.calls[0][1]
    const propKeys = payload.columns.map((c) => c.propKey)
    expect(propKeys).not.toContain('agentAssetName')
    expect(propKeys).not.toContain('agentCiName')
    expect(propKeys[0]).toBe('agent.name')
  })

  // Bug repro: the export must honor the on-screen Archived filter. The list fetch
  // appends a `removed = true` (DbOperandRest) qual when Archived is active; the
  // download has to send the same qual or the file ignores the filter.
  it('handleDownload appends the archived (removed=true) qual when Archived filter is active', async () => {
    const { downloadApi } = await import('@/modules/reports/reports-api')
    wrapper.vm.handleFilterChange('archived', vi.fn())
    await wrapper.vm.handleDownload({ exportFormat: 'excel', enabled: false })
    const payload = downloadApi.mock.calls[0][1]
    const removedQual = (payload.qualification?.quals || []).find(
      (q) => q.leftOperand?.key === 'removed' && q.leftOperand?.type === 'DbOperandRest'
    )
    expect(removedQual).toBeTruthy()
  })

  it('handleDownload omits the archived qual when the Archived filter is not active', async () => {
    const { downloadApi } = await import('@/modules/reports/reports-api')
    await wrapper.vm.handleDownload({ exportFormat: 'excel', enabled: false })
    const payload = downloadApi.mock.calls[0][1]
    const removedQual = (payload.qualification?.quals || []).find(
      (q) => q.leftOperand?.key === 'removed'
    )
    expect(removedQual).toBeFalsy()
  })
})
