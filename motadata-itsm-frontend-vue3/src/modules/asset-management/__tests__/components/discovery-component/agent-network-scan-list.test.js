import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const apiMocks = vi.hoisted(() => ({
  getAgentNetworkScanApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 1, credentialProfileId: 10 }], total: 1 })
  ),
  deleteAgentNetworkScanApi: vi.fn(() => Promise.resolve()),
  createAgentNetworkScanApi: vi.fn(() => Promise.resolve({})),
  updateAgentNetworkScanApi: vi.fn(() => Promise.resolve({})),
  executeInstallationAgentNetworkScanApi: vi.fn(() => Promise.resolve()),
  testAgentDomainScanApi: vi.fn(() => Promise.resolve({ discovered: true })),
  getCredentialProfileApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 10, name: 'Profile-10' }] })
  ),
  errorNotification: vi.fn(),
  successNotification: vi.fn(),
}))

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
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ isSaasApplication: { value: false } })),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: vi.fn(() => ({
    errorNotification: apiMocks.errorNotification,
    successNotification: apiMocks.successNotification,
  })),
}))
vi.mock('@/constants', () => ({
  default: { ASSET_HARDWARE: 'asset_hardware', AGENT: 'agent' },
}))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/modules/asset/components/bulk-update-error-drawer.vue', () => ({
  default: { name: 'BulkUpdateErrorDrawer', template: '<span/>' },
}))
vi.mock(
  '@/modules/asset-management/components/discovery-component/action-menu-items/execute-installation-agent-network-scan.vue',
  () => ({ default: { name: 'ExecuteInstallationAgentNetworkScan', template: '<span/>' } })
)
vi.mock(
  '@/modules/asset-management/components/discovery-component/action-menu-items/execute-uninstallation-agent-network-scan.vue',
  () => ({ default: { name: 'ExecuteUninstallationAgentNetworkScan', template: '<span/>' } })
)
vi.mock(
  '@/modules/asset-management/components/discovery-component/agent-network-action-menu.vue',
  () => ({ default: { name: 'AgentNetworkActionMenu', template: '<span/>' } })
)
vi.mock(
  '@/modules/asset-management/components/discovery-component/agent-network-scan-form.vue',
  () => ({ default: { name: 'AgentNetworkScanForm', template: '<span/>' } })
)
vi.mock('@/modules/asset-management/api/agent-network-scan-api', () => ({
  getAgentNetworkScanApi: apiMocks.getAgentNetworkScanApi,
  deleteAgentNetworkScanApi: apiMocks.deleteAgentNetworkScanApi,
  createAgentNetworkScanApi: apiMocks.createAgentNetworkScanApi,
  updateAgentNetworkScanApi: apiMocks.updateAgentNetworkScanApi,
  executeInstallationAgentNetworkScanApi: apiMocks.executeInstallationAgentNetworkScanApi,
  testAgentDomainScanApi: apiMocks.testAgentDomainScanApi,
}))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getCredentialProfileApi: apiMocks.getCredentialProfileApi,
}))

import AgentNetworkScanList from '@/modules/asset-management/components/discovery-component/agent-network-scan-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  setup(_, { slots }) {
    return () => {
      const out = []
      const noop = () => {}
      const refreshList = noop
      if (slots['add-controls'])
        out.push(slots['add-controls']({ refreshList, create: noop }))
      if (slots['before-list']) out.push(slots['before-list']())
      if (slots['form-header']) out.push(slots['form-header']({ item: { id: 1 } }))
      if (slots['form-items'])
        out.push(slots['form-items']({ item: { id: 1, name: 'a' }, resetForm: noop }))
      if (slots['form-actions'])
        out.push(
          slots['form-actions']({
            submit: noop,
            cancel: noop,
            item: { id: 1, fetchFromDomain: true },
            processing: false,
            validate: () => Promise.resolve(true),
          })
        )
      if (slots.credentialProfileId)
        out.push(slots.credentialProfileId({ item: { credentialProfileId: 10 } }))
      if (slots.name) out.push(slots.name({ item: { name: 'n' }, edit: noop }))
      if (slots.ipRangeType)
        out.push(slots.ipRangeType({ item: { ipRangeType: 'entire_network' }, edit: noop }))
      if (slots.ipRangeType)
        out.push(slots.ipRangeType({ item: { ipRangeType: null }, edit: noop }))
      if (slots.createdBy)
        out.push(slots.createdBy({ item: { createdBy: 1, createdAt: 'now' } }))
      if (slots.actions)
        out.push(
          slots.actions({
            item: { id: 5, credentialProfileId: 10 },
            remove: noop,
            edit: noop,
            refreshList,
          })
        )
      return out
    }
  },
}

const localStubs = { FlotoCrudContainer: FlotoCrudContainerStub }

const factory = (props = {}) =>
  shallowMount(AgentNetworkScanList, {
    props,
    global: { plugins: [createPinia()], stubs: localStubs },
  })

describe('AgentNetworkScanList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(factory().exists()).toBe(true)
  })

  it('bulkUpdateErrors defaults to null', () => {
    expect(factory().vm.bulkUpdateErrors).toBeNull()
  })

  it('tableColumns has name key', () => {
    expect(factory().vm.tableColumns.map((c) => c.key)).toContain('name')
  })

  it('getCredentialProfileName returns --- when not found', () => {
    expect(factory().vm.getCredentialProfileName({ credentialProfileId: 999 })).toBe('---')
  })

  it('handleBulkUpdateErrors sets bulkUpdateErrors', () => {
    const wrapper = factory()
    wrapper.vm.handleBulkUpdateErrors([{ id: 1, message: 'Error' }])
    expect(wrapper.vm.bulkUpdateErrors).toEqual([{ id: 1, message: 'Error' }])
  })

  it('defaultItem has expected structure', () => {
    const wrapper = factory()
    expect(wrapper.vm.defaultItem.ipRangeType).toBe('entire_network')
    expect(wrapper.vm.defaultItem.pollerCommunication).toBe(false)
  })

  it('getAgentNetworkScan fetches and loads credential profiles', async () => {
    const wrapper = factory()
    await wrapper.vm.getAgentNetworkScan(25, 0)
    expect(apiMocks.getAgentNetworkScanApi).toHaveBeenCalled()
    await flushPromises()
    expect(apiMocks.getCredentialProfileApi).toHaveBeenCalled()
  })

  it('getCredentialProfileName returns profile name once loaded', async () => {
    const wrapper = factory()
    await wrapper.vm.getAgentNetworkScan(25, 0)
    await flushPromises()
    expect(wrapper.vm.getCredentialProfileName({ credentialProfileId: 10 })).toBe('Profile-10')
  })

  it('createAgentNetworkScan calls API with enabled:true', async () => {
    const wrapper = factory()
    wrapper.vm.list = { refresh: vi.fn() }
    await wrapper.vm.createAgentNetworkScan({ name: 'x' })
    expect(apiMocks.createAgentNetworkScanApi).toHaveBeenCalledWith({ name: 'x', enabled: true })
  })

  it('updateAgentNetworkScan calls update API and refreshes', async () => {
    const wrapper = factory()
    wrapper.vm.list = { refresh: vi.fn() }
    await wrapper.vm.updateAgentNetworkScan({ id: 1, name: 'y' })
    expect(apiMocks.updateAgentNetworkScanApi).toHaveBeenCalledWith({ id: 1, name: 'y' })
  })

  it('deleteAgentNetworkScan calls API with id', async () => {
    const wrapper = factory()
    await wrapper.vm.deleteAgentNetworkScan({ id: 9 })
    expect(apiMocks.deleteAgentNetworkScanApi).toHaveBeenCalledWith(9)
  })

  it('handleExecuteInstallation calls execute API', async () => {
    const wrapper = factory()
    await wrapper.vm.handleExecuteInstallation({ id: 3 }, 'install')
    expect(apiMocks.executeInstallationAgentNetworkScanApi).toHaveBeenCalledWith(3, 'install')
  })

  it('testConnection wraps data with domainNetworkRest and calls API', async () => {
    apiMocks.testAgentDomainScanApi.mockResolvedValueOnce({ discovered: true })
    const wrapper = factory()
    wrapper.vm.testConnection({ host: 'x' })
    expect(wrapper.vm.testProcessing).toBe(true)
    await flushPromises()
    expect(apiMocks.testAgentDomainScanApi).toHaveBeenCalled()
    expect(apiMocks.successNotification).toHaveBeenCalled()
  })

  it('testFn shows errorNotification when not discovered', async () => {
    apiMocks.testAgentDomainScanApi.mockResolvedValueOnce({ discovered: false, errorMsg: 'err' })
    const wrapper = factory()
    await wrapper.vm.testFn({})
    expect(apiMocks.errorNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'err' })
    )
  })

  it('testFn falls back to "---" when errorMsg missing', async () => {
    apiMocks.testAgentDomainScanApi.mockResolvedValueOnce({ discovered: false })
    const wrapper = factory()
    await wrapper.vm.testFn({})
    expect(apiMocks.errorNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: '---' })
    )
  })

  it('refresh delegates to list.refresh()', () => {
    const wrapper = factory()
    const refresh = vi.fn()
    wrapper.vm.list = { refresh }
    wrapper.vm.refresh()
    expect(refresh).toHaveBeenCalled()
  })
})
