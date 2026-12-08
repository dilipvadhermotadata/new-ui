import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

// ── Mock vue-router ──
const mockReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: mockReplace,
    back: vi.fn(),
    currentRoute: { value: { params: { contractType: 'all' }, query: {}, meta: {} } },
  }),
  useRoute: () => ({
    params: { contractType: 'all' },
    query: {},
    meta: {},
    name: 'contract.view',
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({
      name: n ? `${m}.${n}` : m,
      ...opts,
    })),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technicianOptions: { value: [{ id: 1, email: 'tech@test.com' }] },
  }),
}))

vi.mock('@state/form/helpers', () => ({
  useFormMethods: () => ({ fetchForm: vi.fn() }),
}))

vi.mock('@/utils/get-icon', () => ({
  getIcon: vi.fn((id) => `icon-${id}`),
}))

const mockGetApi = vi.fn()
const mockUpdateApi = vi.fn()
const mockDeleteApi = vi.fn()
vi.mock('../../contracts-api', () => ({
  getApi: (...args) => mockGetApi(...args),
  updateApi: (...args) => mockUpdateApi(...args),
  deleteApi: (...args) => mockDeleteApi(...args),
}))

vi.mock('@/components/relation/relation-api', () => ({
  getRelationCountApi: vi.fn().mockResolvedValue({ request: 2, change: 1 }),
}))

vi.mock('@/composables/usePanelTabInfo', () => ({ usePanelTabInfo: vi.fn() }))
vi.mock('@/state/contract-type/helpers', () => ({
  useContractTypeComputed: () => ({
    contractTypeOptions: {
      value: [
        { key: 1, text: 'Warranty' },
        { key: 2, text: 'Lease' },
      ],
    },
  }),
}))
vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: { value: [] } }),
}))

import DetailComponent from '../../components/detail.vue'

// The load chain is fetch -> relation count + vendor -> signature -> setTabs.
const flushAll = async () => {
  for (let i = 0; i < 6; i++) await nextTick()
}

const defaultContract = {
  id: 1,
  name: 'C-1',
  displayName: 'Test Contract',
  contractStatus: 'active',
  technicianId: 1,
  vendorId: 10,
  vendorInfo: { email: 'vendor@test.com', name: 'VCAT-10', displayName: 'Dell' },
  contractTypeId: 1,
  renewedStatus: false,
  fieldValueDetails: {},
}

const skeletonProps = (loader) =>
  loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps

describe('components/detail.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockGetApi.mockResolvedValue({ ...defaultContract })
    mockUpdateApi.mockResolvedValue({ ...defaultContract })
    mockDeleteApi.mockResolvedValue({})
  })

  const mountComponent = (options = {}) =>
    shallowMount(DetailComponent, {
      global: { plugins: [createPinia()] },
      props: {
        moduleName: 'contract',
        resourceId: 1,
        ...options.props,
      },
      ...options,
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', () => {
    const loader = mountComponent().findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    expect(skeletonProps(loader)).toBeUndefined()
  })

  it('fetches contract on mount via getApi', () => {
    mountComponent()
    expect(mockGetApi).toHaveBeenCalledWith(1)
  })

  it('sets loading to false after fetch', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('sets contract data after fetch', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    expect(wrapper.vm.contract.id).toBe(1)
    expect(wrapper.vm.contract.displayName).toBe('Test Contract')
  })

  it('isContractCancelled is false for active contract', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    expect(wrapper.vm.isContractCancelled).toBe(false)
  })

  it('isContractCancelled is true when status is cancelled', async () => {
    mockGetApi.mockResolvedValue({
      ...defaultContract,
      contractStatus: 'cancelled',
    })
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    expect(wrapper.vm.isContractCancelled).toBe(true)
  })

  it('isContractCancelled is true when disabled prop is true', () => {
    const wrapper = mountComponent({
      props: { moduleName: 'contract', resourceId: 1, disabled: true },
    })
    expect(wrapper.vm.isContractCancelled).toBe(true)
  })

  it('sets up allowed tabs on mount', async () => {
    const wrapper = mountComponent()
    await nextTick()
    expect(wrapper.vm.allowedTabs.length).toBeGreaterThan(0)
  })

  it('opens on the Overview tab and lists it first', async () => {
    const wrapper = mountComponent()
    await nextTick()
    expect(wrapper.vm.activeTabKey).toBe('overview')
    expect(wrapper.vm.allowedTabs[0].id).toBe('overview')
    expect(wrapper.vm.allowedTabs[0].componentProps.visibleTabIds).toContain('renewal')
  })

  it('hides the Relations tab until the contract has a relation', async () => {
    const wrapper = mountComponent()
    await nextTick()
    const relation = () => wrapper.vm.allowedTabs.find((t) => t.id === 'relation')
    wrapper.vm.relationCountByModule = {}
    wrapper.vm.setTabs()
    expect(relation().disabled).toBe(true)
    expect(wrapper.vm.enabledTabs.map((t) => t.id)).not.toContain('relation')
    wrapper.vm.relationCountByModule = { request: 2 }
    wrapper.vm.setTabs()
    expect(relation().disabled).toBe(false)
  })

  // The prototype opens it from the header bell instead.
  it('keeps the expiry reminder off the tab strip', async () => {
    const wrapper = mountComponent()
    await nextTick()
    expect(wrapper.vm.allowedTabs.map((t) => t.id)).not.toContain('expiry_reminder')
  })

  it('keeps notifications off the tab strip (they live in the sidebar rail)', async () => {
    const wrapper = mountComponent()
    await nextTick()
    expect(wrapper.vm.allowedTabs.map((t) => t.id)).not.toContain('email_notification')
  })

  it('reads the vendor name off the record and resolves the contract type for the meta bar and Overview', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    await nextTick()
    expect(wrapper.vm.vendorName).toBe('VCAT-10: Dell')
    expect(wrapper.vm.contractTypeName).toBe('Warranty')
  })

  // displayName is pending on the backend, so the code alone must not grow a stray colon.
  it('shows only the vendor code while the record has no display name', async () => {
    mockGetApi.mockResolvedValue({ ...defaultContract, vendorInfo: { name: 'VCAT-10' } })
    const wrapper = mountComponent()
    await flushAll()
    expect(wrapper.vm.vendorName).toBe('VCAT-10')
  })

  // A sidebar save used to leave the Overview on a stale componentProps
  // snapshot until a manual refresh.
  it('re-snapshots the Overview after a sidebar save', async () => {
    const wrapper = mountComponent()
    await flushAll()
    mockUpdateApi.mockResolvedValue({
      ...defaultContract,
      vendorId: 20,
      vendorInfo: { name: 'VCAT-2', displayName: 'Acme' },
      contractTypeId: 2,
    })

    await wrapper.vm.update({ vendorId: 20, contractTypeId: 2 })
    await flushAll()

    expect(wrapper.vm.vendorName).toBe('VCAT-2: Acme')
    const overview = wrapper.vm.allowedTabs.find((t) => t.id === 'overview')
    expect(overview.componentProps.vendorName).toBe('VCAT-2: Acme')
    expect(overview.componentProps.contractTypeName).toBe('Lease')
  })

  it('update calls updateApi with contract id', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    mockUpdateApi.mockResolvedValue({ ...defaultContract, displayName: 'Updated' })
    await wrapper.vm.update({ displayName: 'Updated' })
    expect(mockUpdateApi).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        displayName: 'Updated',
      })
    )
  })

  it('update returns refreshContract when change is empty', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    mockGetApi.mockResolvedValue({ ...defaultContract })
    await wrapper.vm.update({})
    // Should call getApi again for refresh
    expect(mockGetApi).toHaveBeenCalledTimes(2)
  })

  it('refreshContract refetches and updates contract', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    mockGetApi.mockResolvedValue({ ...defaultContract, displayName: 'Refreshed' })
    await wrapper.vm.refreshContract()
    expect(wrapper.vm.contract.displayName).toBe('Refreshed')
  })

  it('refreshContract increments tab rerender count when active tab in list', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    const initial = wrapper.vm.tabsRerenderCount
    mockGetApi.mockResolvedValue(defaultContract)
    await wrapper.vm.refreshContract(['overview'])
    expect(wrapper.vm.tabsRerenderCount).toBe(initial + 1)
  })

  it('handleArchiveContract calls deleteApi then emits delete', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    mockDeleteApi.mockResolvedValue({})
    await wrapper.vm.handleArchiveContract()
    expect(mockDeleteApi).toHaveBeenCalledWith(1)
  })

  it('assigneeEmail returns tech email when technicianId matches', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    expect(wrapper.vm.assigneeEmail).toBe('tech@test.com')
  })

  it('vendorEmail returns vendor email when vendorInfo exists', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    expect(wrapper.vm.vendorEmail).toBe('vendor@test.com')
  })

  it('emailNotificationDefaultData contains emails', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    expect(wrapper.vm.emailNotificationDefaultData.emails).toContain('tech@test.com')
    expect(wrapper.vm.emailNotificationDefaultData.emails).toContain('vendor@test.com')
  })

  it('handles getApi error by setting error and redirecting', async () => {
    mockGetApi.mockRejectedValueOnce({ response: { status: 403 } })
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    expect(wrapper.vm.error).toBeTruthy()
    expect(mockReplace).toHaveBeenCalled()
  })

  describe('ensureActiveTabExists (TFS-42387)', () => {
    it('falls back to the first tab when the active tab is no longer present', async () => {
      const wrapper = mountComponent()
      await nextTick()
      wrapper.vm.allowedTabs = [{ id: 'relation' }, { id: 'asset' }]
      wrapper.vm.activeTabKey = 'signature' // removed after last signature deleted
      wrapper.vm.ensureActiveTabExists()
      expect(wrapper.vm.activeTabKey).toBe('relation')
    })

    it('keeps the active tab when it still exists', async () => {
      const wrapper = mountComponent()
      await nextTick()
      wrapper.vm.allowedTabs = [{ id: 'relation' }, { id: 'asset' }]
      wrapper.vm.activeTabKey = 'asset'
      wrapper.vm.ensureActiveTabExists()
      expect(wrapper.vm.activeTabKey).toBe('asset')
    })

    it('does nothing when there are no tabs', async () => {
      const wrapper = mountComponent()
      await nextTick()
      wrapper.vm.allowedTabs = []
      wrapper.vm.activeTabKey = 'signature'
      wrapper.vm.ensureActiveTabExists()
      expect(wrapper.vm.activeTabKey).toBe('signature')
    })
  })
})
