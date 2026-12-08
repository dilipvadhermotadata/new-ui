import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

const { ctl, mk } = await vi.hoisted(async () => {
  const { ref, reactive, defineComponent, h } = await import('vue')
  const ctl = {
    route: { params: { id: 42 }, query: {} },
    router: { replace: vi.fn(), resolve: vi.fn(() => ({ href: '/merged' })) },
    isPortal: ref(true),
    fields: ref([]),
    portalFields: [],
    modules: ref(['asset', 'cmdb']),
    cfg: reactive({}),
    mounts: { ConversationContainer: 0 },
    openForm: vi.fn(),
    closeForm: vi.fn(),
    setPanelName: vi.fn(),
  }
  const mk = (name, props = []) =>
    defineComponent({
      name,
      props,
      emits: ['confirm', 'cancel', 'refresh', 'refreshPage', 'done', 'handleFeedbackDrawer'],
      setup(_, { slots }) {
        if (name === 'ConversationContainer') ctl.mounts.ConversationContainer++
        return () =>
          h('div', { class: `mk-${name}` }, [
            slots.default?.(),
            slots['tab-content']?.(),
            slots.actions?.(),
            slots['title-append']?.(),
            slots['before-title']?.(),
            slots.trigger?.({ open: () => {} }),
          ])
      },
    })
  return { ctl, mk }
})

vi.mock('vue-router', () => ({
  useRoute: () => ctl.route,
  useRouter: () => ctl.router,
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => '/list') }),
}))
vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({ setPanelName: ctl.setPanelName }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: ctl.modules }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: { id: 1 } }, isPortalLogin: ctl.isPortal }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    getPortalFields: () => ctl.portalFields,
    forms: { value: { request: { form: { fields: ctl.fields.value } } } },
  }),
  useFormMethods: () => ({ fetchForm: vi.fn() }),
}))
vi.mock('@/state/status', () => ({
  useStatusComputed: () => ({}),
  useStatusMethods: () => ({
    findStatus: (mod, name) => ({ id: { closed: 10, open: 1, resolved: 7 }[name] }),
  }),
}))
vi.mock('@/state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ctl.cfg,
  useSupportPortalConfigMethods: () => ({}),
}))
vi.mock('@/state/preference/helpers', () => ({ usePreferenceComputed: () => ({}) }))
vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: vi.fn(),
}))
vi.mock('@/modules/ticket/ticket-api', () => ({
  getApi: vi.fn(),
  updateApi: vi.fn(),
  getMergedRequestApi: vi.fn(),
}))
vi.mock('@/modules/users/users-api', () => ({ getGlobalUserApi: vi.fn() }))
vi.mock('@/modules/service-catalog/service-catalog-api', () => ({
  getServiceCatalogApi: vi.fn(),
}))
vi.mock('../../support-portal-api', () => ({
  getFeedbackSettings: vi.fn(),
  getLatestFeedback: vi.fn(),
}))
vi.mock('../../helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn((fields) => fields),
}))
vi.mock('@/components/ai-chatbot', () => ({
  usePageContext: () => ({
    setPageContext: vi.fn(),
    clearPageContext: vi.fn(),
    setRouteContext: vi.fn(),
  }),
}))
vi.mock('@/filters/datetime', () => ({ default: () => 'DATE' }))
vi.mock('@/filters/timeago', () => ({ default: () => 'AGO' }))

vi.mock('@/modules/ticket/components/detail/detail-v2.vue', () => ({
  default: mk('DetailV2', [
    'resource',
    'isRequiredFn',
    'singleFieldRulesStateFn',
    'allowedTabs',
    'activeTabKey',
    'hiddenFields',
    'allowedFields',
    'disabled',
    'isFormRulesAvailable',
    'updateApi',
  ]),
}))
vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  default: mk('ConversationContainer', ['fetchFn', 'disabled', 'allowedTypes', 'canCreate']),
}))
vi.mock('@/modules/ticket/components/confirm-close-modal.vue', () => ({
  default: mk('ConfirmCloseModal'),
}))
vi.mock('@/modules/ticket/components/request-rating-view.vue', () => ({
  default: mk('RequestRatingView', ['modelValue']),
}))
vi.mock('@/modules/ticket/components/request-information-tab.vue', () => ({
  default: mk('RequestInformationTab'),
}))
vi.mock('@/components/audit/audit-container.vue', () => ({ default: mk('AuditContainer') }))
vi.mock('../../components/linked-asset-tab/relation-container.vue', () => ({
  default: mk('LinkedAssetTab', ['moduleName', 'disabled']),
}))
vi.mock('../../components/feedback-form-drawer.vue', () => ({
  default: mk('FeedbackFormDrawer', ['isFeedbackDrawerOpen']),
}))
vi.mock('@/modules/ticket/components/ticket-form-edit-modal.vue', () => ({
  default: mk('TicketFormEditModal', ['submitFn', 'open']),
}))
vi.mock('@/components/approval/approval-container.vue', () => ({
  default: mk('ApprovalContainer'),
}))
vi.mock('@/components/signature/signature-container.vue', () => ({
  default: mk('SignatureContainer'),
}))
vi.mock('@/components/providers/suggested-field-value-provider.vue', () => ({
  default: mk('SuggestedFieldValuesProvider'),
}))
vi.mock('@/components/note-rules/note-rules.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'NoteRules',
      props: ['createFn'],
      setup(_, { expose }) {
        expose({ openForm: ctl.openForm, closeForm: ctl.closeForm })
        return () => h('div')
      },
    }),
  }
})
vi.mock('@/components/conversation/insert-knowledge.vue', () => ({
  default: mk('InsertKnowledge'),
}))
vi.mock('../../components/action-menu.vue', () => ({ default: mk('ActionMenu') }))

import RequestDetail from '../request-detail.vue'
import { getApi, updateApi, getMergedRequestApi } from '@/modules/ticket/ticket-api'
import { getGlobalUserApi } from '@/modules/users/users-api'
import { getServiceCatalogApi } from '@/modules/service-catalog/service-catalog-api'
import { searchResourceDigitalSignaturesApi } from '@/modules/digital-signature/digital-signature-api'
import { getFeedbackSettings } from '../../support-portal-api'

const CFG_KEYS = [
  'allowRequesterToSubmitFeedback',
  'allowToReopenClosedReq',
  'allowToReopenResolvedReq',
  'closedGraceTimeType',
  'resolvedGraceTimeType',
  'closedGraceTime',
  'resolvedGraceTime',
  'allowRequesterToAccestTicketApprovalTab',
  'allowRequesterToAccestTicketSignatureTab',
  'allowRequesterToViewAuditTrail',
  'allowToLinkAsset',
  'allowToLinkOthersAsset',
  'allowToLinkCi',
  'allowToLinkOthersCi',
  'mandateCommentToReopenRequest',
  'allowToCloseReq',
  'allowRequesterToAccessKB',
  'showRelatedKnowledge',
]

const fr = () => ({
  fieldRulesState: {},
  hasTicketFormRules: false,
  hasServiceCatalogFormRules: false,
  showEditFormModal: false,
  updatedResource: {},
  isFormRuleQualified: vi.fn(() => false),
  applyFormRules: vi.fn(),
  executeFormRules: vi.fn(),
  fetchServiceCatalogFormRules: vi.fn(),
  handleShowEditFormModal: vi.fn(),
  handleHideEditFormModal: vi.fn(),
  setInitState: vi.fn(),
})

const wrappers = []
let rules

const setup = async ({ resource = {}, rulesOverride = {}, mountProps = {} } = {}) => {
  getApi.mockResolvedValue({
    id: 42,
    statusId: 5,
    requesterId: 1,
    requestType: 'incident',
    ...resource,
  })
  rules = { ...fr(), ...rulesOverride }
  const wrapper = mount(RequestDetail, {
    props: mountProps,
    global: {
      provide: { formRulesContext: rules },
      stubs: { MTooltip: slotStub('MTooltip') },
    },
  })
  wrappers.push(wrapper)
  await flushPromises()
  vi.advanceTimersByTime(600)
  await flushPromises()
  return wrapper
}

const detail = (w) => w.findComponent({ name: 'DetailV2' })
const tabIds = (w) =>
  detail(w)
    .props('allowedTabs')
    .map((t) => t.id)
const switchTab = async (w, key) => {
  detail(w).vm.$emit('update:active-tab-key', key)
  await flushPromises()
}

describe('RequestDetail behaviour (support-portal)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.clearAllMocks()
    ctl.route.query = {}
    ctl.isPortal.value = true
    ctl.fields.value = []
    ctl.portalFields = []
    ctl.modules.value = ['asset', 'cmdb']
    ctl.mounts.ConversationContainer = 0
    CFG_KEYS.forEach((k) => (ctl.cfg[k] = { value: false }))
    ctl.cfg.allowToLinkAsset = { value: true }
    ctl.cfg.allowToLinkCi = { value: true }
    ctl.cfg.closedGraceTimeType = { value: 'unlimited' }
    ctl.cfg.resolvedGraceTimeType = { value: 'unlimited' }
    ctl.cfg.closedGraceTime = { value: 7 }
    ctl.cfg.resolvedGraceTime = { value: 7 }
    updateApi.mockResolvedValue({ id: 42, statusId: 1 })
    getMergedRequestApi.mockResolvedValue({ id: 42, statusId: 5 })
    getGlobalUserApi.mockResolvedValue({ id: 1 })
    getServiceCatalogApi.mockResolvedValue({})
    searchResourceDigitalSignaturesApi.mockResolvedValue({ items: [] })
    getFeedbackSettings.mockResolvedValue({ sendOnClosed: true, sendOnResolved: true })
  })

  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
  })

  describe('tab content', () => {
    const cases = [
      ['work', 'ConversationContainer', {}],
      ['request_information', 'RequestInformationTab', { serviceCatalogId: 9 }],
      ['linked_asset', 'LinkedAssetTab', {}],
      ['linked_ci', 'LinkedAssetTab', {}],
      ['approval', 'ApprovalContainer', { approvalStatus: 'pending' }],
      ['signature', 'SignatureContainer', {}],
      ['feedback', 'ConversationContainer', { statusId: 10, rating: 3 }],
      ['activity', 'AuditContainer', {}],
    ]

    it.each(cases)('renders only the %s tab body for that key', async (key, name, resource) => {
      ctl.cfg.allowRequesterToViewAuditTrail = { value: true }
      const w = await setup({ resource })
      await switchTab(w, key)
      const expected = w.findAllComponents({ name })
      expect(expected.length).toBeGreaterThan(0)
      if (key === 'linked_asset') expect(expected[0].props('moduleName')).toBe('asset')
      if (key === 'linked_ci') expect(expected[0].props('moduleName')).toBe('cmdb')
      if (key === 'feedback') expect(typeof expected[0].props('fetchFn')).toBe('function')
    })

    it('hides the audit trail body when the requester may not view it', async () => {
      const w = await setup()
      await switchTab(w, 'activity')
      expect(w.findComponent({ name: 'AuditContainer' }).exists()).toBe(false)
    })

    it.each([
      ['linked_asset', { modules: ['cmdb'] }],
      ['linked_ci', { modules: ['asset'] }],
    ])('does not render %s when the licence lacks the module', async (key, { modules }) => {
      ctl.modules.value = modules
      const w = await setup()
      await switchTab(w, key)
      expect(w.findComponent({ name: 'LinkedAssetTab' }).exists()).toBe(false)
    })

    it('disables the linked asset tab when a form rule disables linkAssetIds', async () => {
      const w = await setup({
        rulesOverride: {
          hasTicketFormRules: true,
          fieldRulesState: { linkAssetIds: { disable: true } },
        },
      })
      await switchTab(w, 'linked_asset')
      expect(w.findComponent({ name: 'LinkedAssetTab' }).props('disabled')).toBe(true)
    })

    it('remounts the active tab body when refreshed via the header button', async () => {
      const w = await setup()
      const before = ctl.mounts.ConversationContainer
      await w.find('[aria-label="refresh"]').trigger('click')
      await flushPromises()
      expect(getApi).toHaveBeenLastCalledWith('request', 42, true)
      expect(ctl.mounts.ConversationContainer).toBe(before + 1)
    })
  })

  describe('allowed tabs', () => {
    it('always offers the comments tab first', async () => {
      const w = await setup()
      expect(tabIds(w)[0]).toBe('work')
    })

    it.each([
      ['asset link allowed on incident', {}, 'linked_asset', true],
      ['asset link needs the asset module', {}, 'linked_asset', false, ['cmdb']],
      ['ci link allowed on incident', {}, 'linked_ci', true],
      ['ci link needs cmdb module', {}, 'linked_ci', false, ['asset']],
      [
        'asset link hidden by form rule',
        { rules: { linkAssetIds: { hide: true } } },
        'linked_asset',
        false,
      ],
      ['other requester asset blocked', { resource: { requesterId: 99 } }, 'linked_asset', false],
      [
        'request info needs catalog item',
        { resource: { serviceCatalogId: 3 } },
        'request_information',
        true,
      ],
      ['no catalog item, no request info', {}, 'request_information', false],
    ])('%s', async (_n, opts, tab, present, modules) => {
      if (modules) ctl.modules.value = modules
      const w = await setup({
        resource: opts.resource,
        rulesOverride: opts.rules
          ? { hasTicketFormRules: true, fieldRulesState: opts.rules }
          : undefined,
      })
      expect(tabIds(w).includes(tab)).toBe(present)
    })

    it('allows linking others assets/CIs on incidents when configured', async () => {
      ctl.cfg.allowToLinkOthersAsset = { value: true }
      ctl.cfg.allowToLinkOthersCi = { value: true }
      const w = await setup({ resource: { requesterId: 99 } })
      expect(tabIds(w)).toEqual(expect.arrayContaining(['linked_asset', 'linked_ci']))
    })

    it.each([
      ['pre_approved', false],
      ['pending', true],
      [undefined, false],
    ])('approval status %s -> approval tab %s', async (approvalStatus, present) => {
      ctl.cfg.allowRequesterToAccestTicketApprovalTab = { value: true }
      const w = await setup({ resource: { approvalStatus } })
      expect(tabIds(w).includes('approval')).toBe(present)
    })

    it('adds the audit trail tab only when allowed', async () => {
      ctl.cfg.allowRequesterToViewAuditTrail = { value: true }
      const w = await setup()
      expect(tabIds(w)).toContain('activity')
    })

    it.each([
      [[{ id: 1 }], true],
      [[], false],
    ])('signature search %j -> signature tab %s', async (items, present) => {
      ctl.cfg.allowRequesterToAccestTicketSignatureTab = { value: true }
      searchResourceDigitalSignaturesApi.mockResolvedValue({ items })
      const w = await setup()
      expect(tabIds(w).includes('signature')).toBe(present)
    })

    it('uses the service catalogue module for signatures of catalogue requests', async () => {
      ctl.cfg.allowRequesterToAccestTicketSignatureTab = { value: true }
      await setup({ resource: { serviceCatalogId: 3 } })
      expect(searchResourceDigitalSignaturesApi).toHaveBeenCalledWith(
        expect.not.stringMatching(/^request$/),
        42,
        undefined,
        1,
        0
      )
    })

    it('drops the signature tab when the search fails', async () => {
      ctl.cfg.allowRequesterToAccestTicketSignatureTab = { value: true }
      searchResourceDigitalSignaturesApi.mockRejectedValue(new Error('x'))
      const w = await setup()
      expect(tabIds(w)).not.toContain('signature')
    })

    it('adds the feedback tab for a rated, closed request', async () => {
      ctl.cfg.allowRequesterToSubmitFeedback = { value: true }
      const w = await setup({ resource: { statusId: 10, rating: 4 } })
      expect(tabIds(w)).toContain('feedback')
    })

    it('enables link tabs from the catalogue item for the requester own request', async () => {
      ctl.cfg.allowToLinkAsset = { value: false }
      ctl.cfg.allowToLinkCi = { value: false }
      getServiceCatalogApi.mockResolvedValue({
        allowRequesterToLinkMyAsset: true,
        allowRequesterToLinkMyCi: true,
      })
      const w = await setup({ resource: { requestType: 'service_request', serviceCatalogId: 3 } })
      expect(tabIds(w)).toEqual(expect.arrayContaining(['linked_asset', 'linked_ci']))
      expect(rules.fetchServiceCatalogFormRules).toHaveBeenCalledWith(3)
    })

    it("uses the catalogue 'others' flags when the request belongs to someone else", async () => {
      ctl.cfg.allowToLinkAsset = { value: false }
      ctl.cfg.allowToLinkCi = { value: false }
      getServiceCatalogApi.mockResolvedValue({
        allowRequesterToLinkMyAsset: true,
        allowToLinkOthersAsset: false,
        allowRequesterToLinkMyCi: true,
        allowToLinkOthersCi: true,
      })
      const w = await setup({
        resource: { requestType: 'service_request', serviceCatalogId: 3, requesterId: 99 },
      })
      expect(tabIds(w)).toContain('linked_ci')
      expect(tabIds(w)).not.toContain('linked_asset')
    })
  })

  describe('loading the request', () => {
    it('loads the merged request for a parent request route', async () => {
      ctl.route.query = { isParentRequest: true }
      await setup()
      expect(getMergedRequestApi).toHaveBeenCalledWith('request', 42, true)
      expect(getApi).not.toHaveBeenCalled()
    })

    it('redirects to 404 when the request cannot be loaded', async () => {
      getApi.mockRejectedValue(new Error('nope'))
      mount(RequestDetail, {
        global: { provide: { formRulesContext: fr() }, stubs: { MTooltip: slotStub('MTooltip') } },
      }).unmount()
      await flushPromises()
      expect(ctl.router.replace).toHaveBeenCalledWith({ name: '404' })
    })

    it('uses the resourceId prop and registers the panel name when not a page', async () => {
      await setup({
        resource: { name: 'REQ-1', subject: 'S' },
        mountProps: { resourceId: 77, isPage: false },
      })
      expect(getApi).toHaveBeenCalledWith('request', 77, true)
      expect(ctl.setPanelName).toHaveBeenCalledWith(42, 'request', 'REQ-1', 'S')
    })

    it('shows a link to the parent for merged requests and a resolved timestamp', async () => {
      const w = await setup({
        resource: { mergedRequest: true, parentRequestName: 'P', resolvedAt: 1000 },
      })
      expect(w.find('a[target="_blank"]').attributes('href')).toBe('/merged')
      expect(w.text()).toContain('last_resolved_time_with_value')
    })

    it('executes form rules on load using fetched requester details', async () => {
      await setup({ rulesOverride: { hasTicketFormRules: true } })
      expect(getGlobalUserApi).toHaveBeenCalledWith(1, { archived: true })
      expect(rules.executeFormRules).toHaveBeenCalledWith(
        expect.objectContaining({ id: 42 }),
        expect.objectContaining({ requesterDetails: { id: 1 } })
      )
    })
  })

  describe('header actions', () => {
    it.each([
      [false, true],
      [true, false],
    ])('edit button for parent request=%s is shown=%s', async (parent, shown) => {
      ctl.route.query = parent ? { isParentRequest: true } : {}
      const w = await setup()
      expect(w.find('[aria-label="edit"]').exists()).toBe(shown)
    })

    it('opens the form-rule edit modal from the edit button', async () => {
      const w = await setup()
      await w.find('[aria-label="edit"]').trigger('click')
      expect(rules.handleShowEditFormModal).toHaveBeenCalledWith(
        expect.objectContaining({ id: 42 })
      )
    })

    it('shows the knowledge shortcut only when KB access and related knowledge are on', async () => {
      ctl.cfg.allowRequesterToAccessKB = { value: true }
      ctl.cfg.showRelatedKnowledge = { value: true }
      const w = await setup()
      expect(w.findComponent({ name: 'InsertKnowledge' }).exists()).toBe(true)
    })

    it('shows the rating only when feedback is allowed and the request is rated', async () => {
      ctl.cfg.allowRequesterToSubmitFeedback = { value: true }
      const w = await setup({ resource: { statusId: 10, rating: 4 } })
      expect(w.findComponent({ name: 'RequestRatingView' }).props('modelValue')).toBe(4)
    })

    it('hides the feedback button once the only allowed feedback is given', async () => {
      ctl.cfg.allowRequesterToSubmitFeedback = { value: true }
      getFeedbackSettings.mockResolvedValue({ sendOnClosed: true, allowOnlyOneFeedback: true })
      const w = await setup({ resource: { statusId: 10, rating: 4 } })
      expect(w.find('#feedback').exists()).toBe(false)
    })

    it('feedback drawer opens from the button and closing returns to the comments tab', async () => {
      ctl.cfg.allowRequesterToSubmitFeedback = { value: true }
      const w = await setup({ resource: { statusId: 7 } })
      await switchTab(w, 'request_information')
      await w.find('#feedback').trigger('click')
      const drawer = w.findComponent({ name: 'FeedbackFormDrawer' })
      expect(drawer.props('isFeedbackDrawerOpen')).toBe(true)
      drawer.vm.$emit('handleFeedbackDrawer')
      await flushPromises()
      expect(drawer.props('isFeedbackDrawerOpen')).toBe(false)
      expect(detail(w).props('activeTabKey')).toBe('work')
      drawer.vm.$emit('done')
      await flushPromises()
      expect(getApi).toHaveBeenCalled()
    })

    it('close button asks for confirmation on a non-closed request and confirms with force', async () => {
      ctl.cfg.allowToCloseReq = { value: true }
      const w = await setup()
      await w.find('#close-request').trigger('click')
      const modal = w.findComponent({ name: 'ConfirmCloseModal' })
      expect(modal.exists()).toBe(true)
      modal.vm.$emit('confirm', { statusId: 10 })
      await flushPromises()
      expect(updateApi).toHaveBeenCalledWith('request', { id: 42, statusId: 10 }, true)
      expect(w.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)
    })

    it('cancelling the confirm modal closes it without updating', async () => {
      ctl.cfg.allowToCloseReq = { value: true }
      const w = await setup()
      await w.find('#close-request').trigger('click')
      w.findComponent({ name: 'ConfirmCloseModal' }).vm.$emit('cancel')
      await flushPromises()
      expect(w.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)
      expect(updateApi).not.toHaveBeenCalled()
    })
  })

  describe('reopen', () => {
    it.each([
      ['unlimited', 10, true],
      ['limited, inside grace', 10, true],
      ['limited, expired', 10, false],
    ])('closed request with %s grace', async (label, statusId, shown) => {
      ctl.cfg.allowToReopenClosedReq = { value: true }
      if (label !== 'unlimited') {
        ctl.cfg.closedGraceTimeType = { value: 'limited' }
      }
      const closedAt = label.includes('expired') ? 1000 : Date.now()
      const w = await setup({ resource: { statusId, closedAt } })
      expect(w.find('#reopen-btn').exists()).toBe(shown)
    })

    it.each([
      ['unlimited', 0, true],
      ['limited, inside grace', Date.now(), true],
      ['limited, expired', 1000, false],
    ])('resolved request with %s', async (label, resolvedAt, shown) => {
      ctl.cfg.allowToReopenResolvedReq = { value: true }
      if (label !== 'unlimited') ctl.cfg.resolvedGraceTimeType = { value: 'limited' }
      const w = await setup({ resource: { statusId: 7, resolvedAt } })
      expect(w.find('#reopen-btn').exists()).toBe(shown)
    })

    it('hides reopen for a closed request when reopening is disallowed or it is a parent', async () => {
      ctl.cfg.allowToReopenClosedReq = { value: false }
      const w = await setup({ resource: { statusId: 10 } })
      expect(w.find('#reopen-btn').exists()).toBe(false)
    })

    it.each([
      [false, 'updates the status to open directly'],
      [true, 'opens the note drawer first'],
    ])('mandateComment=%s %s', async (mandate) => {
      ctl.cfg.mandateCommentToReopenRequest = { value: mandate }
      ctl.cfg.allowToReopenClosedReq = { value: true }
      const w = await setup({ resource: { statusId: 10 } })
      await w.find('#reopen-btn').trigger('click')
      await flushPromises()
      if (mandate) {
        expect(ctl.openForm).toHaveBeenCalled()
        expect(updateApi).not.toHaveBeenCalled()
      } else {
        expect(ctl.openForm).not.toHaveBeenCalled()
        expect(updateApi).toHaveBeenCalledWith('request', { id: 42, statusId: 1 }, true)
      }
    })

    it('adding the mandatory note merges the pending status, closes the drawer and refreshes work', async () => {
      ctl.cfg.mandateCommentToReopenRequest = { value: true }
      ctl.cfg.allowToReopenClosedReq = { value: true }
      const w = await setup({ resource: { statusId: 10 } })
      await w.find('#reopen-btn').trigger('click')
      const before = ctl.mounts.ConversationContainer
      await w.findComponent({ name: 'NoteRules' }).props('createFn')({ comment: 'why' })
      await flushPromises()
      expect(updateApi).toHaveBeenCalledWith(
        'request',
        { id: 42, comment: 'why', statusId: 1 },
        true
      )
      expect(ctl.closeForm).toHaveBeenCalled()
      expect(ctl.mounts.ConversationContainer).toBeGreaterThan(before)
    })

    it('does not remount the body when the refreshed tab is not the active one', async () => {
      ctl.cfg.mandateCommentToReopenRequest = { value: true }
      ctl.cfg.allowToReopenClosedReq = { value: true }
      const w = await setup({ resource: { statusId: 10 } })
      await switchTab(w, 'request_information')
      await w.find('#reopen-btn').trigger('click')
      const before = ctl.mounts.ConversationContainer
      await w.findComponent({ name: 'NoteRules' }).props('createFn')({ comment: 'x' })
      await flushPromises()
      expect(ctl.mounts.ConversationContainer).toBe(before)
    })
  })

  describe('handleUpdate and form rules', () => {
    it('ignores empty changes', async () => {
      const w = await setup()
      await detail(w).props('updateApi')({})
      expect(updateApi).not.toHaveBeenCalled()
    })

    it('applies form rules instead of saving when a change qualifies', async () => {
      const w = await setup({ rulesOverride: { isFormRuleQualified: vi.fn(() => true) } })
      await detail(w).props('updateApi')({ priorityId: 2 })
      expect(rules.applyFormRules).toHaveBeenCalledWith(
        expect.objectContaining({ id: 42, priorityId: 2 }),
        {},
        expect.objectContaining({ triggerFields: ['priorityId'] })
      )
      expect(updateApi).not.toHaveBeenCalled()
    })

    it('saves a normal change and refreshes the active tab', async () => {
      const w = await setup()
      await detail(w).props('updateApi')({ priorityId: 2 })
      await flushPromises()
      expect(updateApi).toHaveBeenCalledWith('request', { id: 42, priorityId: 2 }, true)
      expect(getApi.mock.calls.length).toBeGreaterThan(1)
    })

    it('edit modal submit saves, hides the modal and resets rule state', async () => {
      const w = await setup({
        rulesOverride: { showEditFormModal: true, hasTicketFormRules: true },
      })
      await w.findComponent({ name: 'TicketFormEditModal' }).props('submitFn')({ subject: 'N' })
      await flushPromises()
      expect(updateApi).toHaveBeenCalledWith('request', { id: 42, subject: 'N' }, true)
      expect(rules.handleHideEditFormModal).toHaveBeenCalled()
      expect(rules.setInitState).toHaveBeenCalled()
    })

    it('cancelling the edit modal hides it and resets rule state without saving', async () => {
      const w = await setup({ rulesOverride: { showEditFormModal: true } })
      w.findComponent({ name: 'TicketFormEditModal' }).vm.$emit('cancel')
      await flushPromises()
      expect(rules.handleHideEditFormModal).toHaveBeenCalled()
      expect(rules.setInitState).toHaveBeenCalled()
      expect(updateApi).not.toHaveBeenCalled()
    })

    it('exposes rule-hidden fields only while form rules exist', async () => {
      const state = { subject: { hide: true }, priority: { hide: false } }
      const withRules = await setup({
        rulesOverride: { hasServiceCatalogFormRules: true, fieldRulesState: state },
      })
      expect(detail(withRules).props('hiddenFields')).toEqual(['subject'])
      const without = await setup({ rulesOverride: { fieldRulesState: state } })
      expect(detail(without).props('hiddenFields')).toEqual([])
    })

    it('limits sidebar fields to system fields other than requester, subject and attachments', async () => {
      ctl.portalFields = [
        { isSystemField: true, paramName: 'priority' },
        { isSystemField: true, paramName: 'subject' },
        { isSystemField: true, paramName: 'fileAttachments' },
        { isSystemField: false, paramName: 'custom' },
      ]
      const w = await setup()
      expect(detail(w).props('allowedFields')).toEqual(['priority'])
    })
  })

  describe('isRequiredFn', () => {
    const fields = [{ paramName: 'priority', requesterRequired: true, required: false }]

    it.each([
      ['portal', true, false, true],
      ['technician', false, false, false],
      ['portal with rule mandatory', true, true, true],
      ['technician with rule mandatory', false, true, true],
    ])('%s (rules=%s)', async (_n, portal, ruleMandatory, expected) => {
      ctl.isPortal.value = portal
      ctl.fields.value = fields
      const w = await setup({
        rulesOverride: ruleMandatory
          ? { hasTicketFormRules: true, fieldRulesState: { priority: { mandatory: true } } }
          : {},
      })
      expect(!!detail(w).props('isRequiredFn')('priority')).toBe(expected)
    })

    it('treats an unknown field as not required', async () => {
      const w = await setup()
      expect(!!detail(w).props('isRequiredFn')('nope')).toBe(false)
    })

    it('technician required flag wins when set on the field', async () => {
      ctl.isPortal.value = false
      ctl.fields.value = [{ paramName: 'priority', required: true }]
      const w = await setup()
      expect(detail(w).props('isRequiredFn')('priority')).toBe(true)
    })
  })

  describe('singleFieldRulesStateFn', () => {
    it('returns an empty state without a param name', async () => {
      const w = await setup()
      expect(detail(w).props('singleFieldRulesStateFn')()).toEqual({})
    })

    it('portal users cannot edit fields the requester may not edit', async () => {
      ctl.fields.value = [{ paramName: 'priority', requesterCanEdit: false }]
      const w = await setup()
      expect(detail(w).props('singleFieldRulesStateFn')('priority').disable).toBe(true)
    })

    it('portal users keep editable fields enabled unless a rule disables them', async () => {
      ctl.fields.value = [{ paramName: 'priority', requesterCanEdit: true }]
      const w = await setup({
        rulesOverride: {
          hasTicketFormRules: true,
          fieldRulesState: { priority: { disable: true } },
        },
      })
      expect(detail(w).props('singleFieldRulesStateFn')('priority').disable).toBe(true)
    })

    it('link fields ignore requesterCanEdit', async () => {
      const w = await setup()
      expect(detail(w).props('singleFieldRulesStateFn')('linkAssetIds').disable).toBeFalsy()
    })

    it('technicians get the raw rule state', async () => {
      ctl.isPortal.value = false
      const w = await setup({
        rulesOverride: { fieldRulesState: { priority: { hide: true } } },
      })
      expect(detail(w).props('singleFieldRulesStateFn')('priority')).toEqual({ hide: true })
      expect(detail(w).props('singleFieldRulesStateFn')('other')).toEqual({})
    })
  })
})
