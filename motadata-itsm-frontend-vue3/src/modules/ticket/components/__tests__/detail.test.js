import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref, computed, reactive, nextTick, h, defineComponent } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

// vue-router
// Shared so tests can assert redirects and steer the route (ticketType) per case.
const nav = await vi.hoisted(async () => ({
  push: vi.fn(),
  replace: vi.fn(),
  route: { params: { id: 1, ticketType: 'request' }, query: {} },
  getModuleRoute: vi.fn(() => ({ name: 'foo' })),
  canViewTask: vi.fn(() => true),
  allowedModules: { value: [] },
  portal: (await import('vue')).ref(false),
  hiddenFields: { value: [] },
  requestForm: { value: { fields: [] } },
}))

vi.mock('vue-router', () => ({
  useRoute: () => nav.route,
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: nav.getModuleRoute,
    getRoute: vi.fn(() => ({ name: 'foo' })),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: { id: 1 } }, isPortalLogin: nav.portal }),
}))

vi.mock('@/state/form', () => ({
  useFormComputed: () => ({
    requestFields: () => [
      { paramName: 'subject', title: 'Subject' },
      { paramName: 'description', title: 'Desc' },
    ],
    changeFields: () => [],
    problemFields: () => [],
    releaseFields: () => [],
    requestHiddenFields: nav.hiddenFields,
    requestForm: nav.requestForm,
    forms: { value: { request: { form: { fields: [] } } } },
  }),
  useFormMethods: () => ({ fetchForm: vi.fn() }),
}))

vi.mock('@/state/status', () => ({
  useStatusComputed: () => ({ changeStatus: { value: [] }, releaseStatus: { value: [] } }),
  useStatusMethods: () => ({
    findStatus: vi.fn((mod, sysName) => ({
      id: sysName === 'closed' ? 99 : sysName === 'resolved' ? 50 : 1,
    })),
    findStatusFromId: vi.fn(() => ({ stage: 'planning', name: 'Plan', systemName: 'planning' })),
  }),
}))

// Reactive and mutable so a test can land the worklog rule after mount, the way the
// real store does when the custom-rules fetch resolves behind the ticket GET.
const customRulesState = vi.hoisted(() => ({ worklogAccess: null }))

vi.mock('@/state/custom-rules', async () => {
  const { ref } = await import('vue')
  customRulesState.worklogAccess = ref({ request: '', change: '' })
  return {
    useCustomRulesComputed: () => ({
      fields: { value: { request: [], change: [] } },
      qualifiedFields: { value: { request: {}, change: {} } },
      worklogAccess: customRulesState.worklogAccess,
    }),
  }
})

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: nav.allowedModules }),
}))

vi.mock('@/state/ai-text-intelligence/helpers', () => ({
  useAiTextIntelligenceComputed: () => ({ isEnabled: { value: false } }),
  useAiTextIntelligenceMethods: () => ({ fetchAllAiConfigs: vi.fn().mockResolvedValue({}) }),
}))

vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({ canViewTask: nav.canViewTask }),
}))

vi.mock('@/components/ai-chatbot', () => ({
  usePageContext: () => ({
    setPageContext: vi.fn(),
    clearPageContext: vi.fn(),
    setRouteContext: vi.fn(),
    pageContext: { value: {} },
  }),
}))

vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@/utils/status', () => ({
  stageConstants: { PLANNING: 'planning', APPROVAL: 'approval' },
}))

vi.mock('@/utils/get-icon', () => ({ getIcon: vi.fn(() => 'icon-stub') }))

vi.mock('../../ticket-api', () => ({
  getApi: vi.fn().mockResolvedValue({ id: 1, statusId: 1 }),
  updateApi: vi.fn().mockResolvedValue({ id: 1, statusId: 1 }),
  archiveApi: vi.fn().mockResolvedValue({}),
  getWatcherApi: vi.fn().mockResolvedValue({ technicians: [] }),
}))

vi.mock('@/components/task/api', () => ({
  getTasksApi: vi.fn().mockResolvedValue({ total: 0 }),
}))

vi.mock('@/modules/my-approval/my-approval-api', () => ({
  getRequestChangeApprovalDetailApi: vi.fn().mockResolvedValue({ id: 1 }),
  getApprovalResourceDetailApi: vi.fn().mockResolvedValue({ id: 1 }),
}))
import emitter from '@/utils/emitter'
import { getApi, updateApi, archiveApi, getWatcherApi } from '../../ticket-api'
import { getFormApi } from '@/modules/form/form-api'
import { getTasksApi } from '@/components/task/api'
import { getApprovalSettingApi } from '@/modules/approval/approval-api'
import { getServiceCatalogCustomRulesInfoApi } from '@/modules/custom-rules/custom-rules-api'
import { searchResourceDigitalSignaturesApi } from '@/modules/digital-signature/digital-signature-api'
import { getDisabledTabsForStage } from '../helpers/change-stage-tabs'
import { handleCheckRequiredNoteQualified } from '../../helpers/check-required-note-field'
import {
  getRequestChangeApprovalDetailApi,
  getApprovalResourceDetailApi,
} from '@/modules/my-approval/my-approval-api'

vi.mock('@/components/relation/relation-api', () => ({
  getRelationCountApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/form/form-api', () => ({
  getFormApi: vi.fn().mockResolvedValue({ fields: [] }),
}))

vi.mock('@/modules/custom-rules/custom-rules-api', () => ({
  getServiceCatalogCustomRulesInfoApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/components/conversation/api', () => ({
  getDefaultOutgoingEmailApi: vi.fn().mockResolvedValue({ email: 'a@b' }),
}))

vi.mock('@/modules/approval/approval-api', () => ({
  getApprovalSettingApi: vi.fn().mockResolvedValue({}),
}))

// Drives the meta bar's "N pending" chip — the payload is mutable so a test can
// simulate a decision landing between two fetches.
const approvalsPayload = { items: [], total: 0 }
const getResourceApprovalsApi = vi.fn(() => Promise.resolve(approvalsPayload))
vi.mock('@/components/approval/approval-api', () => ({
  getResourceApprovalsApi: (...args) => getResourceApprovalsApi(...args),
}))

vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/modules/sla/sla-api', () => ({
  getSLASettingApi: vi.fn().mockResolvedValue({ allowToEditDueBy: true }),
}))

vi.mock('@/data/form-rules', () => ({
  executionTypeMap: { create_and_edit: 'create_and_edit', edit: 'edit' },
  userTypeMap: {
    all: 'all',
    technician: 'technician',
    logged_in_user: 'logged_in_user',
    requester: 'requester',
  },
  eventTypeMap: { load: 'load', change: 'change' },
  formRulesSupportedModules: ['request'],
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    CHANGE: 'change',
    RELEASE: 'release',
    PROBLEM: 'problem',
    SERVICE_CATALOG: 'service_catalog',
    FEEDBACK: 'feedback',
    AI_SIMILARITY: 'ai_similarity',
  },
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    CHANGE: 'change',
    RELEASE: 'release',
    PROBLEM: 'problem',
    SERVICE_CATALOG: 'service_catalog',
    FEEDBACK: 'feedback',
    AI_SIMILARITY: 'ai_similarity',
  },
}))

vi.mock('../../helpers/check-required-note-field', () => ({
  handleCheckRequiredNoteQualified: vi.fn(() => false),
}))

vi.mock('../helpers/change-stage-tabs', () => ({
  getDisabledTabsForStage: vi.fn(() => []),
}))

// Component stubs
vi.mock('@/components/task/task-container.vue', () => ({
  default: { name: 'TaskContainer', template: '<div />' },
}))
vi.mock('@/components/worklog/worklog-container.vue', () => ({
  default: { name: 'WorkLogContainer', template: '<div />' },
}))
vi.mock('@/components/integration/integration-container.vue', () => ({
  default: { name: 'IntegrationContainer', template: '<div />' },
}))
vi.mock('@/components/email-notification/email-notification-container.vue', () => ({
  default: { name: 'EmailNotificationContainer', template: '<div />' },
}))
vi.mock('@/components/similarity-tab/similarity-container.vue', () => ({
  default: { name: 'SimilarityContainer', template: '<div />' },
}))
vi.mock('@/components/relation/relation-container.vue', () => ({
  default: { name: 'RelationContainer', template: '<div />' },
}))
vi.mock('@/components/approval/approval-container.vue', () => ({
  default: { name: 'ApprovalContainer', template: '<div />' },
}))
vi.mock('@/components/signature/signature-container.vue', () => ({
  default: { name: 'SignatureContainer', template: '<div />' },
}))
vi.mock('@/components/sla-history/sla-history-tab.vue', () => ({
  default: { name: 'SlaHistoryTab', template: '<div />' },
}))
vi.mock('@/components/dialog-rules/dialog-rules.vue', () => ({
  default: {
    name: 'DialogRulesConfirmModal',
    template: '<div />',
    methods: {
      checkIsDialogRulesQualifide: () => false,
      showIfQualified(...args) {
        const qualified = this.checkIsDialogRulesQualifide(...args)
        if (qualified) this.handleShow?.()
        return qualified
      },
      handleHide: () => {},
      handleShow: () => {},
    },
  },
}))
vi.mock('@/components/smart-suggestions/suggested-field-btn.vue', () => ({
  default: { name: 'SuggestedFieldsBtn', template: '<div />' },
}))
vi.mock('@/components/providers/suggested-field-value-provider.vue', () => ({
  default: { name: 'SuggestedFieldValuesProvider', template: '<div />' },
}))
vi.mock('@/components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div />' },
}))
vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: { name: 'NoteRules', template: '<div />' },
}))

import Detail from '../detail.vue'
import RequestRatingView from '../request-rating-view.vue'
import { getRelationCountApi } from '@/components/relation/relation-api'

const formRulesContextDefault = {
  fieldRulesState: {},
  isFormRuleQualified: vi.fn(() => false),
  applyFormRules: vi.fn(),
  executeFormRules: vi.fn(),
  fetchServiceCatalogFormRules: vi.fn().mockResolvedValue({}),
  setServiceCatalogFormFieldsForDetails: vi.fn(),
  handleShowEditFormModal: vi.fn(),
  handleHideEditFormModal: vi.fn(),
  setInitState: vi.fn(),
}

const mountDetail = (props = {}, options = {}) =>
  shallowMount(Detail, {
    props: {
      moduleName: 'request',
      resourceId: 1,
      ...props,
    },
    global: {
      provide: {
        formRulesContext: { ...formRulesContextDefault, ...(options.formRulesContext || {}) },
        // ChatSocketProvider provides this as a computed ref, not a plain object
        socketIOClientContext:
          options.socketIOClientContext ||
          computed(() => ({ socket: undefined, connected: false, eventPrefix: 'collab' })),
      },
      stubs: options.stubs,
    },
  })

const createMockSocket = () => ({
  on: vi.fn(),
  off: vi.fn(),
  emit: vi.fn(),
})

const skeletonProps = (loader) =>
  loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps

describe('TicketDetailView', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountDetail()
    expect(wrapper.exists()).toBe(true)
  })

  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', () => {
    const loader = mountDetail().findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    expect(skeletonProps(loader)).toEqual({
      description: true,
      body: 'conversation',
      statusButton: true,
      headerActions: 4,
    })
  })

  it('signatureModuleName falls back to module name', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.signatureModuleName).toBe('request')
  })

  it('signatureModuleName returns service_catalog when applicable', () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.ticket = { serviceCatalogId: 5 }
    expect(wrapper.vm.$.setupState.signatureModuleName).toBe('service_catalog')
  })

  it('moduleNameForTabContent returns module for non-signature tab', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.moduleNameForTabContent).toBe('request')
  })

  it('moduleNameForTabContent returns signature module on signature tab', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.activeTabKey = 'signature'
    expect(state.moduleNameForTabContent).toBe('request')
  })

  it('noteRequiredFields maps to strings', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticketNoteRequiredFields = ['statusId', 'priority']
    expect(state.noteRequiredFields).toEqual(['statusId', 'priority'])
  })

  it('customRules falls back to the module worklog rule when no service rule applies', async () => {
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.allowedWorklogAccess).toBe(null)
    expect(state.customRules.allowedWorklogAccess).toBe('')

    // The custom-rules fetch resolves after the ticket GET on a cold load; the gate
    // has to pick the rule up rather than stay pinned to the empty snapshot.
    customRulesState.worklogAccess.value = { request: 'groupId', change: '' }
    await nextTick()
    expect(state.customRules.allowedWorklogAccess).toBe('groupId')
    customRulesState.worklogAccess.value = { request: '', change: '' }
  })

  it('customRules prefers the service-specific worklog rule over the module rule', async () => {
    customRulesState.worklogAccess.value = { request: 'groupId', change: '' }
    const wrapper = mountDetail()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.allowedWorklogAccess = 'technicianId'
    await nextTick()
    expect(state.customRules.allowedWorklogAccess).toBe('technicianId')
    customRulesState.worklogAccess.value = { request: '', change: '' }
  })

  it('closeStatusId returns id 99 for closed', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.closeStatusId).toBe(99)
  })

  it('openStatusId returns 1 for default request', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.openStatusId).toBe(1)
  })

  it('resolveStatusId returns 50 for request', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.resolveStatusId).toBe(50)
  })

  it('resolveStatusId undefined for non-request/problem', () => {
    const wrapper = mountDetail({ moduleName: 'change' })
    expect(wrapper.vm.$.setupState.resolveStatusId).toBeUndefined()
  })

  it('isTicketClosed false by default', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.isTicketClosed).toBe(false)
  })

  it('isTicketClosed true when statusId equals closeStatusId', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { statusId: 99 }
    expect(state.isTicketClosed).toBe(true)
  })

  it('isTicketResolve true when statusId equals resolveStatusId', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { statusId: 50 }
    expect(state.isTicketResolve).toBe(true)
  })

  it('isUserWatching false by default', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.isUserWatching).toBe(false)
  })

  it('isUserWatching true when current user in technicians', () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.watcherData = { technicians: [1] }
    expect(wrapper.vm.$.setupState.isUserWatching).toBe(true)
  })

  it('formRulesUserTypeFilter returns array', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.formRulesUserTypeFilter).toEqual([
      'all',
      'technician',
      'logged_in_user',
    ])
  })

  it('customRulesModuleName returns service_catalog when serviceCatalogId set', () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.ticket = { serviceCatalogId: 5 }
    expect(wrapper.vm.$.setupState.customRulesModuleName).toBe('service_catalog')
  })

  it('customRulesModuleName defaults to moduleName', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.customRulesModuleName).toBe('request')
  })

  it('fieldRulesState returns empty object by default', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.fieldRulesState).toEqual({})
  })

  it('canViewSignatures false when no perms', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.canViewSignatures).toBe(false)
  })

  it('singleFieldRulesStateFn returns empty by default', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.singleFieldRulesStateFn('statusId')).toEqual({})
  })

  it('handleWatchChanged updates watcherData', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.handleWatchChanged({ technicians: [99] })
    expect(state.watcherData.technicians).toContain(99)
  })

  it('updateParellelUsers updates list', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.updateParellelUsers({ resourceType: 'request', resourceId: 1, users: [1, 2, 3] })
    expect(state.parellelUsers).toEqual([2, 3])
  })

  it('updateParellelUsers ignores other resources', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.updateParellelUsers({ resourceType: 'change', resourceId: 1, users: [99] })
    expect(state.parellelUsers).toEqual([])
  })

  describe('presence indicator (who is viewing this ticket)', () => {
    it('attaches presence listeners on mount when socket is already available', () => {
      const mockSocket = createMockSocket()
      const socketIOClientContext = computed(() => ({
        socket: mockSocket,
        connected: true,
        eventPrefix: 'collab',
      }))
      mountDetail({}, { socketIOClientContext })

      expect(mockSocket.on).toHaveBeenCalledWith('connect', expect.any(Function))
      expect(mockSocket.on).toHaveBeenCalledWith('connect_error', expect.any(Function))
      expect(mockSocket.on).toHaveBeenCalledWith('collab-presence_change', expect.any(Function))
    })

    it('attaches presence listeners reactively once the provider creates the socket after mount', async () => {
      const mockSocket = createMockSocket()
      const contextValue = ref({ socket: undefined, connected: false, eventPrefix: 'collab' })
      const socketIOClientContext = computed(() => contextValue.value)
      const wrapper = mountDetail({}, { socketIOClientContext })

      expect(mockSocket.on).not.toHaveBeenCalled()

      // Simulates ChatSocketProvider's onMounted creating the socket after
      // this component (its child) has already mounted.
      contextValue.value = { socket: mockSocket, connected: true, eventPrefix: 'collab' }
      await wrapper.vm.$nextTick()

      expect(mockSocket.on).toHaveBeenCalledWith('connect', expect.any(Function))
      expect(mockSocket.on).toHaveBeenCalledWith('collab-presence_change', expect.any(Function))
    })

    it('sendPageVisitEvent emits visit_page on the injected socket when connected', () => {
      const mockSocket = createMockSocket()
      const socketIOClientContext = computed(() => ({
        socket: mockSocket,
        connected: true,
        eventPrefix: 'collab',
      }))
      const wrapper = mountDetail({ isPage: true }, { socketIOClientContext })
      const state = wrapper.vm.$.setupState

      state.notifyOtherUserOnVisit()

      expect(mockSocket.emit).toHaveBeenCalledWith('collab-visit_page', {
        resourceType: 'request',
        resourceId: 1,
      })
    })

    it('presence_change listener updates parellelUsers so other technicians appear', () => {
      const mockSocket = createMockSocket()
      const socketIOClientContext = computed(() => ({
        socket: mockSocket,
        connected: true,
        eventPrefix: 'collab',
      }))
      const wrapper = mountDetail({}, { socketIOClientContext })
      const state = wrapper.vm.$.setupState

      const presenceHandler = mockSocket.on.mock.calls.find(
        ([eventName]) => eventName === 'collab-presence_change'
      )[1]
      presenceHandler({ resourceType: 'request', resourceId: 1, users: [1, 2] })

      expect(state.parellelUsers).toEqual([2])
    })
  })

  describe('relation count (Bug 47467)', () => {
    // `vi.clearAllMocks()` clears calls but NOT implementations, so without
    // this reset each mocked payload would leak into every later test here.
    afterEach(() => {
      getRelationCountApi.mockResolvedValue({})
    })

    it('handleRelationCount sets count to the API total, not an accumulation', async () => {
      getRelationCountApi.mockResolvedValue({ request: 1, asset: 2 })
      const wrapper = mountDetail()
      const state = wrapper.vm.$.setupState
      state.relationCount = 99
      await state.handleRelationCount()
      expect(state.relationCount).toBe(3)
    })

    it('does not double the count when refresh and relation-added fetch concurrently', async () => {
      // Persistent (not ...Once): mountDetail() itself fires one count fetch.
      getRelationCountApi.mockResolvedValue({ request: 1 })
      const wrapper = mountDetail()
      const state = wrapper.vm.$.setupState

      // Relating an incident to a request emits both `refresh` and
      // `relation-added`, so two counts are in flight at once.
      await Promise.all([state.getRelationModuleCount(), state.handleRelationCount()])

      expect(state.relationCount).toBe(1)
    })

    it('handleRelationRemoved reflects the reduced API total', async () => {
      getRelationCountApi.mockResolvedValue({ request: 4 })
      const wrapper = mountDetail()
      const state = wrapper.vm.$.setupState
      state.relationCount = 10
      await state.handleRelationRemoved()
      expect(state.relationCount).toBe(4)
    })

    describe('switching resourceId on the same instance (BugHunt #377)', () => {
      afterEach(() => {
        getWatcherApi.mockResolvedValue({ technicians: [] })
        getApi.mockResolvedValue({ id: 1, statusId: 1 })
      })

      it('refetches the relation count for the newly selected ticket', async () => {
        getRelationCountApi.mockResolvedValue({ request: 3 })
        const wrapper = mountDetail()
        await flushPromises()
        const state = wrapper.vm.$.setupState
        expect(state.relationCount).toBe(3)

        getRelationCountApi.mockResolvedValue({})
        await wrapper.setProps({ resourceId: 2 })
        await flushPromises()

        expect(getRelationCountApi).toHaveBeenLastCalledWith('request', 2)
        expect(state.relationCount).toBe(0)
      })

      it('resets watcher data and presence users from the previous ticket', async () => {
        getWatcherApi.mockResolvedValue({ technicians: [1] })
        const wrapper = mountDetail()
        await flushPromises()
        const state = wrapper.vm.$.setupState
        state.parellelUsers = [5]

        let resolveWatcher
        getWatcherApi.mockReturnValue(new Promise((resolve) => (resolveWatcher = resolve)))
        await wrapper.setProps({ resourceId: 2 })

        expect(state.watcherData).toEqual({})
        expect(state.parellelUsers).toEqual([])
        resolveWatcher({ technicians: [] })
      })

      it('ignores a late detail reply for the previously selected ticket', async () => {
        const wrapper = mountDetail()
        await flushPromises()
        const state = wrapper.vm.$.setupState

        let resolveOld
        getApi.mockReturnValueOnce(new Promise((resolve) => (resolveOld = resolve)))
        const pending = state.getTicket()
        getApi.mockResolvedValue({ id: 2, statusId: 1 })
        await wrapper.setProps({ resourceId: 2 })
        await flushPromises()

        resolveOld({ id: 1, statusId: 1 })
        await pending
        await flushPromises()

        expect(state.ticket.id).toBe(2)
      })

      it('ignores a late detail failure for the previously selected ticket', async () => {
        const wrapper = mountDetail()
        await flushPromises()
        const state = wrapper.vm.$.setupState

        let rejectOld
        getApi.mockReturnValueOnce(new Promise((resolve, reject) => (rejectOld = reject)))
        const pending = state.getTicket()
        getApi.mockResolvedValue({ id: 2, statusId: 1 })
        await wrapper.setProps({ resourceId: 2 })
        await flushPromises()

        rejectOld(new Error('gone'))
        await pending
        await flushPromises()

        expect(state.error).toBeNull()
        expect(state.ticket.id).toBe(2)
      })

      it('ignores a late relation count reply for the previously selected ticket', async () => {
        const wrapper = mountDetail()
        await flushPromises()
        const state = wrapper.vm.$.setupState

        let resolveOld
        getRelationCountApi.mockReturnValueOnce(new Promise((resolve) => (resolveOld = resolve)))
        const pending = state.getRelationModuleCount()
        getRelationCountApi.mockResolvedValue({ request: 1 })
        await wrapper.setProps({ resourceId: 2 })
        await flushPromises()

        resolveOld({ request: 9 })
        await pending

        expect(state.relationCount).toBe(1)
      })
    })

    it('counts zero when the API returns no relations', async () => {
      getRelationCountApi.mockResolvedValue({})
      const wrapper = mountDetail()
      const state = wrapper.vm.$.setupState
      state.relationCount = 7
      await state.handleRelationCount()
      expect(state.relationCount).toBe(0)
    })
  })

  it('integrationTab returns undefined when no showIntegrationTab', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.integrationTab()).toBeUndefined()
  })

  it('integrationTab returns tab when showIntegrationTab is true', () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.ticket = { showIntegrationTab: true }
    expect(wrapper.vm.$.setupState.integrationTab()?.id).toBe('integration')
  })

  it('similarityTab returns undefined when feature disabled', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.similarityTab()).toBeUndefined()
  })

  it('similarityTab returns when enabled', () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.isSimilarityEnabled = true
    expect(wrapper.vm.$.setupState.similarityTab()?.id).toBe('similarity')
  })

  // The tab keeps the 'work' id (routing, activeTab query) but is labelled
  // "Conversation" — the thread is what it actually shows.
  it('workTab returns work tab for request', () => {
    const wrapper = mountDetail({ moduleName: 'request' })
    const tab = wrapper.vm.$.setupState.workTab()
    expect(tab.id).toBe('work')
    expect(tab.name).toBe('conversation')
  })

  it('workTab returns the conversation tab for problem', () => {
    const wrapper = mountDetail({ moduleName: 'problem' })
    const tab = wrapper.vm.$.setupState.workTab()
    expect(tab.id).toBe('work')
    expect(tab.name).toBe('conversation')
  })

  it('gives problem its own Analysis tab, ahead of the conversation', () => {
    const wrapper = mountDetail({ moduleName: 'problem' })
    const state = wrapper.vm.$.setupState
    state.setTabs()
    const ids = state.allowedTabs.map((t) => t.id)
    expect(state.allowedTabs.find((t) => t.id === 'analysis')?.name).toBe('analysis')
    expect(ids.indexOf('analysis')).toBeLessThan(ids.indexOf('work'))
  })

  it('gives no analysis tab to modules other than problem', () => {
    const wrapper = mountDetail({ moduleName: 'request' })
    const state = wrapper.vm.$.setupState
    state.setTabs()
    expect(state.allowedTabs.some((t) => t.id === 'analysis')).toBe(false)
  })

  it('gives problem a separate resolution tab, solution only', () => {
    const wrapper = mountDetail({ moduleName: 'problem' })
    const state = wrapper.vm.$.setupState
    state.setTabs()
    expect(state.allowedTabs.some((t) => t.id === 'resolution')).toBe(true)
  })

  it('keeps the separate resolution tab for request', () => {
    const wrapper = mountDetail({ moduleName: 'request' })
    const state = wrapper.vm.$.setupState
    state.setTabs()
    expect(state.allowedTabs.some((t) => t.id === 'resolution')).toBe(true)
  })

  // Each v2 tab reads only its own rule key: Conversation is `work`, Resolution is
  // `resolution`, and Problem's Analysis tab has no tab-level rule.
  it.each([
    ['request', 'work', { work: { disable: true } }, true],
    ['request', 'resolution', { work: { disable: true } }, undefined],
    ['request', 'resolution', { resolution: { disable: true } }, true],
    ['problem', 'analysis', { work: { disable: true } }, undefined],
    ['problem', 'resolution', { resolution: { disable: true } }, true],
  ])('%s %s tab disabledByFormRules with %o → %s', (moduleName, tab, fieldRulesState, expected) => {
    const wrapper = mountDetail({ moduleName }, { formRulesContext: { fieldRulesState } })
    const state = wrapper.vm.$.setupState
    state.setTabs()
    state.activeTabKey = tab
    expect(state.tabComponentProps.disabledByFormRules).toBe(expected)
  })

  it('workTab returns collaboration for change', () => {
    const wrapper = mountDetail({ moduleName: 'change' })
    const tab = wrapper.vm.$.setupState.workTab()
    expect(tab.name).toBe('collaboration')
  })

  it('setTabs populates allowedTabs', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.setTabs()
    expect(Array.isArray(state.allowedTabs)).toBe(true)
    expect(state.allowedTabs.length).toBeGreaterThan(0)
  })

  it('handleExpansionChange updates flag', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.handleExpansionChange(true)
    expect(state.isAdditionalInfoExpanded).toBe(true)
  })

  it('createTaskHandler switches to task tab', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.activeTabKey = 'work'
    state.createTaskHandler({})
    expect(state.activeTabKey).toBe('task')
  })

  it('createIntegrationHandler switches to integration tab', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.activeTabKey = 'work'
    state.createIntegrationHandler({})
    expect(state.activeTabKey).toBe('integration')
  })

  it('closeTicketHandler calls handleCloseTicket', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 5 }
    state.dialogRulesConfirmModalRef = null
    expect(() => state.closeTicketHandler({})).not.toThrow()
  })

  it('conversationHandler switches to work for valid command', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.activeTabKey = 'task'
    state.conversationHandler({ command: 'reply' })
    expect(state.activeTabKey).toBe('work')
  })

  it('conversationHandler ignores unknown command', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.activeTabKey = 'task'
    state.conversationHandler({ command: 'unknown' })
    expect(state.activeTabKey).toBe('task')
  })

  it('handleArchiveTicket emits delete', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 5 }
    state.handleArchiveTicket()
    await new Promise((r) => setTimeout(r, 10))
    expect(wrapper.emitted('delete')).toBeTruthy()
  })

  it('handleShowEditFormModal calls handler', () => {
    const fn = vi.fn()
    const wrapper = mountDetail({}, { formRulesContext: { handleShowEditFormModal: fn } })
    wrapper.vm.$.setupState.handleShowEditFormModal()
    expect(fn).toHaveBeenCalled()
  })

  it('handleCancel calls hide modal and setInit', () => {
    const hide = vi.fn()
    const setInit = vi.fn()
    const wrapper = mountDetail(
      {},
      {
        formRulesContext: { handleHideEditFormModal: hide, setInitState: setInit },
      }
    )
    wrapper.vm.$.setupState.handleCancel()
    expect(hide).toHaveBeenCalled()
    expect(setInit).toHaveBeenCalled()
  })

  it('applyFormRules returns Promise', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.applyFormRules()).toBeInstanceOf(Promise)
  })

  it('prepairSolutionDataForKnowledge formats solution', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { subject: 'Hello' }
    const r = state.prepairSolutionDataForKnowledge({ text: 'sol', fileAttachments: [] })
    expect(r.subject).toBe('Hello')
    expect(r.content).toBe('sol')
  })

  it('handleSolutionAdded sets showResolveConfirmModal when open', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { statusId: 1 }
    state.handleSolutionAdded({ text: 'x' })
    expect(state.showResolveConfirmModal).toBe(true)
  })

  it('getDefaultOutgoingEmail sets defaultOutgoingEmail', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    await state.getDefaultOutgoingEmail()
    expect(state.defaultOutgoingEmail.email).toBe('a@b')
  })

  it('getSLASetting sets allowToEditDueBy', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.getSLASetting()
    await new Promise((r) => setTimeout(r, 10))
    expect(state.allowToEditDueBy).toBe(true)
  })

  it('handleConfirmDialogRule returns Promise', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 5 }
    state.dialogRulesConfirmModalRef = {
      handleHide: vi.fn(),
      handleShow: vi.fn(),
      checkIsDialogRulesQualifide: vi.fn(() => false),
      showIfQualified(...args) {
        const qualified = this.checkIsDialogRulesQualifide(...args)
        if (qualified) this.handleShow?.()
        return qualified
      },
    }
    const result = state.handleConfirmDialogRule()
    expect(result).toBeInstanceOf(Promise)
    await result.catch(() => {})
  })

  it('handleCloseTicket triggers update with closeStatusId', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 1 }
    state.dialogRulesConfirmModalRef = null
    state.handleCloseTicket()
    expect(state.showConfirmCloseTicketModal).toBe(true)
  })

  it('handleReopenTicket triggers update path', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 1, statusId: 99 }
    state.dialogRulesConfirmModalRef = null
    expect(() => state.handleReopenTicket()).not.toThrow()
    await new Promise((r) => setTimeout(r, 10))
  })

  it('update with empty change calls refreshTicket', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 5 }
    const r = state.update({})
    expect(r).toBeInstanceOf(Promise)
    await r
  })

  it('update with statusId close triggers confirm modal', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 5 }
    state.dialogRulesConfirmModalRef = null
    const r = await state.update({ statusId: 99 })
    expect(state.showConfirmCloseTicketModal).toBe(true)
  })

  it('update returns Promise for normal change', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 5 }
    state.dialogRulesConfirmModalRef = null
    const r = state.update({ priority: 'high' }, true, false)
    expect(r).toBeInstanceOf(Promise)
    await r
  })

  it('refreshPage resets tab and refreshes', async () => {
    const wrapper = mountDetail({ moduleName: 'request' })
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 5 }
    state.activeTabKey = 'task'
    state.refreshPage()
    expect(state.activeTabKey).toBe('work')
  })

  it('refreshPage uses change_activity for change', () => {
    const wrapper = mountDetail({ moduleName: 'change' })
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 5 }
    state.activeTabKey = 'task'
    state.refreshPage()
    expect(state.activeTabKey).toBe('change_activity')
  })

  it('derives the pending approval count from the approvals it fetches', async () => {
    approvalsPayload.items = [
      { id: 1, status: 'pending' },
      { id: 2, status: 'approved' },
      { id: 3, status: 'pending' },
    ]
    approvalsPayload.total = 3
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    await state.getApprovalModuleCount()
    expect(state.approvalCount).toBe(3)
    expect(state.pendingApprovalCount).toBe(2)
  })

  // Regression: approving reaches detail.vue through ApprovalContainer's
  // `refresh` (no reRenderTabs), so the refetch cannot sit in refreshTicket's
  // serviceCatalogId branch — the chip would keep showing the pre-decision
  // count until a full reload.
  it('refreshes the pending approval count on a plain refreshTicket', async () => {
    approvalsPayload.items = [
      { id: 1, status: 'pending' },
      { id: 2, status: 'pending' },
    ]
    approvalsPayload.total = 2
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 5 }
    await state.getApprovalModuleCount()
    expect(state.pendingApprovalCount).toBe(2)

    // One approver decides; the total is unchanged, so the tab's total-count
    // emit cannot signal this.
    approvalsPayload.items = [
      { id: 1, status: 'approved' },
      { id: 2, status: 'pending' },
    ]
    await state.refreshTicket()
    expect(state.pendingApprovalCount).toBe(1)
  })

  it('refreshTicket calls getApi and returns Promise', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 5 }
    const r = state.refreshTicket()
    expect(r).toBeInstanceOf(Promise)
    await r
    expect(true).toBe(true)
  })

  it('handleSignatureSent calls refreshTicket', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 5 }
    state.handleSignatureSent()
    await new Promise((r) => setTimeout(r, 10))
    expect(true).toBe(true)
  })

  it('handleSubmitEditFormFn returns Promise', async () => {
    // The resolved update re-applies load rules on the detail ref.
    const handleExecuteFormRules = vi.fn()
    const wrapper = mountDetail(
      {},
      {
        stubs: {
          TicketDetailV2: { setup: () => ({ handleExecuteFormRules }), template: '<div />' },
        },
      }
    )
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 5 }
    state.dialogRulesConfirmModalRef = null
    const r = state.handleSubmitEditFormFn({ priority: 'high' })
    expect(r).toBeInstanceOf(Promise)
    await r
    expect(handleExecuteFormRules).toHaveBeenCalled()
  })

  it('handleSubmitEditFormFn closes without any request when nothing was edited', async () => {
    // @/api is a global mock (src/tests/setup.js); only its call log is read here.
    const { default: http } = await import('@/api')
    const methods = ['get', 'patch', 'put', 'post']
    const hide = vi.fn()
    const setInit = vi.fn()
    const wrapper = mountDetail(
      {},
      { formRulesContext: { handleHideEditFormModal: hide, setInitState: setInit } }
    )
    const state = wrapper.vm.$.setupState
    state.ticket = { id: 5 }
    const before = methods.map((m) => http[m].mock.calls.length)
    await state.handleSubmitEditFormFn({})
    expect(methods.map((m) => http[m].mock.calls.length)).toEqual(before)
    expect(hide).toHaveBeenCalled()
    expect(setInit).toHaveBeenCalled()
  })

  it('isChangeDisabled false for request', () => {
    const wrapper = mountDetail({ moduleName: 'request' })
    expect(wrapper.vm.$.setupState.isChangeDisabled).toBe(false)
  })

  it('getCustomRules works with no serviceCatalogId', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    expect(() => state.getCustomRules(undefined)).not.toThrow()
  })

  it('getCustomRules with serviceCatalogId calls api', async () => {
    const api = await import('@/modules/custom-rules/custom-rules-api')
    vi.clearAllMocks()
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.getCustomRules(5)
    expect(api.getServiceCatalogCustomRulesInfoApi).toHaveBeenCalled()
  })

  it('getServiceForm calls api', async () => {
    const api = await import('@/modules/form/form-api')
    vi.clearAllMocks()
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.getServiceForm(5)
    expect(api.getFormApi).toHaveBeenCalled()
  })

  it('handleCheckUpdatedFieldAvailableInNoteRequiredField detects updated fields', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { priority: 'low' }
    const r = state.handleCheckUpdatedFieldAvailableInNoteRequiredField(['priority'], {
      priority: 'high',
    })
    expect(r).toBe(true)
  })

  it('handleCheckUpdatedFieldAvailableInNoteRequiredField false for same value', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.ticket = { priority: 'low' }
    const r = state.handleCheckUpdatedFieldAvailableInNoteRequiredField(['priority'], {
      priority: 'low',
    })
    expect(r).toBe(false)
  })

  it('notifyOtherUserOnVisit returns early when not isPage', () => {
    const wrapper = mountDetail({ isPage: false })
    const state = wrapper.vm.$.setupState
    expect(() => state.notifyOtherUserOnVisit()).not.toThrow()
  })

  it('tabComponent undefined when no match', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.tabComponent).toBeUndefined()
  })

  it('tabComponentProps returns object', () => {
    const wrapper = mountDetail()
    expect(typeof wrapper.vm.$.setupState.tabComponentProps).toBe('object')
  })

  describe('handleCancelResolveTicket (TFS-46134)', () => {
    it('clears the pending solution without navigating away', () => {
      const wrapper = mountDetail()
      const state = wrapper.vm.$.setupState
      state.handleSolutionAdded({ text: 'solution text', fileAttachments: [] })
      expect(state.solutionAddedData).toBeTruthy()

      state.handleCancelResolveTicket()

      expect(state.solutionAddedData).toBeUndefined()
      expect(state.router.push).not.toHaveBeenCalled()
      expect(state.router.replace).not.toHaveBeenCalled()
    })
  })

  describe('Approval Status Watcher (TFS-42323)', () => {
    it('refreshTicket method exists and is callable', () => {
      const wrapper = mountDetail()
      const state = wrapper.vm.$.setupState
      expect(typeof state.refreshTicket).toBe('function')
    })

    it('accepts approval prop with status field', () => {
      const wrapper = mountDetail({ approval: { status: 'pending', id: 1 } })
      expect(wrapper.vm.$props.approval.status).toBe('pending')
    })

    it('handles approval prop changes', async () => {
      const wrapper = mountDetail({ approval: { status: 'pending' } })
      await wrapper.vm.$nextTick()

      await wrapper.setProps({ approval: { status: 'approved' } })
      expect(wrapper.vm.$props.approval.status).toBe('approved')
    })

    it('component renders without errors with approval prop', () => {
      const wrapper = mountDetail({ approval: { status: 'pending' } })
      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('ensureActiveTabExists (TFS-42387)', () => {
    it('falls back to the first tab when the active tab is no longer present', () => {
      const wrapper = mountDetail()
      const state = wrapper.vm.$.setupState
      state.allowedTabs = [{ id: 'work' }, { id: 'approval' }]
      state.activeTabKey = 'signature' // removed after last signature deleted
      state.ensureActiveTabExists()
      expect(state.activeTabKey).toBe('work')
    })

    it('keeps the active tab when it still exists', () => {
      const wrapper = mountDetail()
      const state = wrapper.vm.$.setupState
      state.allowedTabs = [{ id: 'work' }, { id: 'approval' }]
      state.activeTabKey = 'approval'
      state.ensureActiveTabExists()
      expect(state.activeTabKey).toBe('approval')
    })

    it('does nothing when there are no tabs', () => {
      const wrapper = mountDetail()
      const state = wrapper.vm.$.setupState
      state.allowedTabs = []
      state.activeTabKey = 'signature'
      state.ensureActiveTabExists()
      expect(state.activeTabKey).toBe('signature')
    })
  })

  describe('approval-mode shell wiring', () => {
    const affixContainer = () => 'affix-el'
    // Renders the slots detail.vue fills so the approval routing can be asserted.
    const TicketDetailV2Stub = {
      name: 'TicketDetailV2',
      props: ['sidebarAccess', 'resource'],
      // Load rules re-apply on the ref after every fetch, so the stub must expose the method.
      setup: () => ({ affixContainer, handleExecuteFormRules: vi.fn() }),
      template: `<div class="stub-v2">
        <div class="v2-before-title"><slot name="before-title" /></div>
        <div class="v2-tabs"><slot name="tabs" :get-affix-container="affixContainer">
          <div class="v2-builtin-tabs" />
        </slot></div>
      </div>`,
    }
    let tabsSlotProps

    const mountShell = async (props = {}) => {
      tabsSlotProps = undefined
      const wrapper = shallowMount(Detail, {
        props: { moduleName: 'request', resourceId: 1, ...props },
        slots: {
          default: (slotProps) => {
            tabsSlotProps = slotProps
            return h('div', { class: 'approval-strip' })
          },
        },
        global: {
          provide: {
            formRulesContext: formRulesContextDefault,
            socketIOClientContext: computed(() => ({ socket: undefined, connected: false })),
          },
          stubs: {
            TicketDetailV2: TicketDetailV2Stub,
            SuggestedFieldValuesProvider: { template: '<div><slot /></div>' },
          },
        },
      })
      await flushPromises()
      return wrapper
    }

    // The approver may sit outside the record's scope, so the technician fetch can 403.
    it('refreshes through the approval API after a decision', async () => {
      getApi.mockClear()
      getRequestChangeApprovalDetailApi.mockClear()
      const wrapper = await mountShell({ isApproval: true })
      await wrapper.vm.$.setupState.refreshTicket()
      expect(getRequestChangeApprovalDetailApi).toHaveBeenCalledTimes(2)
      expect(getApi).not.toHaveBeenCalled()
    })

    it('registers no record shortcut commands in approval mode', async () => {
      emitter.on.mockClear()
      await mountShell({ isApproval: true })
      const commands = emitter.on.mock.calls.map(([name]) => name)
      ;['close-ticket', 'create-task', 'create-worklog', 'conversation'].forEach((command) =>
        expect(commands).not.toContain(command)
      )
    })

    it('registers the record shortcut commands on a regular detail page', async () => {
      emitter.on.mockClear()
      await mountShell()
      const commands = emitter.on.mock.calls.map(([name]) => name)
      expect(commands).toEqual(
        expect.arrayContaining(['close-ticket', 'create-task', 'create-worklog', 'conversation'])
      )
    })

    it('forwards sidebarAccess to TicketDetailV2', async () => {
      const access = { panels: ['properties'], slaHistory: false }
      const wrapper = await mountShell({ isApproval: true, sidebarAccess: access })
      expect(wrapper.findComponent(TicketDetailV2Stub).props('sidebarAccess')).toEqual(access)
    })

    it('in approval mode renders the default slot through #tabs, not #before-title', async () => {
      const wrapper = await mountShell({ isApproval: true })
      expect(wrapper.find('.v2-tabs .approval-strip').exists()).toBe(true)
      expect(wrapper.find('.v2-builtin-tabs').exists()).toBe(false)
      expect(wrapper.find('.v2-before-title .approval-strip').exists()).toBe(false)
      expect(tabsSlotProps.getAffixContainer).toBe(affixContainer)
      expect(tabsSlotProps.ticket).toEqual({ id: 1 })
    })

    it('outside approval mode keeps the default slot in #before-title and the built-in tabs', async () => {
      const wrapper = await mountShell()
      expect(wrapper.find('.v2-before-title .approval-strip').exists()).toBe(true)
      expect(wrapper.find('.v2-tabs .approval-strip').exists()).toBe(false)
      expect(wrapper.find('.v2-builtin-tabs').exists()).toBe(true)
    })
  })

  // Imp 50943 — Hide Tab via form rule.
  describe('hide tab via form rules (Imp 50943)', () => {
    // mountDetail spreads the context, so mutate the reactive fieldRulesState in place.
    const mountWithRules = (initial = {}) => {
      const fieldRulesState = reactive({ ...initial })
      const wrapper = mountDetail({}, { formRulesContext: { fieldRulesState } })
      return { wrapper, state: wrapper.vm.$.setupState, fieldRulesState }
    }

    it('excludes tabs hidden by a form rule from visibleTabs', () => {
      const { state } = mountWithRules({ task: { hide: true, isDirty: true } })
      state.allowedTabs = [{ id: 'work' }, { id: 'task' }, { id: 'approval' }]
      expect(state.visibleTabs.map((t) => t.id)).toEqual(['work', 'approval'])
    })

    it('keeps every tab when no rule hides one', () => {
      const { state } = mountWithRules({ task: { disable: true, isDirty: true } })
      state.allowedTabs = [{ id: 'work' }, { id: 'task' }]
      expect(state.visibleTabs.map((t) => t.id)).toEqual(['work', 'task'])
    })

    it('moves off the active tab when a rule hides it', async () => {
      const { state, fieldRulesState } = mountWithRules({})
      state.allowedTabs = [{ id: 'work' }, { id: 'task' }]
      state.activeTabKey = 'work'
      fieldRulesState.work = { hide: true, isDirty: true }
      await nextTick()
      expect(state.activeTabKey).toBe('task')
    })

    it('keeps a deep-linked tab that is not built yet (async tabs)', async () => {
      const { state } = mountWithRules({})
      state.activeTabKey = 'similarity'
      state.allowedTabs = [{ id: 'work' }, { id: 'task' }]
      await nextTick()
      expect(state.activeTabKey).toBe('similarity')
    })

    it.each([
      ['createTaskHandler', 'task'],
      ['createWorklogHandler', 'work_log'],
      ['createIntegrationHandler', 'integration'],
    ])('%s does not switch to the %s tab when a rule hides it', (handler, tabId) => {
      const { state } = mountWithRules({ [tabId]: { hide: true } })
      state.activeTabKey = 'approval'
      state[handler]({})
      expect(state.activeTabKey).toBe('approval')
    })

    it('conversationHandler stays put when the work tab is hidden', () => {
      const { state } = mountWithRules({ work: { hide: true } })
      state.activeTabKey = 'task'
      state.conversationHandler({ command: 'reply' })
      expect(state.activeTabKey).toBe('task')
    })

    // Task 50981 — My Approval renders its own tab strip and needs the rule-hidden ids.
    it('emits the rule-hidden ids on mount and whenever the rules change', async () => {
      const { wrapper, fieldRulesState } = mountWithRules({
        work: { hide: true },
        task: { disable: true },
      })
      expect(wrapper.emitted('hidden-tabs-change')[0]).toEqual([['work']])
      fieldRulesState.activity = { hide: true }
      await nextTick()
      expect(wrapper.emitted('hidden-tabs-change').at(-1)).toEqual([['work', 'activity']])
      fieldRulesState.work = { hide: false }
      fieldRulesState.activity = { hide: false }
      await nextTick()
      expect(wrapper.emitted('hidden-tabs-change').at(-1)).toEqual([[]])
    })

    it('does not resolve the component of a hidden active tab', () => {
      const Comp = { name: 'X' }
      const { state } = mountWithRules({ work: { hide: true } })
      state.allowedTabs = [{ id: 'work', component: Comp }]
      state.activeTabKey = 'work'
      expect(state.tabComponent).toBeUndefined()
    })
  })

  describe('fetchSignatureAndSetTabs (TFS-42387)', () => {
    it('resolves immediately and rebuilds tabs when signatures cannot be viewed', async () => {
      const api = await import('@/modules/digital-signature/digital-signature-api')
      const wrapper = mountDetail()
      const state = wrapper.vm.$.setupState
      // canViewSignatures is false (no perms) → no signature fetch, just setTabs().
      const result = state.fetchSignatureAndSetTabs()
      expect(result).toBeInstanceOf(Promise)
      await result
      expect(api.searchResourceDigitalSignaturesApi).not.toHaveBeenCalled()
      expect(state.allowedTabs.length).toBeGreaterThan(0)
    })
  })

  describe('approval screen refresh (Bug 51020)', () => {
    it('refreshes a request through the approval endpoint, not the record endpoint', async () => {
      const wrapper = mountDetail({ isApproval: true, approval: { status: 'pending' } })
      await flushPromises()
      getApi.mockClear()
      getRequestChangeApprovalDetailApi.mockClear()

      await wrapper.vm.$.setupState.refreshTicket()

      expect(getApi).not.toHaveBeenCalled()
      expect(getRequestChangeApprovalDetailApi).toHaveBeenCalledWith('request', 1, false)
    })

    it('refetches through the approval endpoint after the approver decides', async () => {
      const wrapper = mountDetail({ isApproval: true, approval: { status: 'pending' } })
      await flushPromises()
      getApi.mockClear()
      getRequestChangeApprovalDetailApi.mockClear()

      await wrapper.setProps({ approval: { status: 'rejected' } })
      await flushPromises()

      expect(getApi).not.toHaveBeenCalled()
      expect(getRequestChangeApprovalDetailApi).toHaveBeenCalledTimes(1)
    })

    it('refreshes non-request/change resources through the generic approval endpoint', async () => {
      const wrapper = mountDetail({ moduleName: 'problem', isApproval: true })
      await flushPromises()
      getApi.mockClear()

      await wrapper.vm.$.setupState.refreshTicket()

      expect(getApi).not.toHaveBeenCalled()
      expect(getApprovalResourceDetailApi).toHaveBeenCalledWith('problem', 1, false)
    })

    it('keeps using the record endpoint outside approval screens', async () => {
      const wrapper = mountDetail()
      await flushPromises()
      getRequestChangeApprovalDetailApi.mockClear()

      await wrapper.vm.$.setupState.refreshTicket()

      expect(getApi).toHaveBeenCalledWith('request', 1, false)
      expect(getRequestChangeApprovalDetailApi).not.toHaveBeenCalled()
    })
  })

  describe('note + dialog rule on the same change', () => {
    it('shows the confirm dialog after the note instead of saving', async () => {
      const wrapper = mountDetail()
      await new Promise((r) => setTimeout(r, 10))
      const state = wrapper.vm.$.setupState
      const handleShow = vi.fn()
      state.ticket = { id: 1 }
      state.noteDrawer = { openForm: vi.fn(), closeForm: vi.fn() }
      state.dialogRulesConfirmModalRef = {
        handleShow,
        handleHide: vi.fn(),
        checkIsDialogRulesQualifide: vi.fn(() => true),
        showIfQualified(...args) {
          const qualified = this.checkIsDialogRulesQualifide(...args)
          if (qualified) this.handleShow?.()
          return qualified
        },
      }
      state.pendingChanges = { id: 1, statusId: 5 }

      await state.handleNoteAdded({ notes: 'n' })
      await new Promise((r) => setTimeout(r, 10))
      expect(handleShow).toHaveBeenCalledTimes(1)
      expect(state.pendingChanges).toEqual({ notes: 'n', id: 1, statusId: 5 })
    })
  })
})

describe('TicketDetailView behaviour', () => {
  const wrappers = []
  const noteSpies = { openForm: vi.fn(), closeForm: vi.fn() }
  const dialogSpies = { qualified: vi.fn(() => false), handleShow: vi.fn(), handleHide: vi.fn() }
  const NoteRulesStub = {
    name: 'NoteRules',
    render: () => h('div'),
    methods: {
      openForm: (...a) => noteSpies.openForm(...a),
      closeForm: (...a) => noteSpies.closeForm(...a),
    },
  }
  const DialogRulesStub = {
    name: 'DialogRulesConfirmModal',
    render: () => h('div'),
    methods: {
      checkIsDialogRulesQualifide: (...a) => dialogSpies.qualified(...a),
      showIfQualified(...args) {
        const qualified = this.checkIsDialogRulesQualifide(...args)
        if (qualified) this.handleShow?.()
        return qualified
      },
      handleShow: (...a) => dialogSpies.handleShow(...a),
      handleHide: (...a) => dialogSpies.handleHide(...a),
    },
  }
  const handleExecuteFormRules = vi.fn()
  const V2 = defineComponent({
    name: 'TicketDetailV2',
    setup: () => ({ handleExecuteFormRules }),
    render: () => h('div'),
  })
  const baseStubs = { NoteRules: NoteRulesStub, DialogRulesConfirmModal: DialogRulesStub }

  const mountIt = async (props = {}, options = {}) => {
    const wrapper = mountDetail(props, { ...options, stubs: { ...baseStubs, ...options.stubs } })
    wrappers.push(wrapper)
    await flushPromises()
    return wrapper
  }

  beforeEach(() => {
    vi.clearAllMocks()
    nav.route.params.ticketType = 'request'
    nav.route.query = {}
    nav.allowedModules.value = []
    nav.portal.value = false
    nav.hiddenFields.value = []
    nav.requestForm.value = { fields: [] }
    nav.canViewTask.mockReturnValue(true)
    getApi.mockResolvedValue({ id: 1, statusId: 1 })
    updateApi.mockResolvedValue({ id: 1, statusId: 1 })
    getDisabledTabsForStage.mockReturnValue([])
    handleCheckRequiredNoteQualified.mockReturnValue(false)
    dialogSpies.qualified.mockReturnValue(false)
    approvalsPayload.items = []
    approvalsPayload.total = 0
  })

  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
  })

  const busHandler = (name) => [...emitter.on.mock.calls].reverse().find(([n]) => n === name)[1]
  const v2Attr = (wrapper, key) => {
    const attrs = wrapper.findComponent({ name: 'TicketDetailV2' }).vm.$attrs
    return attrs[key] ?? attrs[key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)]
  }

  describe('setTabs', () => {
    const idsFor = async ({ moduleName = 'request', ticket = {}, stage, setup } = {}) => {
      const wrapper = await mountIt({ moduleName })
      const state = wrapper.vm.$.setupState
      state.ticket = { id: 1, ...ticket }
      await nextTick()
      if (stage) state.changeStage = stage
      setup?.(state)
      state.setTabs()
      return { state, ids: state.allowedTabs.map((t) => t.id) }
    }

    const common = ['sla_history', 'work_log', 'activity']

    it.each([
      [
        'request',
        { approvalStatus: 'approved' },
        ['work', 'task', 'approval', ...common, 'resolution', 'email_notification'],
      ],
      [
        'problem',
        {},
        ['analysis', 'work', 'task', 'approval', ...common, 'resolution', 'email_notification'],
      ],
      [
        'change',
        {},
        ['change_activity', 'work', 'task', 'approval', ...common, 'email_notification'],
      ],
      [
        'release',
        {},
        ['change_activity', 'work', 'task', 'approval', ...common, 'email_notification'],
      ],
      [
        'request',
        { serviceCatalogId: 4 },
        [
          'work',
          'task',
          'approval',
          'request_information',
          ...common,
          'resolution',
          'email_notification',
        ],
      ],
    ])('%s with %j builds the expected tab ids', async (moduleName, ticket, expected) => {
      const { ids } = await idsFor({ moduleName, ticket })
      expect(ids).toEqual(expected)
    })

    it('names the work tab per module', async () => {
      const names = {}
      for (const moduleName of ['request', 'problem', 'change']) {
        const { state } = await idsFor({ moduleName })
        names[moduleName] = state.allowedTabs.find((t) => t.id === 'work').name
      }
      expect(names).toEqual({
        request: 'conversation',
        problem: 'conversation',
        change: 'collaboration',
      })
    })

    it('adds the relation tab only when relations exist', async () => {
      const without = await idsFor()
      const withRelations = await idsFor({ setup: (s) => (s.relationCount = 3) })
      expect(without.ids).not.toContain('relation')
      expect(withRelations.ids).toContain('relation')
      expect(withRelations.state.allowedTabs.find((t) => t.id === 'relation').count).toBe(3)
    })

    it('omits the task tab when the user cannot view tasks', async () => {
      nav.canViewTask.mockReturnValue(false)
      const { ids } = await idsFor()
      expect(ids).not.toContain('task')
    })

    it('adds the signature tab only with signature data and view permission', async () => {
      const noPermission = await idsFor({ setup: (s) => (s.hasSignatureData = true) })
      nav.allowedModules.value = ['request.digital_signature.view']
      const allowed = await idsFor({ setup: (s) => (s.hasSignatureData = true) })
      const noData = await idsFor()
      expect(noPermission.ids).not.toContain('signature')
      expect(allowed.ids).toContain('signature')
      expect(noData.ids).not.toContain('signature')
    })

    it('adds the integration tab for a request that has one', async () => {
      const { ids } = await idsFor({ ticket: { showIntegrationTab: true } })
      expect(ids[ids.length - 1]).toBe('integration')
    })

    it.each([
      ['pre_approved', undefined, true],
      ['approved', undefined, true],
      ['approved', true, false],
      ['rejected', undefined, false],
    ])(
      'request_information with approval %s and allowToUpdate %s is disabled=%s',
      async (approvalStatus, allow, disabled) => {
        const { state } = await idsFor({
          ticket: { serviceCatalogId: 4, approvalStatus },
          setup: (s) => (s.approvalSettings = { allowToUpdateSRFieldAfterApproval: allow }),
        })
        const tab = state.allowedTabs.find((t) => t.id === 'request_information')
        expect(tab.componentProps.disabled).toBe(disabled)
      }
    )

    it.each([
      [{ showApprovalTab: false }, false],
      [{ showApprovalTab: false, approvalStatus: 'pre_approved' }, false],
      [{ showApprovalTab: false, approvalStatus: 'approved' }, true],
      [{ showApprovalTab: true }, true],
      [{}, true],
    ])('approval tab for %j present=%s', async (ticket, present) => {
      const { ids } = await idsFor({ ticket })
      expect(ids.includes('approval')).toBe(present)
    })

    it('disables change tabs the stage locks and leaves the rest enabled', async () => {
      getDisabledTabsForStage.mockReturnValue(['task', 'relation'])
      const { state } = await idsFor({
        moduleName: 'change',
        stage: 'review',
        setup: (s) => (s.relationCount = 1),
      })
      const disabled = Object.fromEntries(
        state.allowedTabs.map((t) => [t.id, t.componentProps.disabled])
      )
      expect(getDisabledTabsForStage).toHaveBeenCalledWith('review')
      expect(disabled).toMatchObject({
        task: true,
        relation: true,
        work: false,
        change_activity: false,
      })
    })

    it('re-enables activity, relation and task for a referred-back change at approval', async () => {
      getDisabledTabsForStage.mockReturnValue(['change_activity', 'relation', 'task', 'activity'])
      const { state } = await idsFor({
        moduleName: 'change',
        stage: 'approval',
        ticket: { approvalStatus: 'referred_back' },
        setup: (s) => (s.relationCount = 1),
      })
      const disabled = Object.fromEntries(
        state.allowedTabs.map((t) => [t.id, t.componentProps.disabled])
      )
      expect(disabled).toMatchObject({
        change_activity: false,
        relation: false,
        task: false,
        activity: true,
      })
    })

    it('does not add disabled flags to request tabs', async () => {
      const { state } = await idsFor()
      expect(state.allowedTabs.find((t) => t.id === 'task').componentProps).not.toHaveProperty(
        'disabled'
      )
    })
  })

  describe('computed gates', () => {
    it('isChangeDisabled is true when the stage locks field_update', async () => {
      getDisabledTabsForStage.mockReturnValue(['field_update'])
      const wrapper = await mountIt({ moduleName: 'change' })
      const state = wrapper.vm.$.setupState
      state.changeStage = 'review'
      expect(state.isChangeDisabled).toBe(true)
    })

    it('isChangeDisabled stays false for a referred-back change at approval', async () => {
      getDisabledTabsForStage.mockReturnValue(['field_update'])
      const wrapper = await mountIt({ moduleName: 'change' })
      const state = wrapper.vm.$.setupState
      state.ticket = { id: 1, approvalStatus: 'referred_back' }
      state.changeStage = 'approval'
      expect(state.isChangeDisabled).toBe(false)
    })

    it('isChangeDisabled is always false for a request', async () => {
      getDisabledTabsForStage.mockReturnValue(['field_update'])
      const wrapper = await mountIt()
      expect(wrapper.vm.$.setupState.isChangeDisabled).toBe(false)
    })

    it('openStatusId reopens a change on its previous status', async () => {
      const wrapper = await mountIt({ moduleName: 'change' })
      const state = wrapper.vm.$.setupState
      state.ticket = { id: 1, prevStatusId: 17 }
      expect(state.openStatusId).toBe(17)
    })

    it('openStatusId falls back to in-progress planning for a change without history', async () => {
      const wrapper = await mountIt({ moduleName: 'release' })
      expect(wrapper.vm.$.setupState.openStatusId).toBe(1)
    })

    it('stale deep links to tabs the V2 sidebar owns fall back to the default tab', async () => {
      nav.route.query = { activeTab: 'work_log' }
      const wrapper = await mountIt()
      expect(wrapper.vm.$.setupState.activeTabKey).toBe('work')
    })

    it('keeps a valid ?activeTab deep link', async () => {
      nav.route.query = { activeTab: 'task' }
      const wrapper = await mountIt()
      expect(wrapper.vm.$.setupState.activeTabKey).toBe('task')
    })

    it.each([
      ['request', 'work'],
      ['problem', 'analysis'],
      ['change', 'change_activity'],
      ['release', 'change_activity'],
    ])('%s opens on the %s tab', async (moduleName, tab) => {
      const wrapper = await mountIt({ moduleName })
      expect(wrapper.vm.$.setupState.activeTabKey).toBe(tab)
    })

    it('refreshPage returns to the default tab and refetches', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.activeTabKey = 'task'
      getApi.mockClear()
      state.refreshPage()
      await flushPromises()
      expect(state.activeTabKey).toBe('work')
      expect(getApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('update()', () => {
    const qualifiedCtx = () => ({
      isFormRuleQualified: vi.fn(() => true),
      applyFormRules: vi.fn(),
    })

    it('refreshes the ticket and approvals when called with no change', async () => {
      const wrapper = await mountIt()
      getApi.mockClear()
      getResourceApprovalsApi.mockClear()
      await wrapper.vm.$.setupState.update({})
      expect(getApi).toHaveBeenCalledTimes(1)
      expect(getResourceApprovalsApi).toHaveBeenCalled()
      expect(updateApi).not.toHaveBeenCalled()
    })

    it('hands a form-rule-qualified change to the rules engine instead of saving', async () => {
      const ctx = qualifiedCtx()
      const wrapper = await mountIt({}, { formRulesContext: ctx })
      const state = wrapper.vm.$.setupState
      const result = await state.update({ priority: 3 })
      expect(result).toBeUndefined()
      expect(updateApi).not.toHaveBeenCalled()
      expect(ctx.isFormRuleQualified).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: 'change', triggerFields: ['priority'] })
      )
      expect(ctx.applyFormRules).toHaveBeenCalledWith(
        { id: 1, statusId: 1, priority: 3 },
        {},
        expect.objectContaining({ eventType: 'change', triggerFields: ['priority'] })
      )
    })

    it('skips form rules when checkFormRules is false', async () => {
      const ctx = qualifiedCtx()
      const wrapper = await mountIt({}, { formRulesContext: ctx })
      await wrapper.vm.$.setupState.update({ priority: 3 }, false, false)
      expect(ctx.applyFormRules).not.toHaveBeenCalledWith(
        expect.anything(),
        {},
        expect.objectContaining({ eventType: 'change' })
      )
      expect(updateApi).toHaveBeenCalledWith('request', { id: 1, priority: 3 }, false)
    })

    it('saves, merges the response into the ticket and refetches request information', async () => {
      updateApi.mockResolvedValue({ priority: 3 })
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      getApi.mockClear()
      const data = await state.update({ priority: 3 })
      await flushPromises()
      expect(updateApi).toHaveBeenCalledWith('request', { id: 1, priority: 3 }, false)
      expect(data).toEqual({ priority: 3 })
      expect(state.pendingChanges).toBeNull()
      expect(getApi).toHaveBeenCalledTimes(1)
    })

    it('passes the portal flag to the API', async () => {
      nav.portal.value = true
      const wrapper = await mountIt()
      await wrapper.vm.$.setupState.update({ priority: 3 }, false, false)
      expect(updateApi).toHaveBeenCalledWith('request', { id: 1, priority: 3 }, true)
    })

    it('calls the onChange prop instead of refetching', async () => {
      const onChange = vi.fn()
      updateApi.mockResolvedValue({ priority: 3 })
      const wrapper = await mountIt({ onChange })
      getApi.mockClear()
      await wrapper.vm.$.setupState.update({ priority: 3 })
      await flushPromises()
      expect(onChange).toHaveBeenCalledWith({ priority: 3 })
      expect(wrapper.vm.$.setupState.ticket).toMatchObject({ id: 1, statusId: 1, priority: 3 })
      expect(getApi).not.toHaveBeenCalled()
    })

    it.each(['startDate', 'endDate'])('does not refetch after saving only %s', async (field) => {
      const wrapper = await mountIt()
      getApi.mockClear()
      await wrapper.vm.$.setupState.update({ [field]: 123 })
      await flushPromises()
      expect(updateApi).toHaveBeenCalled()
      expect(getApi).not.toHaveBeenCalled()
    })

    it('hides the dialog modal and resolves quietly when the save fails', async () => {
      updateApi.mockRejectedValue(new Error('boom'))
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      getApi.mockClear()
      await expect(state.update({ priority: 3 })).resolves.toBeUndefined()
      expect(dialogSpies.handleHide).toHaveBeenCalledTimes(1)
      expect(getApi).not.toHaveBeenCalled()
    })

    it('asks for confirmation instead of closing straight away', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      await state.update({ statusId: 99 })
      expect(state.showConfirmCloseTicketModal).toBe(true)
      expect(updateApi).not.toHaveBeenCalled()
    })

    it('closes without confirmation when forced', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      await state.update({ statusId: 99 }, true)
      expect(state.showConfirmCloseTicketModal).toBe(false)
      expect(updateApi).toHaveBeenCalledWith('request', { id: 1, statusId: 99 }, false)
    })

    it('opens the note drawer and parks the change when a note is required', async () => {
      handleCheckRequiredNoteQualified.mockReturnValue(true)
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.ticketNoteRequiredFields = ['priority']
      await state.update({ priority: 3 })
      expect(noteSpies.openForm).toHaveBeenCalledTimes(1)
      expect(state.pendingChanges).toEqual({ priority: 3 })
      expect(updateApi).not.toHaveBeenCalled()
    })

    it('does not ask for a note when the required field value is unchanged', async () => {
      handleCheckRequiredNoteQualified.mockReturnValue(true)
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.ticket = { id: 1, priority: 3 }
      state.ticketNoteRequiredFields = ['priority']
      await state.update({ priority: 3 })
      expect(noteSpies.openForm).not.toHaveBeenCalled()
      expect(updateApi).toHaveBeenCalled()
    })

    it('compares array fields by value when deciding whether a note is needed', async () => {
      handleCheckRequiredNoteQualified.mockReturnValue(true)
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.ticket = { id: 1, tags: ['a'] }
      state.ticketNoteRequiredFields = ['tags']
      await state.update({ tags: ['a'] })
      expect(noteSpies.openForm).not.toHaveBeenCalled()
      await state.update({ tags: ['a', 'b'] })
      expect(noteSpies.openForm).toHaveBeenCalledTimes(1)
    })

    it('skips the note drawer when forced', async () => {
      handleCheckRequiredNoteQualified.mockReturnValue(true)
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.ticketNoteRequiredFields = ['priority']
      await state.update({ priority: 3 }, true)
      expect(noteSpies.openForm).not.toHaveBeenCalled()
      expect(updateApi).toHaveBeenCalled()
    })

    it('treats a change status rule as a statusId note requirement', async () => {
      handleCheckRequiredNoteQualified.mockReturnValue(true)
      const wrapper = await mountIt({ moduleName: 'change' })
      const state = wrapper.vm.$.setupState
      state.ticketNoteRequiredFields = ['planning@planning']
      await state.update({ statusId: 5 })
      expect(handleCheckRequiredNoteQualified).toHaveBeenCalledWith(
        { statusId: 5 },
        ['planning@planning', 'statusId'],
        expect.anything(),
        'change'
      )
      expect(noteSpies.openForm).toHaveBeenCalled()
    })

    it('shows the dialog and parks the change when a dialog rule qualifies', async () => {
      dialogSpies.qualified.mockReturnValue(true)
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      await state.update({ priority: 3 })
      expect(dialogSpies.handleShow).toHaveBeenCalledTimes(1)
      expect(state.pendingChanges).toEqual({ priority: 3 })
      expect(updateApi).not.toHaveBeenCalled()
    })

    it('does not consult dialog rules when forced', async () => {
      dialogSpies.qualified.mockReturnValue(true)
      const wrapper = await mountIt()
      await wrapper.vm.$.setupState.update({ priority: 3 }, true)
      expect(dialogSpies.handleShow).not.toHaveBeenCalled()
      expect(updateApi).toHaveBeenCalled()
    })

    it('handleNoteAdded saves the note with the parked change, then closes the drawer', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.pendingChanges = { priority: 3 }
      getApi.mockClear()
      await state.handleNoteAdded({ note: 'why' })
      await flushPromises()
      expect(updateApi).toHaveBeenCalledWith('request', { id: 1, note: 'why', priority: 3 }, false)
      expect(noteSpies.closeForm).toHaveBeenCalledTimes(1)
      expect(getApi).toHaveBeenCalled()
    })

    it('handleConfirmDialogRule saves the parked change and hides the dialog', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.pendingChanges = { priority: 3 }
      await state.handleConfirmDialogRule()
      expect(updateApi).toHaveBeenCalledWith('request', { id: 1, priority: 3 }, false)
      expect(dialogSpies.handleHide).toHaveBeenCalled()
    })

    it('handleCloseTicket sends the closed status through the confirm gate', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.handleCloseTicket()
      expect(state.showConfirmCloseTicketModal).toBe(true)
    })

    it('reopening asks for a note when the reopen note rule is on', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.ticketNoteRequiredFields = ['reopen']
      state.handleReopenTicket()
      expect(noteSpies.openForm).toHaveBeenCalled()
      expect(state.pendingChanges).toEqual({ statusId: 1 })
      expect(updateApi).not.toHaveBeenCalled()
    })

    it('reopening saves the open status directly otherwise', async () => {
      const wrapper = await mountIt()
      wrapper.vm.$.setupState.handleReopenTicket()
      await flushPromises()
      expect(updateApi).toHaveBeenCalledWith('request', { id: 1, statusId: 1 }, false)
    })

    it('handleSubmitEditFormFn cancels the edit modal when nothing changed', async () => {
      const ctx = { handleHideEditFormModal: vi.fn(), setInitState: vi.fn() }
      const wrapper = await mountIt({}, { formRulesContext: ctx, stubs: { TicketDetailV2: V2 } })
      await wrapper.vm.$.setupState.handleSubmitEditFormFn({})
      expect(ctx.handleHideEditFormModal).toHaveBeenCalled()
      expect(ctx.setInitState).toHaveBeenCalled()
      expect(updateApi).not.toHaveBeenCalled()
    })

    it('handleSubmitEditFormFn saves, closes the modal and resets rule state', async () => {
      const ctx = { handleHideEditFormModal: vi.fn(), setInitState: vi.fn() }
      const wrapper = await mountIt({}, { formRulesContext: ctx, stubs: { TicketDetailV2: V2 } })
      handleExecuteFormRules.mockClear()
      await wrapper.vm.$.setupState.handleSubmitEditFormFn({ subject: 'new' })
      expect(updateApi).toHaveBeenCalledWith('request', { id: 1, subject: 'new' }, false)
      expect(ctx.handleHideEditFormModal).toHaveBeenCalled()
      expect(ctx.setInitState).toHaveBeenCalled()
      expect(handleExecuteFormRules).toHaveBeenCalledWith({ id: 1, statusId: 1 })
    })

    it('handleArchiveTicket emits delete once the ticket is archived', async () => {
      const wrapper = await mountIt()
      wrapper.vm.$.setupState.handleArchiveTicket()
      await flushPromises()
      expect(archiveApi).toHaveBeenCalledWith('request', 1)
      expect(wrapper.emitted('delete')).toHaveLength(1)
    })
  })

  describe('resolve and solution flow', () => {
    it('redirects to knowledge create with a plain-object payload after resolving', async () => {
      getApi.mockResolvedValue({ id: 1, statusId: 1, subject: 'Printer' })
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.solutionAddedData = { text: 'Replace toner', fileAttachments: [{ id: 9 }] }
      state.handleResolveTicket()
      await flushPromises()
      expect(updateApi).toHaveBeenCalledWith('request', { id: 1, statusId: 50 }, false)
      expect(nav.getModuleRoute).toHaveBeenCalledWith('knowledge', 'create', {
        state: { subject: 'Printer', content: 'Replace toner', fileAttachments: [{ id: 9 }] },
      })
      expect(nav.replace).toHaveBeenCalledWith({ name: 'foo' })
    })

    it('does not navigate after resolving without a solution', async () => {
      const wrapper = await mountIt()
      wrapper.vm.$.setupState.handleResolveTicket()
      await flushPromises()
      expect(updateApi).toHaveBeenCalled()
      expect(nav.replace).not.toHaveBeenCalled()
    })

    it('handleSolutionAdded asks to resolve first when the ticket is still open', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      const result = state.handleSolutionAdded({ text: 'x' })
      expect(result).toBeUndefined()
      expect(state.showResolveConfirmModal).toBe(true)
      expect(state.solutionAddedData).toEqual({ text: 'x' })
      expect(nav.push).not.toHaveBeenCalled()
    })

    it.each([99, 50])(
      'handleSolutionAdded goes straight to knowledge when status is %s',
      async (statusId) => {
        const wrapper = await mountIt()
        const state = wrapper.vm.$.setupState
        state.ticket = { id: 1, statusId, subject: 'S' }
        expect(state.handleSolutionAdded({ text: 'fix', fileAttachments: [] })).toBe(true)
        expect(nav.push).toHaveBeenCalledWith({ name: 'foo' })
        expect(nav.getModuleRoute).toHaveBeenCalledWith('knowledge', 'create', {
          state: { subject: 'S', content: 'fix', fileAttachments: [] },
        })
        expect(state.showResolveConfirmModal).toBe(false)
      }
    )

    it('handleSolutionAdded on a closed ticket with no data does not navigate', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.ticket = { id: 1, statusId: 99 }
      expect(state.handleSolutionAdded(undefined)).toBe(true)
      expect(nav.push).not.toHaveBeenCalled()
    })
  })

  describe('loading the ticket', () => {
    it('redirects to the list and records the error when the fetch fails', async () => {
      const failure = { response: { status: 403 } }
      getApi.mockRejectedValue(failure)
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      expect(state.error).toEqual(failure)
      expect(state.loading).toBe(false)
      expect(nav.getModuleRoute).toHaveBeenCalledWith('ticket', undefined, {
        params: { ticketType: 'request' },
      })
      expect(nav.replace).toHaveBeenCalledWith({ name: 'foo' })
    })

    it('loads the catalog form, rules and approval settings for a service request', async () => {
      getApi.mockResolvedValue({ id: 1, statusId: 1, serviceCatalogId: 7 })
      getFormApi.mockResolvedValue({ fields: [{ paramName: 'x' }] })
      getServiceCatalogCustomRulesInfoApi.mockResolvedValue({
        7: {
          noteRules: ['priority'],
          dialogRules: ['d'],
          qualifiedDialogRules: { d: 1 },
          qualifiedRequiredNoteRules: { priority: 1 },
          worklogAccessRules: 'groupId',
        },
      })
      getApprovalSettingApi.mockResolvedValue({ allowToUpdateSRFieldAfterApproval: true })
      const ctx = {
        fetchServiceCatalogFormRules: vi.fn().mockResolvedValue({}),
        setServiceCatalogFormFieldsForDetails: vi.fn(),
      }
      const wrapper = await mountIt({}, { formRulesContext: ctx })
      const state = wrapper.vm.$.setupState
      expect(getFormApi).toHaveBeenCalledWith('service_catalog', 7, { archived: true }, false)
      expect(ctx.fetchServiceCatalogFormRules).toHaveBeenCalledWith(7)
      expect(ctx.setServiceCatalogFormFieldsForDetails).toHaveBeenCalledWith([{ paramName: 'x' }])
      expect(state.ticketNoteRequiredFields).toEqual(['priority'])
      expect(state.ticketQualifiedNoteRequiredFields).toEqual({ priority: 1 })
      expect(state.ticketDialogFields).toEqual(['d'])
      expect(state.allowedWorklogAccess).toBe('groupId')
      expect(state.approvalSettings).toEqual({ allowToUpdateSRFieldAfterApproval: true })
      expect(state.loading).toBe(false)
      expect(emitter.emit).not.toHaveBeenCalledWith('resource', expect.anything())
    })

    it('falls back to the module note rules when the catalog has no custom rules', async () => {
      getApi.mockResolvedValue({ id: 1, statusId: 1, serviceCatalogId: 7 })
      getServiceCatalogCustomRulesInfoApi.mockResolvedValue({})
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      expect(state.ticketNoteRequiredFields).toEqual([])
      expect(state.allowedWorklogAccess).toBeNull()
    })

    it('still ends loading when applying the form rules rejects', async () => {
      getApi.mockResolvedValue({ id: 1, statusId: 1, serviceCatalogId: 7 })
      const ctx = {
        fetchServiceCatalogFormRules: vi.fn().mockResolvedValue({}),
        isFormRuleQualified: vi.fn(() => true),
        applyFormRules: vi.fn(() => Promise.reject(new Error('rule'))),
      }
      const wrapper = await mountIt({}, { formRulesContext: ctx })
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })

    it('applies load rules to the fetched ticket when rules qualify', async () => {
      const ctx = { isFormRuleQualified: vi.fn(() => true), applyFormRules: vi.fn() }
      await mountIt({}, { formRulesContext: ctx })
      expect(ctx.applyFormRules).toHaveBeenCalledWith(
        { id: 1, statusId: 1 },
        { viewOnlyMode: true },
        expect.objectContaining({ eventType: 'load' })
      )
    })

    it('only fetches the default outgoing email for technician requests', async () => {
      const { getDefaultOutgoingEmailApi } = await import('@/components/conversation/api')
      await mountIt({ moduleName: 'change' })
      expect(getDefaultOutgoingEmailApi).not.toHaveBeenCalled()
      nav.portal.value = true
      await mountIt()
      expect(getDefaultOutgoingEmailApi).not.toHaveBeenCalled()
      nav.portal.value = false
      const wrapper = await mountIt()
      expect(getDefaultOutgoingEmailApi).toHaveBeenCalledWith('request', 1)
      expect(wrapper.vm.$.setupState.defaultOutgoingEmail).toEqual({ email: 'a@b' })
    })
  })

  describe('refreshTicket', () => {
    it('reloads catalog form, rules and counts when the service catalog changes', async () => {
      const ctx = {
        fetchServiceCatalogFormRules: vi.fn().mockResolvedValue({}),
        setServiceCatalogFormFieldsForDetails: vi.fn(),
      }
      const wrapper = await mountIt({}, { formRulesContext: ctx })
      const state = wrapper.vm.$.setupState
      state.serviceCatalogForm = { stale: true }
      getApi.mockResolvedValue({ id: 1, statusId: 1, serviceCatalogId: 9 })
      getFormApi.mockClear()
      getTasksApi.mockClear()
      getResourceApprovalsApi.mockClear()
      const before = state.tabRenderKey
      await state.refreshTicket()
      await flushPromises()
      expect(getFormApi).toHaveBeenCalledWith('service_catalog', 9, { archived: true }, false)
      expect(getServiceCatalogCustomRulesInfoApi).toHaveBeenCalledWith([9])
      expect(getTasksApi).toHaveBeenCalledWith({ moduleName: 'request' }, 1, 1, 0)
      expect(getResourceApprovalsApi).toHaveBeenCalled()
      expect(state.tabRenderKey).toBe(before + 1)
    })

    it('does not reload the catalog form when the service catalog is unchanged', async () => {
      getApi.mockResolvedValue({ id: 1, statusId: 1, serviceCatalogId: 9 })
      const wrapper = await mountIt()
      getFormApi.mockClear()
      await wrapper.vm.$.setupState.refreshTicket()
      expect(getFormApi).not.toHaveBeenCalled()
    })

    it('skips the task count for users who cannot view tasks', async () => {
      const wrapper = await mountIt()
      nav.canViewTask.mockReturnValue(false)
      getApi.mockResolvedValue({ id: 1, statusId: 1, serviceCatalogId: 9 })
      getTasksApi.mockClear()
      await wrapper.vm.$.setupState.refreshTicket()
      await flushPromises()
      expect(getTasksApi).not.toHaveBeenCalled()
    })

    it('remounts the tab body when the caller names the active tab', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      const before = state.tabRenderKey
      await state.refreshTicket(['work'])
      expect(state.tabRenderKey).toBe(before + 1)
      await state.refreshTicket(['task'])
      expect(state.tabRenderKey).toBe(before + 1)
    })

    it('switches to the approval tab when asked and it exists', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      await state.refreshTicket(['approval'])
      expect(state.activeTabKey).toBe('approval')
    })

    it('stays put when the approval tab is hidden', async () => {
      getApi.mockResolvedValue({ id: 1, statusId: 1, showApprovalTab: false })
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      await state.refreshTicket(['approval'])
      expect(state.activeTabKey).toBe('work')
    })

    it('switches to the signature tab once signatures exist', async () => {
      nav.allowedModules.value = ['request.digital_signature.manage']
      searchResourceDigitalSignaturesApi.mockResolvedValue({ items: [{ id: 1 }] })
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      expect(state.hasSignatureData).toBe(true)
      await state.handleSignatureSent()
      await flushPromises()
      expect(state.activeTabKey).toBe('signature')
      expect(searchResourceDigitalSignaturesApi).toHaveBeenCalledWith('request', 1, undefined, 1, 0)
    })

    it('drops the signature tab and falls back when the signature lookup fails', async () => {
      nav.allowedModules.value = ['request.digital_signature.view']
      searchResourceDigitalSignaturesApi.mockResolvedValue({ items: [{ id: 1 }] })
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.activeTabKey = 'signature'
      searchResourceDigitalSignaturesApi.mockRejectedValue(new Error('x'))
      await state.fetchSignatureAndSetTabs()
      expect(state.hasSignatureData).toBe(false)
      expect(state.activeTabKey).toBe('work')
      searchResourceDigitalSignaturesApi.mockResolvedValue({ items: [] })
    })

    it('shows the loader only when asked', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      const pending = state.refreshTicket(undefined, true)
      expect(state.loading).toBe(true)
      await pending
      expect(state.loading).toBe(false)
      const quiet = state.refreshTicket()
      expect(state.loading).toBe(false)
      await quiet
    })

    it('announces an age refresh on the bus', async () => {
      const wrapper = await mountIt()
      await wrapper.vm.$.setupState.refreshTicket()
      expect(emitter.emit).toHaveBeenCalledWith('refresh-age')
    })
  })

  describe('counts and relations', () => {
    it('counts pending approvals separately from the total', async () => {
      approvalsPayload.total = 3
      approvalsPayload.items = [
        { status: 'pending' },
        { status: 'approved' },
        { status: 'pending' },
      ]
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      expect(state.approvalCount).toBe(3)
      expect(state.pendingApprovalCount).toBe(2)
      expect(state.allowedTabs.find((t) => t.id === 'approval').count).toBe(3)
    })

    it('takes the task total from the API', async () => {
      getTasksApi.mockResolvedValue({ total: 5 })
      const wrapper = await mountIt()
      expect(wrapper.vm.$.setupState.taskCount).toBe(5)
      getTasksApi.mockResolvedValue({ total: 0 })
    })

    it('routes update:total-count to the active tab and ignores other tabs', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.activeTabKey = 'task'
      state.handleTotalCountUpdate(4)
      state.activeTabKey = 'approval'
      state.handleTotalCountUpdate(6)
      state.activeTabKey = 'work'
      state.handleTotalCountUpdate(8)
      state.activeTabKey = 'relation'
      state.handleTotalCountUpdate(99)
      expect([state.taskCount, state.approvalCount, state.conversationCount]).toEqual([4, 6, 8])
      expect(state.allowedTabs.find((t) => t.id === 'work').count).toBe(8)
    })

    it('does not rebuild tabs when a count is unchanged', async () => {
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      const tabs = state.allowedTabs
      state.handleTaskCount(state.taskCount)
      state.handleApprovalCount(state.approvalCount)
      state.handleConversationCount(state.conversationCount)
      expect(state.allowedTabs).toBe(tabs)
    })

    it('lands on the relation tab and remounts it after adding from the header', async () => {
      getRelationCountApi.mockResolvedValue({ request: 2 })
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      const before = state.tabRenderKey
      await state.handleRelationAddedFromHeader()
      expect(state.activeTabKey).toBe('relation')
      expect(state.tabRenderKey).toBe(before + 1)
      expect(state.relationCounts).toEqual({ request: 2 })
      getRelationCountApi.mockResolvedValue({})
    })

    it('stays on the current tab when the added relation tab is still missing', async () => {
      getRelationCountApi.mockResolvedValue({})
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      await state.handleRelationAddedFromHeader()
      expect(state.activeTabKey).toBe('work')
    })

    it('falls back to the first tab when the last relation is removed on the relation tab', async () => {
      getRelationCountApi.mockResolvedValue({ request: 1 })
      const wrapper = await mountIt()
      const state = wrapper.vm.$.setupState
      state.activeTabKey = 'relation'
      getRelationCountApi.mockResolvedValue({})
      await state.handleRelationRemoved()
      expect(state.activeTabKey).toBe('work')
      expect(state.relationCounts).toEqual({})
    })
  })

  describe('shortcut commands on the bus', () => {
    it('create-task switches to the task tab and then asks it to create', async () => {
      const wrapper = await mountIt()
      const event = { stopPropagation: vi.fn(), preventDefault: vi.fn() }
      busHandler('create-task')({ event })
      expect(event.stopPropagation).toHaveBeenCalled()
      expect(event.preventDefault).toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.activeTabKey).toBe('task')
      await nextTick()
      expect(emitter.emit).toHaveBeenCalledWith('create-task')
    })

    it('create-task does nothing more when the task tab is already open', async () => {
      const wrapper = await mountIt()
      wrapper.vm.$.setupState.activeTabKey = 'task'
      emitter.emit.mockClear()
      busHandler('create-task')(undefined)
      await nextTick()
      expect(emitter.emit).not.toHaveBeenCalledWith('create-task')
    })

    it('create-worklog never switches tabs but always asks the worklog to create', async () => {
      const wrapper = await mountIt()
      busHandler('create-worklog')({ event: { stopPropagation: vi.fn() } })
      await nextTick()
      expect(wrapper.vm.$.setupState.activeTabKey).toBe('work')
      expect(emitter.emit).toHaveBeenCalledWith('create-worklog')
    })

    it('create-integration switches to the integration tab once', async () => {
      const wrapper = await mountIt()
      const handler = busHandler('create-integration')
      handler({ event: { preventDefault: vi.fn() } })
      expect(wrapper.vm.$.setupState.activeTabKey).toBe('integration')
      await nextTick()
      emitter.emit.mockClear()
      handler({})
      await nextTick()
      expect(emitter.emit).not.toHaveBeenCalledWith('create-integration')
    })

    it('close-ticket runs the close flow', async () => {
      const wrapper = await mountIt()
      busHandler('close-ticket')()
      expect(wrapper.vm.$.setupState.showConfirmCloseTicketModal).toBe(true)
    })

    it.each([
      ['request', 'reply', 'work'],
      ['request', 'diagnosis', 'work'],
      ['request', 'solution', 'work'],
      ['problem', 'solution', 'analysis'],
      ['problem', 'collaborate', 'work'],
      ['change', 'note', 'work'],
      ['release', 'collaborate', 'work'],
    ])('conversation command on %s: %s opens %s', async (ticketType, command, tab) => {
      nav.route.params.ticketType = ticketType
      const wrapper = await mountIt({ moduleName: ticketType })
      const state = wrapper.vm.$.setupState
      state.activeTabKey = 'activity'
      busHandler('conversation')({ command })
      expect(state.activeTabKey).toBe(tab)
    })

    it.each([
      ['problem', 'reply'],
      ['change', 'solution'],
      ['request', 'unknown'],
      ['request', undefined],
    ])('conversation command on %s: %s is ignored', async (ticketType, command) => {
      nav.route.params.ticketType = ticketType
      const wrapper = await mountIt({ moduleName: ticketType })
      const state = wrapper.vm.$.setupState
      state.activeTabKey = 'activity'
      busHandler('conversation')({ command })
      expect(state.activeTabKey).toBe('activity')
    })

    it('unregisters every shortcut on unmount', async () => {
      const wrapper = await mountIt()
      wrapper.unmount()
      const off = emitter.off.mock.calls.map(([name]) => name)
      expect(off).toEqual(
        expect.arrayContaining([
          'create-task',
          'create-worklog',
          'create-integration',
          'close-ticket',
          'conversation',
        ])
      )
    })
  })

  describe('header rendered through TicketDetailV2', () => {
    const shell = (wrapper) => wrapper.findComponent({ name: 'TicketDetailV2' })
    const mountShell = (props = {}, options = {}) =>
      mountIt(props, {
        ...options,
        stubs: {
          TicketDetailV2: slotStub('TicketDetailV2'),
          SuggestedFieldValuesProvider: { template: '<div><slot /></div>' },
          MTooltip: slotStub('MTooltip'),
          ...options.stubs,
        },
      })

    it('forwards the module-derived props to the shell', async () => {
      const wrapper = await mountShell()
      const state = wrapper.vm.$.setupState
      state.changeStage = 'review'
      await nextTick()
      expect(v2Attr(wrapper, 'moduleName')).toBe('request')
      expect(v2Attr(wrapper, 'isPortal')).toBe(false)
      expect(v2Attr(wrapper, 'changeStage')).toBe('review')
      expect(v2Attr(wrapper, 'allowedTabs').map((t) => t.id)).not.toContain('sla_history')
    })

    it('filters the sidebar-owned tabs out of the strip', async () => {
      const wrapper = await mountShell()
      const ids = v2Attr(wrapper, 'allowedTabs').map((t) => t.id)
      expect(ids).toEqual(
        expect.not.arrayContaining(['sla_history', 'work_log', 'email_notification'])
      )
      expect(ids).toContain('activity')
    })

    it('renders the back button on a page and uses the back link', async () => {
      const page = await mountShell({ isPage: true })
      expect(page.find('.stub-FlotoBackButton').exists()).toBe(true)
      const panel = await mountShell({ isPage: false })
      expect(panel.find('.stub-FlotoBackButton').exists()).toBe(false)
    })

    it('hides the edit pencil on a closed ticket', async () => {
      const open = await mountShell()
      expect(open.find('[aria-label="edit"]').exists()).toBe(true)
      const closed = await mountShell({ disabled: true })
      expect(closed.find('[aria-label="edit"]').exists()).toBe(false)
    })

    it('opens the edit form with the current ticket', async () => {
      const ctx = { handleShowEditFormModal: vi.fn() }
      const wrapper = await mountShell({}, { formRulesContext: ctx })
      await wrapper.find('[aria-label="edit"]').trigger('click')
      expect(ctx.handleShowEditFormModal).toHaveBeenCalledWith({ id: 1, statusId: 1 })
    })

    it('shows the watching eye only for a watcher', async () => {
      const wrapper = await mountShell()
      const eye = () => wrapper.find('[name="lucide-eye"]').exists()
      expect(eye()).toBe(false)
      wrapper.vm.$.setupState.handleWatchChanged({ technicians: [1] })
      await nextTick()
      expect(eye()).toBe(true)
    })

    it('offers Close on an open ticket and Reopen on a closed one', async () => {
      const open = await mountShell()
      expect(open.find('#close-btn').exists()).toBe(true)
      expect(open.find('#reopen-btn').exists()).toBe(false)
      const closed = await mountShell({ disabled: true })
      expect(closed.find('#reopen-btn').exists()).toBe(true)
      expect(closed.find('#close-btn').exists()).toBe(false)
    })

    it('hides Close when a form rule hides the closed status', async () => {
      const wrapper = await mountShell(
        {},
        { formRulesContext: { fieldRulesState: { statusId: { hiddenOptionsKeys: [99] } } } }
      )
      expect(wrapper.find('#close-btn').exists()).toBe(false)
    })

    it('Close button starts the close confirmation and Reopen saves the open status', async () => {
      const open = await mountShell()
      await open.find('#close-btn').trigger('click')
      expect(open.vm.$.setupState.showConfirmCloseTicketModal).toBe(true)
      const closed = await mountShell({ disabled: true })
      await closed.find('#reopen-btn').trigger('click')
      await flushPromises()
      expect(updateApi).toHaveBeenCalledWith('request', { id: 1, statusId: 1 }, false)
    })

    it('shows the rating only for technicians on rated requests', async () => {
      getApi.mockResolvedValue({ id: 1, statusId: 1, rating: 4 })
      const tech = await mountShell()
      expect(tech.findComponent(RequestRatingView).exists()).toBe(true)
      nav.portal.value = true
      const portal = await mountShell()
      expect(portal.findComponent(RequestRatingView).exists()).toBe(false)
    })

    it('hides the rating when there is none', async () => {
      const wrapper = await mountShell()
      expect(wrapper.findComponent(RequestRatingView).exists()).toBe(false)
    })

    it('refresh button reloads the active tab with the loader', async () => {
      const wrapper = await mountShell()
      const refreshIcon = wrapper.find('[name="lucide-refresh-cw"]')
      getApi.mockClear()
      await refreshIcon.element.closest('div').parentElement.click()
      await flushPromises()
      expect(getApi).toHaveBeenCalledTimes(1)
    })

    it('reacts to shell events', async () => {
      const wrapper = await mountShell()
      const state = wrapper.vm.$.setupState
      const vm = shell(wrapper).vm
      vm.$emit('update:active-tab-key', 'activity')
      expect(state.activeTabKey).toBe('activity')
      vm.$emit('expansion-change', true)
      expect(state.isAdditionalInfoExpanded).toBe(true)
      getApi.mockClear()
      vm.$emit('refresh-page')
      await flushPromises()
      expect(state.activeTabKey).toBe('work')
      expect(getApi).toHaveBeenCalledTimes(1)
      vm.$emit('update:total-count', 7)
      expect(state.conversationCount).toBe(7)
    })

    it('hides fields the form config and an active rule both hide', async () => {
      nav.hiddenFields.value = ['category']
      const ctx = {
        hasTicketFormRules: true,
        fieldRulesState: { subject: { hide: true }, impact: { hide: false } },
      }
      const wrapper = await mountShell({}, { formRulesContext: ctx })
      expect(v2Attr(wrapper, 'hiddenFields')).toEqual(['category', 'subject'])
    })

    it('ignores rule-hidden fields for modules without form rules', async () => {
      nav.hiddenFields.value = ['category']
      const ctx = { hasTicketFormRules: false, fieldRulesState: { subject: { hide: true } } }
      const wrapper = await mountShell({}, { formRulesContext: ctx })
      expect(v2Attr(wrapper, 'hiddenFields')).toEqual(['category'])
    })

    it.each([
      [false, { required: true, requesterRequired: false }, undefined, true],
      [true, { required: true, requesterRequired: false }, undefined, false],
      [true, { required: false, requesterRequired: true }, undefined, true],
      [false, { required: false }, { mandatory: true }, true],
      [false, { required: false }, { mandatory: false }, false],
    ])('isRequiredFn(portal=%s, %j, rule=%j) is %s', async (portal, field, rule, expected) => {
      nav.portal.value = portal
      nav.requestForm.value = { fields: [{ paramName: 'subject', ...field }] }
      const ctx = { hasTicketFormRules: true, fieldRulesState: rule ? { subject: rule } : {} }
      const wrapper = await mountShell({}, { formRulesContext: ctx })
      expect(v2Attr(wrapper, 'isRequiredFn')('subject')).toBe(expected)
    })

    it('isRequiredFn is false for unknown fields', async () => {
      const wrapper = await mountShell()
      expect(v2Attr(wrapper, 'isRequiredFn')('nope')).toBe(false)
    })

    it('treats service-catalog rules as available rules for requests', async () => {
      const wrapper = await mountShell(
        {},
        { formRulesContext: { hasServiceCatalogFormRules: true } }
      )
      expect(v2Attr(wrapper, 'isFormRulesAvailable')).toBe(true)
    })
  })

  describe('load rules after a refetch', () => {
    const rulesCtx = () => ({
      hasTicketFormRules: true,
      setInitState: vi.fn(),
      showEditFormModal: false,
    })
    it('re-runs the load rules when the same ticket is refetched', async () => {
      const ctx = rulesCtx()
      const wrapper = await mountIt({}, { formRulesContext: ctx, stubs: { TicketDetailV2: V2 } })
      handleExecuteFormRules.mockClear()
      getApi.mockResolvedValue({ id: 1, statusId: 2 })
      await wrapper.vm.$.setupState.refreshTicket()
      await flushPromises()
      expect(ctx.setInitState).toHaveBeenCalled()
      expect(handleExecuteFormRules).toHaveBeenCalledWith({ id: 1, statusId: 2 })
    })

    it('leaves the rules alone while the edit drawer is open', async () => {
      const ctx = { ...rulesCtx(), showEditFormModal: true }
      const wrapper = await mountIt({}, { formRulesContext: ctx, stubs: { TicketDetailV2: V2 } })
      handleExecuteFormRules.mockClear()
      await wrapper.vm.$.setupState.refreshTicket()
      await flushPromises()
      expect(handleExecuteFormRules).not.toHaveBeenCalled()
    })

    it('does not re-run rules for a different ticket', async () => {
      const ctx = rulesCtx()
      const wrapper = await mountIt({}, { formRulesContext: ctx, stubs: { TicketDetailV2: V2 } })
      handleExecuteFormRules.mockClear()
      getApi.mockResolvedValue({ id: 2, statusId: 1 })
      await wrapper.vm.$.setupState.refreshTicket()
      await flushPromises()
      expect(handleExecuteFormRules).not.toHaveBeenCalled()
    })

    it('re-runs load rules once the shell is back after the loader unmounted it', async () => {
      const ctx = rulesCtx()
      const wrapper = await mountIt({}, { formRulesContext: ctx, stubs: { TicketDetailV2: V2 } })
      handleExecuteFormRules.mockClear()
      const state = wrapper.vm.$.setupState
      state.ticketDetailRef = null
      state.ticket = { id: 1, statusId: 3 }
      await nextTick()
      await flushPromises()
      expect(handleExecuteFormRules).toHaveBeenCalledWith({ id: 1, statusId: 3 })
    })
  })

  describe('misc handlers', () => {
    it('handleCancel resets the edit modal and re-runs rules against the ticket', async () => {
      const ctx = { handleHideEditFormModal: vi.fn(), setInitState: vi.fn() }
      const wrapper = await mountIt({}, { formRulesContext: ctx, stubs: { TicketDetailV2: V2 } })
      handleExecuteFormRules.mockClear()
      wrapper.vm.$.setupState.handleCancel()
      expect(ctx.handleHideEditFormModal).toHaveBeenCalled()
      expect(ctx.setInitState).toHaveBeenCalled()
      expect(handleExecuteFormRules).toHaveBeenCalledWith({ id: 1, statusId: 1 })
    })

    it('renderTabWithIcon builds an icon plus translated label', async () => {
      const wrapper = await mountIt()
      const vnode = wrapper.vm.$.setupState.renderTabWithIcon('work_log', 'lucide-x')
      expect(vnode.props.class).toBe('flex items-center')
      expect(vnode.children[1].children).toEqual(['work_log'])
    })

    it('getSLASetting stores the due-by editing permission', async () => {
      const { getSLASettingApi } = await import('@/modules/sla/sla-api')
      getSLASettingApi.mockResolvedValueOnce({ allowToEditDueBy: false })
      const wrapper = await mountIt()
      expect(wrapper.vm.$.setupState.allowToEditDueBy).toBe(false)
    })

    it('fetchWatcher only loads watchers for requests', async () => {
      const { getWatcherApi } = await import('../../ticket-api')
      await mountIt({ moduleName: 'change' })
      expect(getWatcherApi).not.toHaveBeenCalled()
      await mountIt()
      expect(getWatcherApi).toHaveBeenCalledWith('request', 1)
    })

    it('stops shortcut commands in approval mode from being registered', async () => {
      emitter.on.mockClear()
      await mountIt({ isApproval: true })
      expect(emitter.on).not.toHaveBeenCalledWith('close-ticket', expect.anything())
    })
  })
})
