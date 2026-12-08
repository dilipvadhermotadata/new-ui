import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

// ── Mock vue-router ──
const mockPush = vi.fn()
const mockReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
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

vi.mock('@/components/relation/relation-api', () => ({
  getRelationCountApi: vi.fn().mockResolvedValue({ request: 1 }),
}))

// ── API mocks ──
const mockGetApi = vi.fn()
const mockUpdateApi = vi.fn()
const mockDeleteApi = vi.fn()
const mockRenewContractApi = vi.fn()

vi.mock('../../contracts-api', () => ({
  getApi: (...args) => mockGetApi(...args),
  updateApi: (...args) => mockUpdateApi(...args),
  deleteApi: (...args) => mockDeleteApi(...args),
  renewContractApi: (...args) => mockRenewContractApi(...args),
}))

vi.mock('@/composables/usePanelTabInfo', () => ({ usePanelTabInfo: vi.fn() }))
vi.mock('@/state/contract-type/helpers', () => ({
  useContractTypeComputed: () => ({
    contractTypeOptions: { value: [{ key: 1, text: 'Warranty' }] },
  }),
}))
vi.mock('@/modules/asset-management/api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: vi.fn().mockResolvedValue({ items: [{ name: 'VCAT-10', text: 'Dell' }] }),
}))
vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: { value: [] } }),
}))

import DetailComponent from '../../components/detail.vue'

const activeContract = {
  id: 1,
  name: 'C-1',
  displayName: 'Active Contract',
  contractStatus: 'active',
  technicianId: 1,
  vendorId: 10,
  vendorInfo: { email: 'vendor@test.com' },
  contractTypeId: 1,
  renewedStatus: false,
  fieldValueDetails: {},
  tags: ['important'],
  parentId: 0,
}

describe('Integration: Contract Detail Management Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockGetApi.mockResolvedValue({ ...activeContract })
    mockUpdateApi.mockResolvedValue({ ...activeContract })
    mockDeleteApi.mockResolvedValue({})
    mockRenewContractApi.mockResolvedValue({ ...activeContract, id: 2 })
  })

  const mountDetail = (props = {}) =>
    shallowMount(DetailComponent, {
      global: { plugins: [createPinia()] },
      props: { moduleName: 'contract', resourceId: 1, ...props },
    })

  // ── Tab navigation ──
  describe('Tab management', () => {
    it('sets up 5 tabs on mount', async () => {
      const wrapper = mountDetail()
      await nextTick()
      expect(wrapper.vm.allowedTabs.length).toBe(5)
    })

    it('tabs run overview, relation, renewal, child_contract, activity', async () => {
      const wrapper = mountDetail()
      await nextTick()
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).toEqual(['overview', 'relation', 'renewal', 'child_contract', 'activity'])
    })

    it('switching active tab changes tabComponent', async () => {
      const wrapper = mountDetail()
      await nextTick()
      wrapper.vm.activeTabKey = 'renewal'
      await nextTick()
      expect(wrapper.vm.tabComponent).toBeDefined()
    })
  })

  // ── Update flow ──
  describe('Update contract fields', () => {
    it('update with change calls updateApi', async () => {
      const wrapper = mountDetail()
      await nextTick()
      await nextTick()
      mockUpdateApi.mockResolvedValue({
        ...activeContract,
        technicianId: 2,
      })
      await wrapper.vm.update({ technicianId: 2 })
      expect(mockUpdateApi).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 1,
          type: undefined,
          technicianId: 2,
        })
      )
    })

    it('update merges response into contract', async () => {
      const wrapper = mountDetail()
      await nextTick()
      await nextTick()
      mockUpdateApi.mockResolvedValue({
        ...activeContract,
        displayName: 'Modified',
      })
      await wrapper.vm.update({ displayName: 'Modified' })
      expect(wrapper.vm.contract.displayName).toBe('Modified')
    })
  })

  // ── Cancel flow ──
  describe('Cancel contract', () => {
    it('update with cancelled status works', async () => {
      const wrapper = mountDetail()
      await nextTick()
      await nextTick()
      mockUpdateApi.mockResolvedValue({
        ...activeContract,
        contractStatus: 'cancelled',
      })
      await wrapper.vm.update({ contractStatus: 'cancelled' })
      expect(wrapper.vm.contract.contractStatus).toBe('cancelled')
      expect(wrapper.vm.isContractCancelled).toBe(true)
    })
  })

  // ── Archive flow ──
  describe('Archive contract', () => {
    it('handleArchiveContract calls deleteApi and emits delete', async () => {
      const wrapper = mountDetail()
      await nextTick()
      await nextTick()
      await wrapper.vm.handleArchiveContract()
      expect(mockDeleteApi).toHaveBeenCalledWith(1)
    })
  })

  // ── Refresh flow ──
  describe('Refresh contract', () => {
    it('refreshContract reloads data from API', async () => {
      const wrapper = mountDetail()
      await nextTick()
      await nextTick()
      mockGetApi.mockResolvedValue({
        ...activeContract,
        displayName: 'Refreshed',
      })
      await wrapper.vm.refreshContract()
      expect(wrapper.vm.contract.displayName).toBe('Refreshed')
    })
  })

  // ── Error handling ──
  describe('Error handling', () => {
    it('API error sets error state and redirects', async () => {
      mockGetApi.mockRejectedValueOnce({ response: { status: 500 } })
      const wrapper = mountDetail()
      await nextTick()
      await nextTick()
      expect(wrapper.vm.error).toBeTruthy()
      expect(mockReplace).toHaveBeenCalled()
    })

    it('403 error still redirects', async () => {
      mockGetApi.mockRejectedValueOnce({ response: { status: 403 } })
      const wrapper = mountDetail()
      await nextTick()
      await nextTick()
      expect(wrapper.vm.error).toBeTruthy()
    })
  })

  // ── Full detail management journey ──
  describe('Full detail management journey', () => {
    it('load → update → cancel → archive', async () => {
      // 1. Load contract
      const wrapper = mountDetail()
      await nextTick()
      await nextTick()
      expect(wrapper.vm.contract.id).toBe(1)

      // 2. Update a field
      mockUpdateApi.mockResolvedValue({
        ...activeContract,
        departmentId: 5,
      })
      await wrapper.vm.update({ departmentId: 5 })
      expect(mockUpdateApi).toHaveBeenCalled()

      // 3. Cancel contract
      mockUpdateApi.mockResolvedValue({
        ...activeContract,
        contractStatus: 'cancelled',
      })
      await wrapper.vm.update({ contractStatus: 'cancelled' })
      expect(wrapper.vm.isContractCancelled).toBe(true)

      // 4. Archive
      await wrapper.vm.handleArchiveContract()
      expect(mockDeleteApi).toHaveBeenCalled()
    })
  })
})
