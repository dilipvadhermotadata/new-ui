import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/components/bulk-action-menu.vue', () => ({ default: { name: 'BulkActionMenu', template: '<span><slot name="delete"/><slot name="archive"/><slot name="restore"/><slot name="upgrade"/></span>' } }))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  restoreDiscoveryAgentsApi: vi.fn(() => Promise.resolve({ failed: [] })),
  deleteDiscoveryAgentsApi: vi.fn(() => Promise.resolve({ failed: [] })),
  deleteDiscoveryPollerConfigApi: vi.fn(() => Promise.resolve()),
  deleteCredentialProfileApi: vi.fn(() => Promise.resolve({ failed: [] })),
  restoreCredentialProfileApi: vi.fn(() => Promise.resolve({ failed: [] })),
  upgradePollerApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))
vi.mock('@/modules/asset-management/api/rdp-configuration-api', () => ({
  deleteRdpAgentsApi: vi.fn(() => Promise.resolve({ failed: [] })),
  restoreRdpAgentsApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))
vi.mock('@/modules/integration/integration-connector-api', () => ({
  restoreIntegrationConnectorApi: vi.fn(() => Promise.resolve({ failed: [] })),
  deleteIntegrationConnectorApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))
vi.mock('@/modules/asset-management/components/discovery-component/action-menu-items/delete.vue', () => ({ default: { name: 'Delete', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/action-menu-items/archive.vue', () => ({ default: { name: 'Archive', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/action-menu-items/upgrade.vue', () => ({ default: { name: 'Upgrade', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/action-menu-items/restore.vue', () => ({ default: { name: 'Restore', template: '<span/>' } }))

import BulkActions from '@/modules/asset-management/components/discovery-component/bulk-actions.vue'

const defaultProps = {
  selectedItemIds: [1, 2],
  selectedItemFullDetails: [{ id: 1, displayName: 'A', name: 'a' }, { id: 2, displayName: 'B', name: 'b' }],
  toggleSelectAll: vi.fn(),
  refreshList: vi.fn(() => Promise.resolve()),
  type: 'discovery_agent',
}

describe('BulkActions', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(BulkActions, {
      props: defaultProps,
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('actions is archive when filter is not archived and type is regular', () => {
    expect(wrapper.vm.actions).toContain('archive')
  })

  it('actions shows delete and restore when filter is archived', async () => {
    await wrapper.setProps({ filter: 'archived' })
    expect(wrapper.vm.actions).toContain('delete')
    expect(wrapper.vm.actions).toContain('restore')
  })

  it('actions shows only delete for mobile_agents', async () => {
    await wrapper.setProps({ type: 'mobile_agents', filter: undefined })
    expect(wrapper.vm.actions).toEqual(['delete'])
  })

  it('actions shows delete and upgrade for poller', async () => {
    await wrapper.setProps({ type: 'poller', filter: undefined })
    expect(wrapper.vm.actions).toContain('delete')
    expect(wrapper.vm.actions).toContain('upgrade')
  })

  it('emits bulk-update-error on failed response', () => {
    wrapper.vm.handleFailedResponse([{ id: 1, message: 'Err' }])
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })
})
