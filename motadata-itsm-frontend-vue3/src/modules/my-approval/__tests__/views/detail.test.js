import { describe, it, expect, vi, beforeEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { useIsApprovalDetailHost } from '@/composables/useApprovalDetailHost'

// ── hoisted mocks ──
const mockGetApproverApi = vi.fn().mockResolvedValue({
  id: 1,
  status: 'pending',
  parentResource: 'request',
  parentResourceId: 100,
})

const mockGetApprovalSettingApi = vi.fn().mockResolvedValue({})
const mockReplace = vi.fn()
const mockSetPanelName = vi.fn()
// The tab's hover card: decision, record type and who asked for the approval.
const pendingApprovalMeta = {
  entries: [
    { key: 'approval', prefix: 'approval', label: 'pending', color: expect.any(String) },
    { key: 'type', prefix: 'type', label: 'request' },
  ],
}

// When set, replaces the real sidebarAccess so both the defined and undefined paths are reachable.
const sidebarOverride = vi.hoisted(() => ({ active: false, value: undefined }))
const mockInitMyApprovalModule = vi.fn().mockResolvedValue(undefined)
const mockFetchForm = vi.fn().mockResolvedValue({ fields: [] })
const mockIsPortalLogin = { value: false }

// ── vi.mock calls ──
vi.mock('../../composables/useApprovalDetailTabs', async (importOriginal) => {
  const actual = await importOriginal()
  const { computed: vueComputed } = await import('vue')
  return {
    useApprovalDetailTabs: (args) => {
      const result = actual.useApprovalDetailTabs(args)
      return sidebarOverride.active
        ? { ...result, sidebarAccess: vueComputed(() => sidebarOverride.value) }
        : result
    },
  }
})

vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: { id: 1 },
    query: {},
  }),
  useRouter: () => ({
    push: vi.fn(),
    replace: mockReplace,
  }),
}))

vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({ setPanelName: mockSetPanelName }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: mockIsPortalLogin,
    user: { value: { id: 1 } },
  }),
}))

vi.mock('@state/form/helpers', () => ({
  useFormComputed: () => ({
    requestFields: () => [],
  }),
  useFormMethods: () => ({
    fetchForm: (...args) => mockFetchForm(...args),
  }),
}))

vi.mock('@state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({}),
}))

vi.mock('@state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({}),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    getRoute: vi.fn(() => ({ name: 'request-list' })),
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: [] },
  }),
}))

vi.mock('../../composables/useInitMyApprovalModule', () => ({
  useInitMyApprovalModule: () => mockInitMyApprovalModule,
}))

vi.mock('../../my-approval-api', () => ({
  getApproverApi: (...args) => mockGetApproverApi(...args),
}))

vi.mock('@modules/approval/approval-api', () => ({
  getApprovalSettingApi: (...args) => mockGetApprovalSettingApi(...args),
}))

vi.mock('@components/relation/relation-api', () => ({
  getRelationCountApi: vi.fn().mockResolvedValue(0),
}))

vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: {
    name: 'FormRulesProvider',
    template: '<slot />',
  },
}))

vi.mock('@components/approval/approval-container.vue', () => ({
  default: {
    name: 'ApprovalContainer',
    template: '<div class="approval-container" />',
    props: ['moduleName', 'resourceId', 'disabled', 'resource'],
  },
}))

vi.mock('../../components/approval-decision-action.vue', () => ({
  default: {
    name: 'ApprovalDecisionActions',
    template: '<div class="approval-decision-actions" />',
    props: ['status', 'approver', 'approvalSettings', 'size'],
    emits: ['refresh', 'update'],
  },
}))

vi.mock('@modules/ticket/components/detail.vue', () => ({
  default: {
    name: 'TicketDetailView',
    template: '<div class="ticket-detail" />',
  },
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    CHANGE: 'change',
    RELEASE: 'release',
    PROBLEM: 'problem',
    ASSET_MOVEMENT: 'asset_movement',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    ASSET_FIELD_TRANSITION_HISTORY: 'asset_field_transition_history',
    CI_FIELD_TRANSITION_HISTORY: 'ci_field_transition_history',
    CMDB: 'cmdb',
    KNOWLEDGE: 'knowledge',
    PURCHASE: 'purchase',
  },
}))

// ── imports (after all vi.mock) ──
import Detail from '../../views/detail.vue'

const mountDetail = (props = {}, options = {}) =>
  shallowMount(Detail, {
    props: {
      ...props,
    },
    global: {
      // These tests only assert on setupState (script logic), never on
      // rendered children. The global setup enables renderStubDefaultSlot,
      // which would render detailComponent's scoped slot without its `ticket`
      // slot prop and crash on `ticket.serviceCatalogId`. Disable it here.
      renderStubDefaultSlot: false,
      stubs: {
        FormRulesProvider: true,
      },
    },
  })

describe('My Approval Detail View', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sidebarOverride.active = false
    sidebarOverride.value = undefined
    mockIsPortalLogin.value = false
    mockGetApproverApi.mockResolvedValue({
      id: 1,
      status: 'pending',
      parentResource: 'request',
      parentResourceId: 100,
    })
  })

  describe('Approval Container Key Refresh (TFS-42323)', () => {
    it('initializes approvalContainerKey as 0', () => {
      const wrapper = mountDetail()
      expect(wrapper.vm.$.setupState.approvalContainerKey).toBe(0)
    })

    it('increments approvalContainerKey when handleRefresh is called', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      const initialKey = wrapper.vm.$.setupState.approvalContainerKey
      wrapper.vm.$.setupState.handleRefresh()
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.$.setupState.approvalContainerKey).toBe(initialKey + 1)
    })

    it('increments approvalContainerKey multiple times on multiple refreshes', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      const initialKey = wrapper.vm.$.setupState.approvalContainerKey
      wrapper.vm.$.setupState.handleRefresh()
      await wrapper.vm.$nextTick()
      wrapper.vm.$.setupState.handleRefresh()
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.$.setupState.approvalContainerKey).toBe(initialKey + 2)
    })

    it('calls getApproverData when handleRefresh is called', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      mockGetApproverApi.mockClear()
      wrapper.vm.$.setupState.handleRefresh()
      await flushPromises()

      expect(mockGetApproverApi).toHaveBeenCalled()
    })

    it('increments approvalContainerKey and calls getApproverData together', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      const initialKey = wrapper.vm.$.setupState.approvalContainerKey
      mockGetApproverApi.mockClear()

      wrapper.vm.$.setupState.handleRefresh()
      await flushPromises()

      expect(wrapper.vm.$.setupState.approvalContainerKey).toBe(initialKey + 1)
      expect(mockGetApproverApi).toHaveBeenCalled()
    })
  })

  describe('Approver Data Fetching', () => {
    it('fetches approver data on mount', async () => {
      mockGetApproverApi.mockClear()
      mountDetail()
      await flushPromises()

      expect(mockGetApproverApi).toHaveBeenCalled()
    })

    it('updates approver ref after successful fetch', async () => {
      const approverData = {
        id: 42,
        status: 'pending',
        parentResource: 'request',
        parentResourceId: 200,
      }
      mockGetApproverApi.mockResolvedValue(approverData)

      const wrapper = mountDetail()
      await flushPromises()

      expect(wrapper.vm.$.setupState.approver).toEqual(approverData)
    })

    it('handles approver fetch errors gracefully', async () => {
      mockGetApproverApi.mockRejectedValue(new Error('API Error'))

      const wrapper = mountDetail()
      await flushPromises()

      // Component should still be mounted despite the error
      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('Split panel', () => {
    it('fetches the approver from the route on the full page', async () => {
      mountDetail()
      await flushPromises()
      expect(mockGetApproverApi).toHaveBeenCalledWith(1, false, { archived: true })
    })

    it('fetches the approver from resourceId inside the panel', async () => {
      mountDetail({ resourceId: 7, isPage: false })
      await flushPromises()
      expect(mockGetApproverApi).toHaveBeenCalledWith(7, false, { archived: true })
    })

    it('names the panel tab after the approved record', async () => {
      const wrapper = mountDetail({ resourceId: 7, isPage: false })
      await flushPromises()
      wrapper.vm.$.setupState.resource = { id: 100, name: 'REQ-100', subject: 'Laptop' }
      await flushPromises()
      expect(mockSetPanelName).toHaveBeenLastCalledWith(
        7,
        'my-approval',
        'REQ-100',
        'Laptop',
        pendingApprovalMeta
      )
    })

    it('falls back to a generic tab name when the record never arrives', async () => {
      mountDetail({ resourceId: 7, isPage: false })
      await flushPromises()
      expect(mockSetPanelName).toHaveBeenLastCalledWith(
        7,
        'my-approval',
        'approval',
        null,
        pendingApprovalMeta
      )
    })

    it('adds the requester as a person entry when the approval names one', async () => {
      mockGetApproverApi.mockResolvedValueOnce({
        id: 1,
        status: 'pending',
        parentResource: 'request',
        parentResourceId: 100,
        approvalRequesterName: 'Kavit Gohel',
      })
      mountDetail({ resourceId: 7, isPage: false })
      await flushPromises()
      const meta = mockSetPanelName.mock.calls.at(-1)[4]
      expect(meta.entries.map((e) => e.key)).toEqual(['approval', 'type', 'requested_by'])
      expect(meta.entries[2]).toEqual({ key: 'requested_by', label: 'Kavit Gohel', user: true })
      expect(meta.note).toBeUndefined()
    })

    it('does not name a panel on the full page', async () => {
      const wrapper = mountDetail()
      await flushPromises()
      wrapper.vm.$.setupState.resource = { id: 100, name: 'REQ-100' }
      await flushPromises()
      expect(mockSetPanelName).not.toHaveBeenCalled()
    })

    it('stays on the list instead of routing to 404 when the panel fails to load', async () => {
      mockGetApproverApi.mockRejectedValue(new Error('API Error'))
      const wrapper = mountDetail({ resourceId: 7, isPage: false })
      await flushPromises()
      expect(mockReplace).not.toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })

    it('routes to 404 when the full page fails to load', async () => {
      mockGetApproverApi.mockRejectedValue(new Error('API Error'))
      mountDetail()
      await flushPromises()
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })
  })

  // Renders the detail component and its #actions slot, which mountDetail leaves unrendered.
  describe('Rendered record detail', () => {
    let hostSeenByRecord
    const RecordDetailStub = defineComponent({
      name: 'TicketDetailView',
      props: ['sidebarAccess', 'moduleName', 'resourceId'],
      setup(_, { slots }) {
        hostSeenByRecord = useIsApprovalDetailHost()
        return () => h('div', { class: 'ticket-detail' }, slots.actions?.())
      },
    })
    const passthrough = (name) => ({ name, template: '<div><slot /></div>' })

    const mountRendered = async () => {
      hostSeenByRecord = undefined
      const wrapper = shallowMount(Detail, {
        global: {
          renderStubDefaultSlot: false,
          stubs: {
            FlotoContentLoader: passthrough('FlotoContentLoader'),
            FlotoFixedView: passthrough('FlotoFixedView'),
            FormRulesProvider: passthrough('FormRulesProvider'),
            MRow: passthrough('MRow'),
            MCol: passthrough('MCol'),
            TicketDetailView: RecordDetailStub,
          },
        },
      })
      await flushPromises()
      return wrapper
    }

    it('renders the header decision actions at size md', async () => {
      const wrapper = await mountRendered()
      const actions = wrapper.findComponent({ name: 'ApprovalDecisionActions' })
      expect(actions.exists()).toBe(true)
      expect(actions.props('size')).toBe('md')
    })

    it('forwards sidebarAccess to the record detail when defined', async () => {
      const access = { panels: ['properties', 'activity'], slaHistory: true }
      sidebarOverride.active = true
      sidebarOverride.value = access
      const wrapper = await mountRendered()
      expect(wrapper.findComponent(RecordDetailStub).props('sidebarAccess')).toEqual(access)
    })

    it('does not pass sidebarAccess when it is undefined', async () => {
      sidebarOverride.active = true
      const wrapper = await mountRendered()
      const record = wrapper.findComponent(RecordDetailStub)
      expect(record.props('sidebarAccess')).toBeUndefined()
      expect(record.attributes('sidebaraccess')).toBeUndefined()
    })

    it('marks the embedded record detail as hosted by the approval screen', async () => {
      await mountRendered()
      expect(hostSeenByRecord).toBe(true)
    })
  })

  describe('Portal approver form prefetch (Task 49278)', () => {
    const approval = (parentResource, parentResourceId = 3) => ({
      id: 7,
      status: 'pending',
      parentResource,
      parentResourceId,
    })

    it('loads the change approval form as approver before the module init', async () => {
      mockIsPortalLogin.value = true
      mockGetApproverApi.mockResolvedValue(approval('change'))

      mountDetail()
      await flushPromises()

      expect(mockFetchForm).toHaveBeenCalledWith('change', {
        approvalRef: { model: 'change', id: 3 },
      })
      expect(mockFetchForm.mock.invocationCallOrder[0]).toBeLessThan(
        mockInitMyApprovalModule.mock.invocationCallOrder[0]
      )
    })

    // Asset/CI approvals need no form in the portal; the module init skips it.
    it.each(['request', 'asset_hardware', 'asset_non_it', 'cmdb', 'ci_field_transition_history'])(
      'does not prefetch a form for %s approvals',
      async (parentResource) => {
        mockIsPortalLogin.value = true
        mockGetApproverApi.mockResolvedValue(approval(parentResource))

        mountDetail()
        await flushPromises()

        expect(mockFetchForm).not.toHaveBeenCalled()
        expect(mockInitMyApprovalModule).toHaveBeenCalledWith(parentResource)
      }
    )

    it('does not prefetch for technician logins', async () => {
      mockGetApproverApi.mockResolvedValue(approval('asset_hardware'))

      mountDetail()
      await flushPromises()

      expect(mockFetchForm).not.toHaveBeenCalled()
      expect(mockInitMyApprovalModule).toHaveBeenCalledWith('asset_hardware')
    })

    it('still renders the approval when the form prefetch returns nothing', async () => {
      mockIsPortalLogin.value = true
      mockFetchForm.mockResolvedValueOnce(null)
      mockGetApproverApi.mockResolvedValue(approval('change'))

      const wrapper = mountDetail()
      await flushPromises()

      expect(wrapper.vm.$.setupState.loading).toBe(false)
      expect(wrapper.vm.$.setupState.approver.parentResource).toBe('change')
    })
  })
})
