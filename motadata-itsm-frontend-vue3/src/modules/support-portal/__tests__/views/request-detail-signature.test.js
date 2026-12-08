import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// ─── Router ────────────────────────────────────────────────────────────────────
const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
    resolve: vi.fn(() => ({ href: '/test' })),
  }),
  useRoute: () => ({ params: { id: 1 }, query: {}, meta: {}, name: 'request-detail' }),
}))

// ─── Ticket API (getApi / getMergedRequestApi / updateApi) ──────────────────────
const mockGetApi = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ id: 1, statusId: 1, subject: 'Test' })
)
const mockUpdateApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockGetMergedRequestApi = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 1, statusId: 1 }))

vi.mock('@/modules/ticket/ticket-api', () => ({
  getApi: (...args) => mockGetApi(...args),
  updateApi: (...args) => mockUpdateApi(...args),
  getMergedRequestApi: (...args) => mockGetMergedRequestApi(...args),
}))

// ─── Digital Signature API (the new feature under test) ───────────────────────
const mockSearchResourceDigitalSignaturesApi = vi.hoisted(() => vi.fn())

vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: (...args) => mockSearchResourceDigitalSignaturesApi(...args),
}))

// ─── Support-portal config – controllable per test via sigTabAllowed ref ───────
// We expose the ref so individual tests can flip it without re-mocking.
const sigTabAllowed = vi.hoisted(() => ({ value: false }))
const approvalTabAllowed = vi.hoisted(() => ({ value: false }))
const auditTrailAllowed = vi.hoisted(() => ({ value: false }))

vi.mock('@/state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () =>
    new Proxy(
      {
        allowRequesterToAccestTicketSignatureTab: sigTabAllowed,
        allowRequesterToAccestTicketApprovalTab: approvalTabAllowed,
        allowRequesterToViewAuditTrail: auditTrailAllowed,
      },
      {
        get(target, prop) {
          if (typeof prop === 'symbol') return undefined
          if (prop in target) return target[prop]
          // Default all other boolean flags to false ref
          return { value: false }
        },
      }
    ),
  useSupportPortalConfigMethods: () => ({
    fetchConfigs: vi.fn(),
    initSupportPortalConfig: vi.fn(),
    destroySupportPortalConfig: vi.fn(),
  }),
}))

// ─── Auth ────────────────────────────────────────────────────────────────────
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1 } },
    isPortalLogin: { value: true },
  }),
}))

// ─── Form ────────────────────────────────────────────────────────────────────
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    forms: { value: { request: { form: { fields: [] } } } },
    getPortalFields: vi.fn(() => []),
    requestFields: vi.fn(() => []),
  }),
  useFormMethods: () => ({
    fetchForm: vi.fn(),
  }),
}))

// ─── Status ───────────────────────────────────────────────────────────────────
vi.mock('@/state/status', () => ({
  useStatusComputed: () => ({}),
  useStatusMethods: () => ({
    findStatus: vi.fn(() => ({ id: 99 })),
  }),
}))

// ─── License ──────────────────────────────────────────────────────────────────
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'asset', 'cmdb', 'service_catalog'] },
  }),
}))

// ─── Preference ───────────────────────────────────────────────────────────────
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    userPreferences: { value: {} },
  }),
}))

// ─── Modules store ────────────────────────────────────────────────────────────
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: `${m}.${n}` })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))

// ─── Support portal API ───────────────────────────────────────────────────────
vi.mock('../../support-portal-api', () => ({
  getFeedbackSettings: vi.fn().mockResolvedValue({}),
  getLatestFeedback: vi.fn().mockResolvedValue({ items: [] }),
}))

// ─── Field access helper ──────────────────────────────────────────────────────
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn(() => []),
}))

// ─── Form rules data ──────────────────────────────────────────────────────────
vi.mock('@/data/form-rules', () => ({
  executionTypeMap: { create: 'create', edit: 'edit', create_and_edit: 'create_and_edit' },
  userTypeMap: { all: 'all', requester: 'requester', logged_in_user: 'logged_in_user' },
  eventTypeMap: { load: 'load', change: 'change', submit: 'submit' },
}))

// ─── Service-catalog API ──────────────────────────────────────────────────────
vi.mock('@/modules/service-catalog/service-catalog-api', () => ({
  getServiceCatalogApi: vi.fn().mockResolvedValue({}),
}))

// ─── Users API ────────────────────────────────────────────────────────────────
vi.mock('@/modules/users/users-api', () => ({
  getGlobalUserApi: vi.fn().mockResolvedValue({}),
}))

// ─── Utility mocks ────────────────────────────────────────────────────────────
vi.mock('@/utils/get-icon', () => ({ getIcon: vi.fn(() => 'icon') }))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/filters/timeago', () => ({ default: vi.fn((v) => v) }))

// ─── i18n ────────────────────────────────────────────────────────────────────
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k, _n) => k }),
}))

// ─── Constants ────────────────────────────────────────────────────────────────
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
    CMDB: 'cmdb',
    CHANGE: 'change',
    TASK: 'task',
    APPROVAL: 'approval',
  },
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
    CMDB: 'cmdb',
    CHANGE: 'change',
    TASK: 'task',
    APPROVAL: 'approval',
  },
}))

// ─── AI Chatbot page context ──────────────────────────────────────────────────
vi.mock('@/components/ai-chatbot', () => ({
  usePageContext: () => ({
    setPageContext: vi.fn(),
    clearPageContext: vi.fn(),
    setRouteContext: vi.fn(),
  }),
}))

// ─── Heavy component stubs (vue files) ────────────────────────────────────────
vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/modules/ticket/components/confirm-close-modal.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/modules/ticket/components/request-rating-view.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/modules/ticket/components/request-information-tab.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/components/audit/audit-container.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/modules/ticket/components/ticket-form-edit-modal.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/components/approval/approval-container.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/components/signature/signature-container.vue', () => ({
  default: { template: '<div />', props: ['resourceId', 'resource', 'disabled', 'moduleName'] },
}))
vi.mock('@/components/providers/suggested-field-value-provider.vue', () => ({
  default: { template: '<div><slot /></div>' },
}))
vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: { template: '<div />', methods: { openForm: vi.fn(), closeForm: vi.fn() } },
}))
vi.mock('@/components/conversation/insert-knowledge.vue', () => ({
  default: { template: '<div><slot name="trigger" :open="() => {}" /></div>' },
}))
vi.mock('@/modules/support-portal/components/linked-asset-tab/relation-container.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/modules/support-portal/components/feedback-form-drawer.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/modules/support-portal/components/action-menu.vue', () => ({
  default: { template: '<div />' },
}))

// ─── Import the SUT (after all vi.mock calls) ─────────────────────────────────
import RequestDetail from '../../views/request-detail.vue'

// ─── Shared formRulesContext stub ─────────────────────────────────────────────
const makeFormRulesContext = (overrides = {}) => ({
  fieldRulesState: {},
  updatedResource: {},
  unTouchedResource: {},
  showEditFormModal: false,
  hasTicketFormRules: false,
  hasServiceCatalogFormRules: false,
  customScripts: {},
  formRules: {},
  allAvailableFormRules: [],
  applyFormRules: vi.fn(),
  executeFormRules: vi.fn().mockResolvedValue(undefined),
  isFormRuleQualified: vi.fn(() => false),
  handleShowEditFormModal: vi.fn(),
  handleHideEditFormModal: vi.fn(),
  setInitState: vi.fn(),
  fetchServiceCatalogFormRules: vi.fn(),
  ...overrides,
})

describe('RequestDetail — digital signature tab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Reset controllable config flags to defaults (OFF)
    sigTabAllowed.value = false
    approvalTabAllowed.value = false
    auditTrailAllowed.value = false

    // Default: getApi resolves with a basic resource (no serviceCatalogId)
    mockGetApi.mockResolvedValue({ id: 1, statusId: 1, subject: 'Test' })
    // Default: signature API resolves with no items
    mockSearchResourceDigitalSignaturesApi.mockResolvedValue({ items: [] })

    const pinia = createPinia()
    setActivePinia(pinia)
  })

  // ─── Shared mount helper ──────────────────────────────────────────────────
  const mountComponent = (options = {}) => {
    return shallowMount(RequestDetail, {
      global: {
        plugins: [createPinia()],
        provide: {
          formRulesContext: makeFormRulesContext(),
        },
        stubs: {
          FlotoFixedView: { template: '<div><slot /></div>' },
          FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
          FlotoBackButton: { template: '<div />', props: ['to'] },
          SuggestedFieldValuesProvider: { template: '<div><slot /></div>' },
          DetailView: {
            template:
              '<div><slot /><slot name="before-title" /><slot name="title-append" /><slot name="actions" /><slot name="additional-fields" /><slot name="primary-row" /><slot name="secondary-row" /><slot name="tags-row" /><slot name="sidebar" /><slot name="default" /></div>',
          },
          Sidebar: { template: '<div><slot name="before" /></div>' },
          NoteRules: { template: '<div />', methods: { openForm: vi.fn(), closeForm: vi.fn() } },
          FeedbackFormDrawer: { template: '<div />' },
          ConfirmCloseModal: { template: '<div />' },
          MAffix: { template: '<div><slot /></div>' },
          MTab: { template: '<div><slot /></div>', props: ['activeKey'] },
          MTabPane: { template: '<div><slot /><slot name="tab" /></div>' },
          MButton: { template: '<button><slot /></button>' },
          MIcon: { template: '<i />' },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MTag: { template: '<div><slot /></div>' },
        },
      },
      ...options,
    })
  }

  // ─── Basic rendering ──────────────────────────────────────────────────────
  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(RequestDetail.name || RequestDetail.__name).toBe('RequestDetail')
  })

  // ─────────────────────────────────────────────────────────────────────────
  // fetchSignatureData tests
  // ─────────────────────────────────────────────────────────────────────────

  describe('fetchSignatureData: signature feature flag OFF', () => {
    it('does NOT call searchResourceDigitalSignaturesApi when flag is disabled', async () => {
      sigTabAllowed.value = false
      const wrapper = mountComponent()
      await flushPromises()

      // Directly invoke fetchSignatureData with a loaded resource
      wrapper.vm.resource = { id: 42, statusId: 1 }
      await wrapper.vm.fetchSignatureData()
      await flushPromises()

      expect(mockSearchResourceDigitalSignaturesApi).not.toHaveBeenCalled()
    })

    it('does NOT add the signature tab when flag is disabled (even if API would return data)', async () => {
      sigTabAllowed.value = false
      mockSearchResourceDigitalSignaturesApi.mockResolvedValue({ items: [{ id: 1 }] })

      const wrapper = mountComponent()
      await flushPromises()

      wrapper.vm.resource = { id: 42, statusId: 1 }
      await wrapper.vm.fetchSignatureData()
      // setTabs() uses setTimeout(fn, 500) — advance fake time
      vi.useFakeTimers()
      vi.advanceTimersByTime(600)
      vi.useRealTimers()
      await flushPromises()

      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).not.toContain('signature')
    })
  })

  describe('fetchSignatureData: no resource id', () => {
    it('does NOT call the API when resource has no id', async () => {
      sigTabAllowed.value = true
      const wrapper = mountComponent()
      // Let onMounted settle (it calls getRequestDetail which calls fetchSignatureData with id=1)
      await flushPromises()

      // Clear any calls from onMounted, then test the empty-resource path
      mockSearchResourceDigitalSignaturesApi.mockClear()
      wrapper.vm.resource = {}
      await wrapper.vm.fetchSignatureData()
      await flushPromises()

      expect(mockSearchResourceDigitalSignaturesApi).not.toHaveBeenCalled()
    })
  })

  describe('fetchSignatureData: flag ON + API returns items', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('adds the signature tab when flag is ON and API returns non-empty items', async () => {
      sigTabAllowed.value = true
      mockSearchResourceDigitalSignaturesApi.mockResolvedValue({ items: [{ id: 1 }] })

      const wrapper = mountComponent()
      // Let onMounted promises settle (getRequestDetail etc.)
      await flushPromises()
      vi.advanceTimersByTime(600)
      await flushPromises()

      // Now directly invoke fetchSignatureData with a resource that has an id
      wrapper.vm.resource = { id: 42, statusId: 1 }
      await wrapper.vm.fetchSignatureData()
      await flushPromises()
      vi.advanceTimersByTime(600)
      await flushPromises()

      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).toContain('signature')
    })

    it('sets hasSignatureData to true when API returns items', async () => {
      sigTabAllowed.value = true
      mockSearchResourceDigitalSignaturesApi.mockResolvedValue({ items: [{ id: 1 }, { id: 2 }] })

      const wrapper = mountComponent()
      await flushPromises()
      vi.advanceTimersByTime(600)
      await flushPromises()

      wrapper.vm.resource = { id: 42, statusId: 1 }
      await wrapper.vm.fetchSignatureData()
      await flushPromises()

      expect(wrapper.vm.hasSignatureData).toBe(true)
    })
  })

  describe('fetchSignatureData: flag ON + API returns empty items', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('does NOT add the signature tab when API returns empty items', async () => {
      sigTabAllowed.value = true
      mockSearchResourceDigitalSignaturesApi.mockResolvedValue({ items: [] })

      const wrapper = mountComponent()
      await flushPromises()
      vi.advanceTimersByTime(600)
      await flushPromises()

      wrapper.vm.resource = { id: 42, statusId: 1 }
      await wrapper.vm.fetchSignatureData()
      await flushPromises()
      vi.advanceTimersByTime(600)
      await flushPromises()

      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).not.toContain('signature')
    })

    it('sets hasSignatureData to false when API returns empty array', async () => {
      sigTabAllowed.value = true
      mockSearchResourceDigitalSignaturesApi.mockResolvedValue({ items: [] })

      const wrapper = mountComponent()
      await flushPromises()
      vi.advanceTimersByTime(600)
      await flushPromises()

      wrapper.vm.resource = { id: 42, statusId: 1 }
      await wrapper.vm.fetchSignatureData()
      await flushPromises()

      expect(wrapper.vm.hasSignatureData).toBe(false)
    })
  })

  describe('fetchSignatureData: module selection based on serviceCatalogId', () => {
    it('calls the API with SERVICE_CATALOG module when resource has serviceCatalogId', async () => {
      sigTabAllowed.value = true
      mockSearchResourceDigitalSignaturesApi.mockResolvedValue({ items: [] })

      const wrapper = mountComponent()
      await flushPromises()

      wrapper.vm.resource = { id: 42, statusId: 1, serviceCatalogId: 7 }
      await wrapper.vm.fetchSignatureData()
      await flushPromises()

      expect(mockSearchResourceDigitalSignaturesApi).toHaveBeenCalledWith(
        'service_catalog',
        42,
        undefined,
        1,
        0
      )
    })

    it('calls the API with REQUEST module when resource has no serviceCatalogId', async () => {
      sigTabAllowed.value = true
      mockSearchResourceDigitalSignaturesApi.mockResolvedValue({ items: [] })

      const wrapper = mountComponent()
      await flushPromises()

      wrapper.vm.resource = { id: 42, statusId: 1 }
      await wrapper.vm.fetchSignatureData()
      await flushPromises()

      expect(mockSearchResourceDigitalSignaturesApi).toHaveBeenCalledWith(
        'request',
        42,
        undefined,
        1,
        0
      )
    })
  })

  describe('fetchSignatureData: API rejects', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('does NOT throw and does NOT add signature tab when API rejects', async () => {
      sigTabAllowed.value = true
      mockSearchResourceDigitalSignaturesApi.mockRejectedValue(new Error('Network error'))

      const wrapper = mountComponent()
      await flushPromises()
      vi.advanceTimersByTime(600)
      await flushPromises()

      wrapper.vm.resource = { id: 42, statusId: 1 }

      // fetchSignatureData returns undefined (fire-and-forget style with .then/.catch)
      // just verify it does not propagate an unhandled rejection
      let threw = false
      try {
        wrapper.vm.fetchSignatureData()
        await flushPromises()
      } catch {
        threw = true
      }
      expect(threw).toBe(false)

      vi.advanceTimersByTime(600)
      await flushPromises()

      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).not.toContain('signature')
    })

    it('sets hasSignatureData to false when API rejects', async () => {
      sigTabAllowed.value = true
      mockSearchResourceDigitalSignaturesApi.mockRejectedValue(new Error('Timeout'))

      const wrapper = mountComponent()
      await flushPromises()
      vi.advanceTimersByTime(600)
      await flushPromises()

      wrapper.vm.resource = { id: 42, statusId: 1 }
      await wrapper.vm.fetchSignatureData()
      await flushPromises()

      expect(wrapper.vm.hasSignatureData).toBe(false)
    })
  })

  // ─────────────────────────────────────────────────────────────────────────
  // setTabs() integration: signature tab conditional logic
  // ─────────────────────────────────────────────────────────────────────────

  describe('setTabs: signature tab gating', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('includes signature tab only when both flag AND hasSignatureData are true', async () => {
      sigTabAllowed.value = true

      const wrapper = mountComponent()
      await flushPromises()

      // Set the internal state directly
      wrapper.vm.resource = { id: 1, statusId: 1 }
      wrapper.vm.hasSignatureData = true

      wrapper.vm.setTabs()
      vi.advanceTimersByTime(600)
      await flushPromises()

      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).toContain('signature')
    })

    it('excludes signature tab when flag is true but hasSignatureData is false', async () => {
      sigTabAllowed.value = true

      const wrapper = mountComponent()
      await flushPromises()

      wrapper.vm.resource = { id: 1, statusId: 1 }
      wrapper.vm.hasSignatureData = false

      wrapper.vm.setTabs()
      vi.advanceTimersByTime(600)
      await flushPromises()

      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).not.toContain('signature')
    })

    it('excludes signature tab when flag is false but hasSignatureData is true', async () => {
      sigTabAllowed.value = false

      const wrapper = mountComponent()
      await flushPromises()

      wrapper.vm.resource = { id: 1, statusId: 1 }
      wrapper.vm.hasSignatureData = true

      wrapper.vm.setTabs()
      vi.advanceTimersByTime(600)
      await flushPromises()

      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).not.toContain('signature')
    })

    it('always includes the work tab regardless of signature settings', async () => {
      sigTabAllowed.value = false

      const wrapper = mountComponent()
      await flushPromises()

      wrapper.vm.resource = { id: 1, statusId: 1 }
      wrapper.vm.setTabs()
      vi.advanceTimersByTime(600)
      await flushPromises()

      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).toContain('work')
    })
  })

  // ─────────────────────────────────────────────────────────────────────────
  // getRequestDetail: fetchSignatureData is called after loading resource
  // ─────────────────────────────────────────────────────────────────────────

  describe('getRequestDetail calls fetchSignatureData', () => {
    it('calls searchResourceDigitalSignaturesApi after getRequestDetail when flag is ON', async () => {
      sigTabAllowed.value = true
      mockGetApi.mockResolvedValue({ id: 5, statusId: 1 })
      mockSearchResourceDigitalSignaturesApi.mockResolvedValue({ items: [] })

      const wrapper = mountComponent()
      await flushPromises()

      expect(mockSearchResourceDigitalSignaturesApi).toHaveBeenCalled()
    })

    it('does NOT call searchResourceDigitalSignaturesApi after getRequestDetail when flag is OFF', async () => {
      sigTabAllowed.value = false
      mockGetApi.mockResolvedValue({ id: 5, statusId: 1 })

      const wrapper = mountComponent()
      await flushPromises()

      expect(mockSearchResourceDigitalSignaturesApi).not.toHaveBeenCalled()
    })
  })

  // ─────────────────────────────────────────────────────────────────────────
  // refreshTicket: fetchSignatureData is also called
  // ─────────────────────────────────────────────────────────────────────────

  describe('refreshTicket calls fetchSignatureData', () => {
    it('calls searchResourceDigitalSignaturesApi after refreshTicket when flag is ON', async () => {
      sigTabAllowed.value = true
      mockGetApi.mockResolvedValue({ id: 5, statusId: 1 })
      mockSearchResourceDigitalSignaturesApi.mockResolvedValue({ items: [] })

      const wrapper = mountComponent()
      await flushPromises()

      // Clear the call from onMounted
      mockSearchResourceDigitalSignaturesApi.mockClear()

      wrapper.vm.resource = { id: 5, statusId: 1 }
      await wrapper.vm.refreshTicket()
      await flushPromises()

      expect(mockSearchResourceDigitalSignaturesApi).toHaveBeenCalled()
    })
  })
})
