import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── 1. Mock vue-router ──
const mockPush = vi.fn()
const mockReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({
    params: { id: '5' },
    query: {},
    meta: {},
    name: 'purchase.view',
    fullPath: '/purchase/5',
  }),
  onBeforeRouteLeave: vi.fn(),
}))

// ── 2. Mock composables ──
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({ PURCHASE: 'purchase' }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...(opts || {}) })),
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...(opts || {}) })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))

// ── 3. Mock stores ──
vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({ user: { id: 1, name: 'Admin' } }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    purchaseLoading: false,
    isPortalLogin: { value: false },
    isRtl: false,
    user: { value: { id: 1 } },
  }),
}))
vi.mock('@state/page', () => ({
  usePageStore: () => ({ destroy: vi.fn() }),
  usePageComputed: () => ({}),
}))
vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => ({}),
  usePageMethods: () => ({ fetchPage: vi.fn() }),
}))
vi.mock('@state/form/helpers', () => ({
  useFormComputed: () => ({ purchaseForm: {}, purchaseFields: vi.fn(() => []) }),
  useFormMethods: () => ({ fetchForm: vi.fn() }),
}))
vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    forms: {},
    getFormByModule: vi.fn(() => null),
    getFields: vi.fn(() => []),
  }),
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    preferences: { value: {} },
    defaultListingColumns: { value: vi.fn(() => []) },
    attachmentPassword: { value: '' },
  }),
  usePreferenceMethods: () => ({
    fetchPreferences: vi.fn(),
    initPreference: vi.fn(),
    updateModulePreference: vi.fn().mockResolvedValue({}),
  }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({ getFields: vi.fn(() => []) }),
}))

// ── 4. Mock APIs ──
const mockSearchApi = vi.fn().mockImplementation(() => new Promise(() => {}))
const mockCreateApi = vi.fn().mockImplementation(() => new Promise(() => {}))
const mockUpdateApi = vi.fn().mockImplementation(() => new Promise(() => {}))
const mockGetApi = vi.fn().mockImplementation(() => new Promise(() => {}))
const mockDeleteApi = vi.fn().mockImplementation(() => new Promise(() => {}))

vi.mock('../../purchase-api', () => ({
  searchPurchasesApi: (...args) => mockSearchApi(...args),
  createApi: (...args) => mockCreateApi(...args),
  updateApi: (...args) => mockUpdateApi(...args),
  getApi: (...args) => mockGetApi(...args),
  deleteApi: (...args) => mockDeleteApi(...args),
  createOrderPOApi: vi.fn(),
  bulkUpdateApi: vi.fn(),
  bulkDeleteApi: vi.fn(),
  bulkUnarchiveApi: vi.fn(),
  updateReceivedItemApi: vi.fn(),
}))

// ── 5. Mock external data transforms ──
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => null),
}))
vi.mock('@/data/form', () => ({
  flattenFields: vi.fn(() => []),
}))

// ── 6. Mock local component imports ──
vi.mock('@/components/crud/column-selector.vue', () => ({
  default: { name: 'ColumnSelector', template: '<div />' },
}))
vi.mock('@/components/export/export-drawer.vue', () => ({
  default: { name: 'ExportDrawer', template: '<div />' },
}))
vi.mock('@/components/providers/active-technicians-provider.vue', () => ({
  default: { name: 'ActiveTechniciansProvider', template: '<div><slot /></div>' },
}))
vi.mock('@/components/table/list-table.vue', () => ({
  default: { name: 'ListTable', template: '<div />' },
}))
vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: { name: 'NoteRules', template: '<div />' },
}))
vi.mock('@/components/dialog-rules/dialog-rules.vue', () => ({
  default: { name: 'DialogRulesConfirmModal', template: '<div />' },
}))
vi.mock('@/modules/asset-management/api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: vi.fn().mockImplementation(() => new Promise(() => {})),
}))
vi.mock('@/modules/ticket/ticket-api', () => ({
  exportDataApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('../../../purchase/components/purchase-form.vue', () => ({
  default: { name: 'PurchaseForm', template: '<div />', methods: { submit: vi.fn() } },
}))
vi.mock('../../../purchase/components/list-table-row.vue', () => ({
  default: { name: 'TableRow', template: '<div />' },
}))

// ── 7. Import views AFTER mocks ──
import CreateView from '../../views/create.vue'
import EditView from '../../views/edit.vue'

describe('Integration: Purchase CRUD Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountCreate = (options = {}) =>
    shallowMount(CreateView, {
      ...options,
    })

  const mountEdit = (options = {}) =>
    shallowMount(EditView, {
      ...options,
    })

  describe('Step 1: Create purchase order', () => {
    it('create view renders with default purchase data', () => {
      const wrapper = mountCreate()
      expect(wrapper.exists()).toBe(true)
    })

    it('handleFormSubmitted calls createApi and navigates to view', async () => {
      mockCreateApi.mockResolvedValueOnce({ id: 42 })
      const wrapper = mountCreate()
      await wrapper.vm.handleFormSubmitted({ displayName: 'Test PO', itemList: [] })
      await nextTick()
      expect(mockCreateApi).toHaveBeenCalledWith(
        expect.objectContaining({ displayName: 'Test PO' })
      )
      expect(mockPush).toHaveBeenCalled()
    })

    it('sets processing state during submission', async () => {
      mockCreateApi.mockImplementation(() => new Promise(() => {})) // never resolves
      const wrapper = mountCreate()
      wrapper.vm.handleFormSubmitted({ displayName: 'Test' })
      await nextTick()
      expect(wrapper.vm.processing).toBe(true)
    })
  })

  describe('Step 2: Edit purchase order', () => {
    it('edit view starts loading', () => {
      const wrapper = mountEdit()
      expect(wrapper.vm.loading).toBe(true)
    })

    it('loads purchase data and stops loading', async () => {
      const mockData = {
        id: 5,
        displayName: 'PO-5',
        signingAuthorities: [{ guid: '1', signingPlace: 'HQ', signingAuthority: 'CTO' }],
      }
      mockGetApi.mockResolvedValueOnce(mockData)
      const wrapper = mountEdit()
      await nextTick()
      await nextTick()
      expect(mockGetApi).toHaveBeenCalledWith('purchase', '5')
      expect(wrapper.vm.loading).toBe(false)
      expect(wrapper.vm.defaultPurchase).toBeTruthy()
    })

    it('handles API error by redirecting to 404', async () => {
      mockGetApi.mockImplementation(
        () =>
          new Promise((_, reject) => {
            reject(new Error('Not found'))
          })
      )
      const wrapper = mountEdit()
      await nextTick()
      await nextTick()
      expect(mockReplace).toHaveBeenCalledWith(expect.objectContaining({ name: '404' }))
    })

    it('handleFormSubmitted calls updateApi', async () => {
      mockGetApi.mockResolvedValueOnce({
        id: 5,
        displayName: 'PO-5',
        signingAuthorities: [{ guid: '1' }],
      })
      mockUpdateApi.mockResolvedValueOnce({ id: 5 })
      const wrapper = mountEdit()
      await nextTick()
      await nextTick()
      await wrapper.vm.handleFormSubmitted({ id: 5, displayName: 'Updated PO' })
      await nextTick()
      expect(mockUpdateApi).toHaveBeenCalledWith(
        expect.objectContaining({ id: 5, displayName: 'Updated PO' })
      )
    })
  })

  describe('Full CRUD cycle', () => {
    it('create → navigate → edit → navigate', async () => {
      // Step 1: Create
      mockCreateApi.mockResolvedValueOnce({ id: 42 })
      const createWrapper = mountCreate()
      await createWrapper.vm.handleFormSubmitted({ displayName: 'New PO' })
      await nextTick()
      expect(mockCreateApi).toHaveBeenCalled()
      expect(mockPush).toHaveBeenCalled()

      // Step 2: Edit (simulated — new mount)
      mockGetApi.mockResolvedValueOnce({ id: 42, displayName: 'New PO', signingAuthorities: [] })
      mockUpdateApi.mockResolvedValueOnce({ id: 42 })
      const editWrapper = mountEdit()
      await nextTick()
      await nextTick()
      expect(editWrapper.vm.defaultPurchase).toBeTruthy()

      await editWrapper.vm.handleFormSubmitted({ id: 42, displayName: 'Updated PO' })
      await nextTick()
      expect(mockUpdateApi).toHaveBeenCalled()
      expect(mockPush).toHaveBeenCalledTimes(2) // once for create, once for edit
    })
  })
})
