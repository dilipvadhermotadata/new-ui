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
vi.mock('@/constants', () => ({ default: { AGENT: 'agent' } }))
vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'mock-id') }))
vi.mock('@/data/qualification', () => ({
  dropdownTypeMap: { mobile_platform: vi.fn(() => ({ options: [] })) },
}))
vi.mock('@/data/form', () => ({ getOperatorMaps: vi.fn(() => ({ list: [] })) }))
vi.mock('@/components/search/sources', () => ({ mobileAgentExcludeSearchParams: [] }))
vi.mock('@/data/search', () => ({ transformSearchCriteriaForServer: vi.fn(() => ({})) }))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getMobileAgentsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteDiscoveryAgentsApi: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/modules/asset-management/components/discovery-component/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<span/>' },
}))
vi.mock(
  '@/modules/asset-management/components/discovery-component/mobile-agent-settings-drawer.vue',
  () => ({ default: { name: 'MobileAgentSettingsDrawer', template: '<span/>' } })
)
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/filters/duration.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/filters/timeago.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({ attachmentPassword: { value: '' } })),
}))
vi.mock('@/utils/password', () => ({ getEncryptedPassword: vi.fn((p) => (p ? `enc(${p})` : '')) }))
vi.mock('@/modules/reports/reports-api', () => ({
  downloadApi: vi.fn(() => Promise.resolve('track-1')),
}))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', template: '<div><slot name="trigger" /></div>' },
}))

import MobileAgentsList from '@/modules/asset-management/components/discovery-component/mobile-agents-list.vue'

describe('MobileAgentsList', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(MobileAgentsList, {
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('actionSticked defaults to empty array', () => {
    expect(wrapper.vm.actionSticked).toEqual([])
  })

  it('stickActionFor adds id', () => {
    wrapper.vm.stickActionFor({ id: 9 })
    expect(wrapper.vm.actionSticked).toContain(9)
  })

  it('unStickActionFor removes id', () => {
    wrapper.vm.actionSticked = [9]
    wrapper.vm.unStickActionFor({ id: 9 })
    expect(wrapper.vm.actionSticked).not.toContain(9)
  })

  it('tableColumns has expected columns', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
  })

  it('has no Asset/CI columns (out of scope for mobile per spec)', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('assetId')
    expect(keys).not.toContain('ciName')
  })

  // AGNT_006 — only ID, Version, Last Sync Date are sortable
  it('marks only ID, Version and Last Sync Date as sortable', () => {
    const sortable = wrapper.vm.tableColumns.filter((c) => c.sortable).map((c) => c.key)
    expect(sortable.sort()).toEqual(['agentVersion', 'lastRefreshCallTime', 'name'].sort())
    const byKey = Object.fromEntries(wrapper.vm.tableColumns.map((c) => [c.key, c]))
    expect(byKey.ipAddress.sortable).toBeFalsy()
    expect(byKey.osName.sortable).toBeFalsy()
  })

  it('getMobileAgents forwards sortedColumn to the API as 4th arg', async () => {
    const { getMobileAgentsApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    await wrapper.vm.getMobileAgents(10, 0, 'agentVersion')
    expect(getMobileAgentsApi.mock.calls[0][3]).toBe('agentVersion')
  })

  // AGNT_004 — Download builds the fixed mobile column set
  it('handleDownload posts agent model with mobile columns and MobileAgents name', async () => {
    const { downloadApi } = await import('@/modules/reports/reports-api')
    await wrapper.vm.handleDownload({ exportFormat: 'excel', enabled: false })
    const [model, payload] = downloadApi.mock.calls[0]
    expect(model).toBe('agent')
    expect(payload.exportDisplayName).toBe('MobileAgents')
    expect(payload.columns.map((c) => c.propKey)).toEqual([
      'agent.name',
      'agent.ipAddress',
      'agent.osName',
      'agent.agentVersion',
      'agent.lastRefreshCallTime',
    ])
  })
})
