import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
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
vi.mock('@/constants', () => ({ default: { POLLER: 'poller' } }))
vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'mock-id') }))
vi.mock('@/data/search', () => ({ transformSearchCriteriaForServer: vi.fn(() => ({})) }))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/components/search/sources', () => ({ discoveryPollerConfigExcludeSearchParams: [] }))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getDiscoverPollerConfigApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteDiscoveryPollerConfigApi: vi.fn(() => Promise.resolve()),
}))
vi.mock(
  '@/modules/asset-management/components/discovery-component/bulk-update-error-drawer.vue',
  () => ({ default: { name: 'BulkUpdateErrorDrawer', template: '<span/>' } })
)
vi.mock('@/modules/asset-management/components/discovery-component/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<span/>' },
}))
vi.mock(
  '@/modules/asset-management/components/discovery-component/discovery-poller-config-settings-drawer.vue',
  () => ({ default: { name: 'DiscoveryPollerConfigSettingsDrawer', template: '<span/>' } })
)
vi.mock('@/modules/asset-management/components/discovery-component/poller-build.vue', () => ({
  default: { name: 'PollerBuild', template: '<span/>' },
}))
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

import DiscoveryPollerConfig from '@/modules/asset-management/components/discovery-component/discovery-poller-config.vue'

describe('DiscoveryPollerConfig', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(DiscoveryPollerConfig, {
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns contains expected columns', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('hostName')
    expect(keys).toContain('actions')
  })

  it('bulkUpdateErrors defaults to null', () => {
    expect(wrapper.vm.bulkUpdateErrors).toBeNull()
  })

  it('stickActionFor adds id', () => {
    wrapper.vm.stickActionFor({ id: 3 })
    expect(wrapper.vm.actionSticked).toContain(3)
  })

  it('unStickActionFor removes id', () => {
    wrapper.vm.actionSticked = [3, 4]
    wrapper.vm.unStickActionFor({ id: 3 })
    expect(wrapper.vm.actionSticked).not.toContain(3)
  })

  it('handleBulkUpdateErrors sets errors', () => {
    wrapper.vm.handleBulkUpdateErrors([{ id: 1 }])
    expect(wrapper.vm.bulkUpdateErrors).toEqual([{ id: 1 }])
  })

  // AGNT_007 — only ID, Poller Version, Last Sync Date are sortable
  it('marks only ID, Poller Version and Last Sync Date as sortable', () => {
    const sortable = wrapper.vm.tableColumns.filter((c) => c.sortable).map((c) => c.key)
    expect(sortable.sort()).toEqual(['lastRefreshCallTime', 'name', 'pollerVersion'].sort())
    const byKey = Object.fromEntries(wrapper.vm.tableColumns.map((c) => [c.key, c]))
    expect(byKey.hostName.sortable).toBeFalsy()
    expect(byKey.ipAddress.sortable).toBeFalsy()
    expect(byKey.osName.sortable).toBeFalsy()
    expect(byKey.nmapStatus.sortable).toBeFalsy()
  })

  it('getDiscoverPollerConfig forwards sortedColumn to the API as 5th arg', async () => {
    const { getDiscoverPollerConfigApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    await wrapper.vm.getDiscoverPollerConfig(10, 0, 'pollerVersion')
    expect(getDiscoverPollerConfigApi.mock.calls[0][4]).toBe('pollerVersion')
  })

  // AGNT_005 — Download builds the fixed poller column set
  it('handleDownload posts poller model with poller columns and DiscoveryPollers name', async () => {
    const { downloadApi } = await import('@/modules/reports/reports-api')
    await wrapper.vm.handleDownload({ exportFormat: 'excel', enabled: false })
    const [model, payload] = downloadApi.mock.calls[0]
    expect(model).toBe('poller')
    expect(payload.exportDisplayName).toBe('DiscoveryPollers')
    expect(payload.columns.map((c) => c.propKey)).toEqual([
      'poller.name',
      'poller.hostName',
      'poller.ipAddress',
      'poller.osName',
      'poller.pollerVersion',
      'poller.nmapStatus',
      'poller.lastRefreshCallTime',
      'poller.credentialProfileName',
    ])
  })
})
