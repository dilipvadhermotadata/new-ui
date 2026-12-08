import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// vue-router mock
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 42 }, query: {} }),
  useRouter: () => ({ replace: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => '/list') }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['asset', 'cmdb'] } }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: { id: 1 } }, isPortalLogin: { value: true } }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    requestFields: () => [],
    getPortalFields: () => [],
    forms: { value: { request: { form: { fields: [] } } } },
  }),
  useFormMethods: () => ({ fetchForm: vi.fn() }),
}))

vi.mock('@/state/status', () => ({
  useStatusComputed: () => ({}),
  useStatusMethods: () => ({
    findStatus: vi.fn((mod, sysName) => ({
      id: sysName === 'closed' ? 10 : sysName === 'open' ? 1 : 5,
    })),
  }),
}))

vi.mock('@/state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({
    allowRequesterToSubmitFeedback: { value: false },
    allowToReopenClosedReq: { value: true },
    allowToReopenResolvedReq: { value: true },
    closedGraceTimeType: { value: 'unlimited' },
    resolvedGraceTimeType: { value: 'unlimited' },
    closedGraceTime: { value: 7 },
    resolvedGraceTime: { value: 7 },
    allowRequesterToAccestTicketApprovalTab: { value: false },
    allowRequesterToAccestTicketSignatureTab: { value: false },
    allowRequesterToViewAuditTrail: { value: false },
    allowToLinkAsset: { value: true },
    allowToLinkOthersAsset: { value: false },
    allowToLinkCi: { value: true },
    allowToLinkOthersCi: { value: false },
    mandateCommentToReopenRequest: { value: false },
  }),
  useSupportPortalConfigMethods: () => ({}),
}))

vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({}),
}))

vi.mock('@/modules/ticket/ticket-api', () => ({
  getApi: vi.fn().mockResolvedValue({ id: 42, statusId: 5, requesterId: 1 }),
  updateApi: vi.fn().mockResolvedValue({ id: 42, statusId: 5 }),
  getMergedRequestApi: vi.fn().mockResolvedValue({ id: 42, statusId: 5 }),
}))

vi.mock('@/modules/users/users-api', () => ({
  getGlobalUserApi: vi.fn().mockResolvedValue({ id: 1, name: 'Req' }),
}))

vi.mock('@/modules/service-catalog/service-catalog-api', () => ({
  getServiceCatalogApi: vi.fn().mockResolvedValue({
    allowRequesterToLinkMyAsset: true,
    allowToLinkOthersAsset: true,
    allowRequesterToLinkMyCi: true,
    allowToLinkOthersCi: true,
  }),
}))

vi.mock('../../support-portal-api', () => ({
  getFeedbackSettings: vi
    .fn()
    .mockResolvedValue({ sendOnClosed: true, sendOnResolved: true, allowOnlyOneFeedback: false }),
  getLatestFeedback: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn((fields) => fields),
}))

vi.mock('@/data/form-rules', () => ({
  executionTypeMap: { create_and_edit: 'create_and_edit', edit: 'edit' },
  userTypeMap: { all: 'all', requester: 'requester', logged_in_user: 'logged_in_user' },
  eventTypeMap: { load: 'load', change: 'change' },
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    ASSET: 'asset',
    CMDB: 'cmdb',
  },
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    ASSET: 'asset',
    CMDB: 'cmdb',
  },
}))

vi.mock('@/utils/get-icon', () => ({ getIcon: vi.fn(() => 'icon-stub') }))

vi.mock('@/filters/datetime', () => ({ default: vi.fn(() => '2024-01-01') }))
vi.mock('@/filters/timeago', () => ({ default: vi.fn(() => '1d ago') }))

vi.mock('@/components/ai-chatbot', () => ({
  usePageContext: () => ({
    setPageContext: vi.fn(),
    clearPageContext: vi.fn(),
    setRouteContext: vi.fn(),
  }),
}))

// Component stubs
vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  default: {
    name: 'ConversationContainer',
    props: ['isDeletable', 'allowedTypes', 'canCreate', 'moduleName'],
    template: '<div />',
  },
}))
vi.mock('@/modules/ticket/components/confirm-close-modal.vue', () => ({
  default: { name: 'ConfirmCloseModal', template: '<div />' },
}))
vi.mock('@/modules/ticket/components/request-rating-view.vue', () => ({
  default: { name: 'RequestRatingView', template: '<div />' },
}))
vi.mock('@/modules/ticket/components/request-information-tab.vue', () => ({
  default: { name: 'RequestInformationTab', template: '<div />' },
}))
vi.mock('@/components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div />' },
}))
vi.mock('../../components/linked-asset-tab/relation-container.vue', () => ({
  default: { name: 'LinkedAssetTab', template: '<div />' },
}))
vi.mock('../../components/feedback-form-drawer.vue', () => ({
  default: { name: 'FeedbackFormDrawer', template: '<div />' },
}))
vi.mock('@/modules/ticket/components/ticket-form-edit-modal.vue', () => ({
  default: { name: 'TicketFormEditModal', template: '<div />' },
}))
vi.mock('@/components/approval/approval-container.vue', () => ({
  default: { name: 'ApprovalContainer', template: '<div />' },
}))
vi.mock('@/components/providers/suggested-field-value-provider.vue', () => ({
  default: { name: 'SuggestedFieldValuesProvider', template: '<div />' },
}))
vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: { name: 'NoteRules', template: '<div />' },
}))
vi.mock('@/components/conversation/insert-knowledge.vue', () => ({
  default: { name: 'InsertKnowledge', template: '<div />' },
}))
vi.mock('../../components/action-menu.vue', () => ({
  default: { name: 'ActionMenu', template: '<div />' },
}))

import RequestDetail from '../request-detail.vue'

const formRulesContextDefault = {
  fieldRulesState: {},
  hasTicketFormRules: false,
  hasServiceCatalogFormRules: false,
  isFormRuleQualified: vi.fn(() => false),
  applyFormRules: vi.fn(),
  executeFormRules: vi.fn(),
  fetchServiceCatalogFormRules: vi.fn(),
  handleShowEditFormModal: vi.fn(),
  handleHideEditFormModal: vi.fn(),
  setInitState: vi.fn(),
}

const mountDetail = (options = {}) =>
  shallowMount(RequestDetail, {
    global: {
      provide: {
        formRulesContext: { ...formRulesContextDefault, ...(options.formRulesContext || {}) },
      },
    },
    ...options,
  })

const skeletonProps = (loader) =>
  loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps

describe('RequestDetail (support-portal)', () => {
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
      navigation: false,
    })
  })

  it('hasAssetModule true when asset in availableModules', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.hasAssetModule).toBe(true)
  })

  it('hasCmdbModule true when cmdb in availableModules', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.hasCmdbModule).toBe(true)
  })

  it('canReopen false when ticket is not closed/resolved', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.canReopen).toBe(false)
  })

  it('canReopen true when closed and unlimited grace', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.resource = { statusId: 10, closedAt: Date.now() }
    expect(state.canReopen).toBe(true)
  })

  it('disabled true when statusId equals closeStatusId', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.resource = { statusId: 10 }
    expect(state.disabled).toBe(true)
  })

  it('isTicketClosed reflects statusId match', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.resource = { statusId: 10 }
    expect(state.isTicketClosed).toBe(true)
  })

  it('isTicketResolved reflects statusId match', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.resource = { statusId: 5 }
    expect(state.isTicketResolved).toBe(true)
  })

  it('closeStatusId returns id for closed', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.closeStatusId).toBe(10)
  })

  it('openStatusId returns id for open', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.openStatusId).toBe(1)
  })

  it('resolvedStatusId returns id for resolved', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.resolvedStatusId).toBe(5)
  })

  it('isFeedbackAllowed false by default', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.isFeedbackAllowed).toBe(false)
  })

  it('isParentRequest undefined when no query', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.isParentRequest).toBeFalsy()
  })

  it('allowedSidebarFields excludes fileAttachments', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.allowedSidebarFields).not.toContain('fileAttachments')
  })

  it('allowedSystemFields excludes requester and subject', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.allowedSystemFields).not.toContain('requester')
    expect(wrapper.vm.$.setupState.allowedSystemFields).not.toContain('subject')
  })

  it('hiddenFields empty array when no form rules', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.hiddenFields).toEqual([])
  })

  it('isFormRulesAvailable false when no ticket/service catalog rules', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.isFormRulesAvailable).toBe(false)
  })

  it('isFormRulesAvailable true when hasTicketFormRules', () => {
    const wrapper = mountDetail({ formRulesContext: { hasTicketFormRules: true } })
    expect(wrapper.vm.$.setupState.isFormRulesAvailable).toBe(true)
  })

  it('formRulesUserTypeFilter returns array of types', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.formRulesUserTypeFilter).toEqual([
      'all',
      'requester',
      'logged_in_user',
    ])
  })

  it('isLinkAssetTabAllowed false by default', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.isLinkAssetTabAllowed).toBe(false)
  })

  it('isLinkAssetTabAllowed true for incident with allowToLinkAsset', () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.resource = { requestType: 'incident', requesterId: 1 }
    expect(wrapper.vm.$.setupState.isLinkAssetTabAllowed).toBe(true)
  })

  it('isLinkCiTabAllowed false by default', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.isLinkCiTabAllowed).toBe(false)
  })

  it('isLinkCiTabAllowed true for incident with allowToLinkCi', () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.resource = { requestType: 'incident', requesterId: 1 }
    expect(wrapper.vm.$.setupState.isLinkCiTabAllowed).toBe(true)
  })

  it('showFeedbackButton false when not feedback allowed', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.showFeedbackButton).toBe(false)
  })

  it('isLinkAssetTabDisabled mirrors disabled', () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.resource = { statusId: 10 }
    expect(wrapper.vm.$.setupState.isLinkAssetTabDisabled).toBe(true)
  })

  it('isLinkCiTabDisabled mirrors disabled', () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.resource = { statusId: 10 }
    expect(wrapper.vm.$.setupState.isLinkCiTabDisabled).toBe(true)
  })

  it('singleFieldRulesStateFn returns empty for no paramName', () => {
    const wrapper = mountDetail()
    expect(wrapper.vm.$.setupState.singleFieldRulesStateFn()).toEqual({})
  })

  it('singleFieldRulesStateFn returns rule state for portal login', () => {
    const wrapper = mountDetail()
    expect(typeof wrapper.vm.$.setupState.singleFieldRulesStateFn('linkAssetIds')).toBe('object')
  })

  it('handleUpdate with empty change returns Promise', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    const r = state.handleUpdate({})
    expect(r).toBeInstanceOf(Promise)
    await r
  })

  it('handleUpdate calls updateApi when has change', async () => {
    const api = await import('@/modules/ticket/ticket-api')
    vi.clearAllMocks()
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.resource = { id: 5 }
    await state.handleUpdate({ priority: 'high' }, true, false)
    expect(api.updateApi).toHaveBeenCalled()
  })

  it('handleUpdate triggers confirm close when statusId is close', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.resource = { id: 5 }
    await state.handleUpdate({ statusId: 10 })
    expect(state.showConfirmCloseTicketModal).toBe(true)
  })

  it('handleReopenTicket calls handleUpdate with openStatusId', async () => {
    const api = await import('@/modules/ticket/ticket-api')
    vi.clearAllMocks()
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.resource = { id: 5 }
    state.handleReopenTicket()
    await new Promise((r) => setTimeout(r, 10))
    expect(api.updateApi).toHaveBeenCalled()
  })

  it('handleCloseTicket calls handleUpdate with closeStatusId', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.resource = { id: 5 }
    state.handleCloseTicket()
    expect(state.showConfirmCloseTicketModal).toBe(true)
  })

  it('handleFeedbackDrawer resets state', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.isFeedbackDrawerOpen = true
    state.handleFeedbackDrawer()
    expect(state.isFeedbackDrawerOpen).toBe(false)
    expect(state.activeTabKey).toBe('work')
  })

  it('handleEditSubject calls showEditFormModal', () => {
    const fn = vi.fn()
    const wrapper = mountDetail({ formRulesContext: { handleShowEditFormModal: fn } })
    const state = wrapper.vm.$.setupState
    state.resource = { id: 5 }
    state.handleEditSubject()
    expect(fn).toHaveBeenCalled()
  })

  // The sidebar's expand icon reaches the page as edit-request-info-tab and
  // must open the same edit as the pencil.
  it('opens the edit from the sidebar expand icon too', async () => {
    const fn = vi.fn()
    const slot = { template: '<div><slot /></div>' }
    const wrapper = mountDetail({
      formRulesContext: { handleShowEditFormModal: fn },
      global: {
        provide: { formRulesContext: { ...formRulesContextDefault, handleShowEditFormModal: fn } },
        stubs: { FlotoContentLoader: slot, SuggestedFieldValuesProvider: slot },
      },
    })
    wrapper.vm.$.setupState.resource = { id: 5 }
    await wrapper.vm.$nextTick()
    wrapper.findComponent({ name: 'DetailV2' }).vm.$emit('edit-request-info-tab')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith(wrapper.vm.$.setupState.resource)
  })

  it('handleCancel calls hide modal', () => {
    const hide = vi.fn()
    const setInit = vi.fn()
    const wrapper = mountDetail({
      formRulesContext: { handleHideEditFormModal: hide, setInitState: setInit },
    })
    wrapper.vm.$.setupState.handleCancel()
    expect(hide).toHaveBeenCalled()
    expect(setInit).toHaveBeenCalled()
  })

  it('isRequiredFn returns boolean', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    expect(typeof state.isRequiredFn('subject')).toBe('boolean')
  })

  it('fetchLatestFeedback calls api', async () => {
    const api = await import('../../support-portal-api')
    vi.clearAllMocks()
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.resource = { id: 5 }
    await state.fetchLatestFeedback(10, 0)
    expect(api.getLatestFeedback).toHaveBeenCalled()
  })

  it('setTabs builds tabs list', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.setTabs()
    await new Promise((r) => setTimeout(r, 550))
    expect(Array.isArray(state.allowedTabs)).toBe(true)
    expect(state.allowedTabs[0].id).toBe('work')
  })

  describe('tabs hidden by form rules', () => {
    const tabs = [{ id: 'work' }, { id: 'approval' }, { id: 'activity' }]

    it('drops hidden tabs and moves off the active one', async () => {
      const wrapper = mountDetail({
        formRulesContext: {
          hasTicketFormRules: true,
          fieldRulesState: { work: { hide: true }, activity: { hide: true } },
        },
      })
      const state = wrapper.vm.$.setupState
      state.allowedTabs = tabs
      await wrapper.vm.$nextTick()
      expect(state.visibleTabs.map((t) => t.id)).toEqual(['approval'])
      expect(state.activeTabKey).toBe('approval')
    })

    it('hides Linked Asset and Linked CI when the Relation tab is hidden', async () => {
      const wrapper = mountDetail({
        formRulesContext: {
          hasTicketFormRules: true,
          fieldRulesState: { relation: { hide: true } },
        },
      })
      const state = wrapper.vm.$.setupState
      state.allowedTabs = [{ id: 'work' }, { id: 'linked_asset' }, { id: 'linked_ci' }]
      await wrapper.vm.$nextTick()
      expect(state.visibleTabs.map((t) => t.id)).toEqual(['work'])
    })

    it('hides the Feedback tab when a rule hides it', async () => {
      const wrapper = mountDetail({
        formRulesContext: {
          hasTicketFormRules: true,
          fieldRulesState: { feedback: { hide: true } },
        },
      })
      const state = wrapper.vm.$.setupState
      state.allowedTabs = [{ id: 'work' }, { id: 'feedback' }]
      await wrapper.vm.$nextTick()
      expect(state.visibleTabs.map((t) => t.id)).toEqual(['work'])
    })

    const workConversation = (wrapper) =>
      wrapper
        .findAllComponents({ name: 'ConversationContainer' })
        .find((c) => (c.props('allowedTypes') || []).includes('requestor_to_technician'))

    it('does not render the conversation when every tab, including Work, is hidden (Bug 50980)', async () => {
      const wrapper = mountDetail({
        formRulesContext: {
          hasTicketFormRules: true,
          fieldRulesState: {
            work: { hide: true },
            approval: { hide: true },
            activity: { hide: true },
          },
        },
      })
      const state = wrapper.vm.$.setupState
      state.resource = { id: 23 }
      state.allowedTabs = tabs
      await wrapper.vm.$nextTick()
      expect(state.visibleTabs).toEqual([])
      expect(state.activeTabKey).toBe('work')
      expect(state.isActiveTabHiddenByRules).toBe(true)
      expect(workConversation(wrapper)).toBeUndefined()
    })

    it('still renders the conversation when the Work tab is not hidden', async () => {
      const wrapper = mountDetail({
        global: {
          provide: {
            formRulesContext: {
              ...formRulesContextDefault,
              hasTicketFormRules: true,
              fieldRulesState: { approval: { hide: true }, activity: { hide: true } },
            },
          },
          stubs: { DetailV2: { template: '<div><slot name="tab-content" /></div>' } },
        },
      })
      const state = wrapper.vm.$.setupState
      state.resource = { id: 23 }
      state.allowedTabs = tabs
      await wrapper.vm.$nextTick()
      expect(state.activeTabKey).toBe('work')
      expect(state.isActiveTabHiddenByRules).toBe(false)
      expect(workConversation(wrapper)).toBeDefined()
    })

    it('closing the feedback drawer lands on the first visible tab when Work is hidden', async () => {
      const wrapper = mountDetail({
        formRulesContext: {
          hasTicketFormRules: true,
          fieldRulesState: { work: { hide: true } },
        },
      })
      const state = wrapper.vm.$.setupState
      state.allowedTabs = tabs
      await wrapper.vm.$nextTick()
      state.isFeedbackDrawerOpen = true
      state.handleFeedbackDrawer()
      expect(state.isFeedbackDrawerOpen).toBe(false)
      expect(state.activeTabKey).toBe('approval')
    })

    it('ignores rule state when the request has no form rules', async () => {
      const wrapper = mountDetail({
        formRulesContext: { fieldRulesState: { work: { hide: true } } },
      })
      const state = wrapper.vm.$.setupState
      state.allowedTabs = tabs
      await wrapper.vm.$nextTick()
      expect(state.visibleTabs.map((t) => t.id)).toEqual(['work', 'approval', 'activity'])
    })
  })

  it('handleExectuteFormRules does nothing when no form rules', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    expect(() => state.handleExectuteFormRules()).not.toThrow()
  })

  it('refreshTicket calls api and updates resource', async () => {
    const api = await import('@/modules/ticket/ticket-api')
    vi.clearAllMocks()
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.resource = { id: 5 }
    await state.refreshTicket(['work'])
    expect(api.getApi).toHaveBeenCalled()
  })

  it('handleNoteAdded calls handleUpdate and returns promise', async () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.resource = { id: 5 }
    state.noteDrawer = { closeForm: vi.fn(), openForm: vi.fn() }
    const result = state.handleNoteAdded({ text: 'note' })
    expect(result).toBeInstanceOf(Promise)
    await result.catch(() => {})
  })

  it('handleSubmitEditFormFn returns Promise', () => {
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.resource = { id: 5 }
    const r = state.handleSubmitEditFormFn({ priority: 'high' })
    expect(r).toBeInstanceOf(Promise)
  })

  it('getRequestDetail calls getApi', async () => {
    const api = await import('@/modules/ticket/ticket-api')
    vi.clearAllMocks()
    const wrapper = mountDetail()
    const state = wrapper.vm.$.setupState
    state.getRequestDetail()
    expect(api.getApi).toHaveBeenCalled()
  })
  describe('conversation delete action (Improvement 47403)', () => {
    const workTabContainer = (wrapper) =>
      wrapper
        .findAllComponents({ name: 'ConversationContainer' })
        .find((c) => (c.props('allowedTypes') || []).includes('requestor_to_technician'))

    // The work tab renders inside DetailV2's #tab-content slot.
    const mountWithStatus = async (statusId) => {
      const wrapper = mountDetail({
        global: {
          provide: { formRulesContext: formRulesContextDefault },
          stubs: { DetailV2: { template: '<div><slot name="tab-content" /></div>' } },
        },
      })
      wrapper.vm.$.setupState.resource = { id: 42, statusId }
      await wrapper.vm.$nextTick()
      return wrapper
    }

    it('renders the work tab conversation container', async () => {
      const wrapper = await mountWithStatus(1)
      expect(workTabContainer(wrapper)).toBeTruthy()
    })

    it('never offers delete on a reply, whatever the request status', async () => {
      for (const statusId of [1, 5, 10]) {
        const wrapper = await mountWithStatus(statusId)
        expect(workTabContainer(wrapper).props('isDeletable')).toBe(false)
      }
    })

    it('still lets the requester post a reply', async () => {
      const wrapper = await mountWithStatus(1)
      expect(workTabContainer(wrapper).props('canCreate')).toBe(true)
    })
  })
})
