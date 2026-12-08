import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

// ── Mock vue-router ──
const mockPush = vi.fn()
const mockReplace = vi.fn()
const mockBack = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
    currentRoute: { value: { params: { id: '1' }, query: {}, meta: {} } },
  }),
  useRoute: () => ({
    params: { id: '1' },
    query: {},
    meta: {},
    name: 'contract',
  }),
}))

// ── Mock composables ──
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

vi.mock('@constants', () => ({ default: { CONTRACT: 'contract' } }))

vi.mock('@/data/form', () => ({
  flattenFields: vi.fn(() => []),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({})),
  isArchivedQualExist: vi.fn(() => false),
  isSpamQualExist: vi.fn(() => false),
}))

vi.mock('@state/form/helpers', () => ({
  useFormComputed: () => ({ contractForm: { value: {} } }),
  useFormMethods: () => ({ fetchForm: vi.fn() }),
}))

vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    forms: {},
    getFormByModule: vi.fn(() => null),
  }),
}))

vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => ({}),
  usePageMethods: () => ({ fetchPage: vi.fn() }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    preferences: { value: {} },
    myAllowedModules: { value: ['contract'] },
    attachmentPassword: { value: '' },
    defaultListingColumns: { value: () => [] },
  }),
  usePreferenceMethods: () => ({
    fetchPreferences: vi.fn(),
    updateModulePreference: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
}))

vi.mock('@/modules/asset-management/api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/modules/ticket/ticket-api', () => ({
  exportDataApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/reports/reports-api', () => ({
  downloadApi: vi.fn().mockResolvedValue({}),
}))

// ── Mock API layer ──
const mockSearchApi = vi.fn()
const mockCreateApi = vi.fn()
const mockUpdateApi = vi.fn()
const mockDeleteApi = vi.fn()
const mockGetApi = vi.fn()
const mockBulkDeleteApi = vi.fn()

vi.mock('../../contracts-api', () => ({
  searchContractsApi: (...args) => mockSearchApi(...args),
  createApi: (...args) => mockCreateApi(...args),
  updateApi: (...args) => mockUpdateApi(...args),
  deleteApi: (...args) => mockDeleteApi(...args),
  getApi: (...args) => mockGetApi(...args),
  bulkDeleteApi: (...args) => mockBulkDeleteApi(...args),
}))

vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: vi.fn(() =>
    Object.freeze([
      { key: 'name', name: 'ID', default: true },
      { key: 'displayName', name: 'Name', default: true },
    ])
  ),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technicianOptions: { value: [] },
  }),
}))

vi.mock('@/utils/get-icon', () => ({
  getIcon: vi.fn((id) => `icon-${id}`),
}))

vi.mock('@/components/relation/relation-api', () => ({
  getRelationCountApi: vi.fn().mockResolvedValue({}),
}))

import ListView from '../../views/list.vue'
import CreateView from '../../views/create.vue'
import DetailComponent from '../../components/detail.vue'

const sampleContract = {
  id: 1,
  name: 'C-1',
  displayName: 'Test Contract',
  contractStatus: 'active',
  technicianId: 1,
  vendorId: 10,
  contractTypeId: 1,
  renewedStatus: false,
  fieldValueDetails: {},
}

describe('Integration: Contract CRUD Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockSearchApi.mockResolvedValue({
      items: [sampleContract],
      total: 1,
    })
    mockCreateApi.mockResolvedValue(sampleContract)
    mockGetApi.mockResolvedValue(sampleContract)
    mockUpdateApi.mockResolvedValue(sampleContract)
    mockDeleteApi.mockResolvedValue({})
  })

  // ── Step 1: List contracts ──
  describe('Step 1: List contracts', () => {
    it('list page renders', () => {
      const wrapper = shallowMount(ListView, {
        global: { plugins: [createPinia()] },
      })
      expect(wrapper.exists()).toBe(true)
    })

    it('getContracts calls searchContractsApi', async () => {
      const wrapper = shallowMount(ListView, {
        global: { plugins: [createPinia()] },
      })
      await wrapper.vm.getContracts(10, 0)
      expect(mockSearchApi).toHaveBeenCalled()
    })
  })

  // ── Step 2: Create contract ──
  describe('Step 2: Create contract', () => {
    it('create view renders', () => {
      const wrapper = shallowMount(CreateView, {
        global: { plugins: [createPinia()] },
      })
      expect(wrapper.exists()).toBe(true)
    })

    it('submitting form calls createApi and navigates to view', async () => {
      const wrapper = shallowMount(CreateView, {
        global: { plugins: [createPinia()] },
      })
      await wrapper.vm.handleFormSubmitted({ displayName: 'New Contract' })
      expect(mockCreateApi).toHaveBeenCalledWith({ displayName: 'New Contract' })
      expect(mockPush).toHaveBeenCalledWith(
        expect.objectContaining({ params: { id: 1 } })
      )
    })
  })

  // ── Step 3: View contract detail ──
  describe('Step 3: View contract detail', () => {
    it('detail component loads contract', async () => {
      const wrapper = shallowMount(DetailComponent, {
        global: { plugins: [createPinia()] },
        props: { moduleName: 'contract', resourceId: 1 },
      })
      await nextTick()
      await nextTick()
      expect(mockGetApi).toHaveBeenCalledWith(1)
      expect(wrapper.vm.contract.id).toBe(1)
    })
  })

  // ── Step 4: Edit contract ──
  describe('Step 4: Edit contract', () => {
    it('update method calls updateApi', async () => {
      const wrapper = shallowMount(DetailComponent, {
        global: { plugins: [createPinia()] },
        props: { moduleName: 'contract', resourceId: 1 },
      })
      await nextTick()
      await nextTick()
      mockUpdateApi.mockResolvedValue({
        ...sampleContract,
        displayName: 'Updated',
      })
      await wrapper.vm.update({ displayName: 'Updated' })
      expect(mockUpdateApi).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, displayName: 'Updated' })
      )
    })
  })

  // ── Step 5: Archive contract ──
  describe('Step 5: Archive contract', () => {
    it('archive calls deleteApi', async () => {
      const wrapper = shallowMount(DetailComponent, {
        global: { plugins: [createPinia()] },
        props: { moduleName: 'contract', resourceId: 1 },
      })
      await nextTick()
      await nextTick()
      await wrapper.vm.handleArchiveContract()
      expect(mockDeleteApi).toHaveBeenCalledWith(1)
    })
  })

  // ── Full journey ──
  describe('End-to-end journey', () => {
    it('list → create → view → update → archive', async () => {
      // 1. List loads
      const list = shallowMount(ListView, {
        global: { plugins: [createPinia()] },
      })
      await list.vm.getContracts(10, 0)
      expect(mockSearchApi).toHaveBeenCalled()

      // 2. Create new contract
      const create = shallowMount(CreateView, {
        global: { plugins: [createPinia()] },
      })
      await create.vm.handleFormSubmitted({ displayName: 'Flow Contract' })
      expect(mockCreateApi).toHaveBeenCalled()
      expect(mockPush).toHaveBeenCalled()

      // 3. View detail
      const detail = shallowMount(DetailComponent, {
        global: { plugins: [createPinia()] },
        props: { moduleName: 'contract', resourceId: 1 },
      })
      await nextTick()
      await nextTick()
      expect(detail.vm.contract.id).toBe(1)

      // 4. Update
      mockUpdateApi.mockResolvedValue({ ...sampleContract, displayName: 'Changed' })
      await detail.vm.update({ displayName: 'Changed' })
      expect(mockUpdateApi).toHaveBeenCalled()

      // 5. Archive
      await detail.vm.handleArchiveContract()
      expect(mockDeleteApi).toHaveBeenCalled()
    })
  })
})
