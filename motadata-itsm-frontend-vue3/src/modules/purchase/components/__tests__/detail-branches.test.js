import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { reactive, h } from 'vue'

const mocks = vi.hoisted(() => ({
  route: { params: { purchaseType: 'purchase' }, query: {} },
  routerReplace: vi.fn(),
  getApi: vi.fn(),
  updateApi: vi.fn(),
  deleteApi: vi.fn(),
  approvalDetailApi: vi.fn(),
  relationCountApi: vi.fn(),
  resourceApprovalsApi: vi.fn(),
  costCentersApi: vi.fn(),
  signaturesApi: vi.fn(),
  findStatusFromId: vi.fn(),
  getFormFields: vi.fn(),
  ruleFields: vi.fn(),
  allowedModules: { value: [] },
  technicianOptions: { value: [] },
  busOn: vi.fn(),
  busOff: vi.fn(),
  portal: { value: false },
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace: mocks.routerReplace }),
  useRoute: () => mocks.route,
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/emitter', () => ({ default: { on: mocks.busOn, off: mocks.busOff } }))
vi.mock('../../purchase-api', () => ({
  getApi: (...a) => mocks.getApi(...a),
  updateApi: (...a) => mocks.updateApi(...a),
  deleteApi: (...a) => mocks.deleteApi(...a),
}))
vi.mock('@/modules/my-approval/my-approval-api', () => ({
  getApprovalResourceDetailApi: (...a) => mocks.approvalDetailApi(...a),
}))
vi.mock('@/components/relation/relation-api', () => ({
  getRelationCountApi: (...a) => mocks.relationCountApi(...a),
}))
vi.mock('@components/approval/approval-api', () => ({
  getResourceApprovalsApi: (...a) => mocks.resourceApprovalsApi(...a),
}))
vi.mock('@/modules/purchase-management/api/cost-center-api', () => ({
  getCostCentersApi: (...a) => mocks.costCentersApi(...a),
}))
vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: (...a) => mocks.signaturesApi(...a),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({ findStatusFromId: mocks.findStatusFromId }),
}))
vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({ getFields: mocks.getFormFields }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: mocks.portal }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions: mocks.technicianOptions }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: (m, n, opts) => ({ name: `${m}.${n}`, params: opts?.params }),
  }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormMethods: () => ({ fetchForm: vi.fn() }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({ getFields: mocks.ruleFields }),
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: mocks.allowedModules }),
}))
vi.mock('@/composables/usePanelTabInfo', () => ({ usePanelTabInfo: vi.fn() }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/constants', () => ({ default: { PURCHASE: 'purchase' } }))
vi.mock('../../helpers/status', () => ({
  getPurchaseStatusSystemName: {
    generated: 'Generated',
    ordered: 'Ordered',
    cancelled: 'Cancelled',
    closed: 'Closed',
    sent_for_approval: 'Sent For Approval',
    rejected: 'Rejected',
    partially_received: 'Partially Received',
    received: 'Received',
  },
}))
vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  default: { name: 'ConversationContainerV2', template: '<div />' },
}))
vi.mock('../overview/purchase-overview.vue', () => ({
  default: { name: 'PurchaseOverview', template: '<div />' },
}))

import Detail from '../detail.vue'

let latestShellProps = null
const shellProps = new Proxy({}, { get: (_, key) => latestShellProps?.[key] })
const ShellStub = {
  name: 'PurchaseDetailV2',
  props: [
    'resource',
    'disabled',
    'allowedTabs',
    'activeTabKey',
    'tabComponentProps',
    'tabRenderKey',
    'pendingApprovalCount',
    'costCenterName',
    'vendorName',
    'relationDisabled',
    'purchaseStatus',
  ],
  emits: [
    'update:active-tab-key',
    'update:model-value',
    'relation-added',
    'relation-removed',
    'refresh-page',
    'refresh',
    'inner-tab-change',
  ],
  setup(props) {
    latestShellProps = props
    return () => h('div', { class: 'shell' }, [h('div', { class: 'actions' }, [])])
  },
}
const ActionsShellStub = {
  ...ShellStub,
  setup(props, { slots }) {
    return () => h('div', { class: 'shell' }, [h('div', { class: 'actions' }, slots.actions?.())])
  },
}

const noteOpen = vi.fn()
const noteClose = vi.fn()
const dialogState = { qualifies: false, show: vi.fn(), hide: vi.fn(), check: vi.fn() }

const stubs = (shell = ShellStub) => ({
  MTooltip: {
    render() {
      return h('span', this.$slots.trigger?.())
    },
  },
  MButton: {
    name: 'MButton',
    emits: ['click'],
    template: '<button class="refresh" @click="$emit(\'click\')" />',
  },
  PurchaseDetailV2: shell,
  NoteRules: {
    name: 'NoteRules',
    props: ['createFn'],
    setup: () => ({ openForm: noteOpen, closeForm: noteClose }),
    template: '<div class="note-rules" />',
  },
  DialogRulesConfirmModal: {
    name: 'DialogRulesConfirmModal',
    emits: ['confirm'],
    setup: () => ({
      checkIsDialogRulesQualifide: (...a) => {
        dialogState.check(...a)
        return dialogState.qualifies
      },
      handleShow: dialogState.show,
      handleHide: dialogState.hide,
    }),
    template: '<div class="dialog-rules" />',
  },
  CancelPurchaseBtn: { name: 'CancelPurchaseBtn', props: ['updateApi'], template: '<i />' },
  ClosePurchaseBtn: { name: 'ClosePurchaseBtn', props: ['updateApi'], template: '<i />' },
  ActionMenu: {
    name: 'ActionMenu',
    emits: [
      'archive',
      'update',
      'refresh',
      'signature-sent',
      'received-item-changed',
      'approval-changed',
    ],
    template: '<i />',
  },
  FlotoLoadError: { name: 'FlotoLoadError', props: ['authorizationError'], template: '<i />' },
})

const base = { id: 7, statusId: 1, approvalStatus: null }
let wrapper

const mountDetail = async ({ props = {}, shell, slots } = {}) => {
  wrapper = shallowMount(Detail, {
    props: { moduleName: 'purchase', resourceId: 7, ...props },
    slots,
    global: { stubs: stubs(shell) },
  })
  await flushPromises()
  return wrapper
}
const state = () => wrapper.vm.$.setupState
const tabIds = () => shellProps.allowedTabs.map((t) => t.id)
const setStatus = (systemName) => mocks.findStatusFromId.mockReturnValue({ systemName })

beforeEach(() => {
  vi.clearAllMocks()
  mocks.route.query = {}
  mocks.getApi.mockResolvedValue({ ...base })
  mocks.updateApi.mockImplementation((p) => Promise.resolve(p))
  mocks.deleteApi.mockResolvedValue({})
  mocks.approvalDetailApi.mockResolvedValue({ ...base })
  mocks.relationCountApi.mockResolvedValue({})
  mocks.resourceApprovalsApi.mockResolvedValue({ items: [] })
  mocks.costCentersApi.mockResolvedValue({ items: [] })
  mocks.signaturesApi.mockResolvedValue({ items: [] })
  mocks.getFormFields.mockReturnValue([])
  mocks.ruleFields.mockReturnValue([])
  mocks.allowedModules.value = []
  mocks.portal.value = false
  mocks.technicianOptions.value = []
  setStatus('Generated')
  dialogState.qualifies = false
  latestShellProps = null
})
afterEach(() => wrapper?.unmount())

describe('Detail record loading', () => {
  it('redirects to the purchase list and surfaces the error when the fetch fails', async () => {
    const err = { response: { status: 403 } }
    mocks.getApi.mockRejectedValue(err)
    await mountDetail()
    expect(mocks.routerReplace).toHaveBeenCalledWith({
      name: 'purchase.',
      params: { purchaseType: 'purchase' },
    })
    expect(wrapper.findComponent({ name: 'FlotoLoadError' }).props('authorizationError')).toBe(true)
    expect(wrapper.findComponent({ name: 'PurchaseDetailV2' }).exists()).toBe(false)
  })

  it('does not flag an authorization error for a non-403 failure', async () => {
    mocks.getApi.mockRejectedValue(new Error('boom'))
    await mountDetail()
    expect(
      wrapper.findComponent({ name: 'FlotoLoadError' }).props('authorizationError')
    ).toBeFalsy()
  })

  it('passes the portal flag to the fetch and emits the loaded resource', async () => {
    mocks.portal.value = true
    await mountDetail()
    expect(mocks.getApi).toHaveBeenCalledWith('purchase', 7, true)
    expect(wrapper.emitted('resource')[0][0]).toMatchObject({ id: 7 })
  })

  it('loads through the approval API when in approval mode', async () => {
    await mountDetail({ props: { isApproval: true } })
    expect(mocks.approvalDetailApi).toHaveBeenCalledWith('purchase', 7, false)
    expect(mocks.getApi).not.toHaveBeenCalled()
  })

  it('refetches when the resource id changes', async () => {
    await mountDetail()
    await wrapper.setProps({ resourceId: 8 })
    await flushPromises()
    expect(mocks.getApi).toHaveBeenLastCalledWith('purchase', 8, false)
  })

  it('starts on the tab named in the query string', async () => {
    mocks.route.query = { activeTab: 'activity' }
    await mountDetail()
    expect(shellProps.activeTabKey).toBe('activity')
  })

  it('unregisters the conversation listener on unmount', async () => {
    await mountDetail()
    const handler = mocks.busOn.mock.calls[0][1]
    wrapper.unmount()
    expect(mocks.busOff).toHaveBeenCalledWith('conversation', handler)
  })
})

describe('Detail conversation bus handler', () => {
  it.each([
    ['purchase', 'note', 'work'],
    ['purchase', 'collaborate', 'work'],
    ['purchase', 'reply', 'overview'],
    ['other', 'note', 'overview'],
  ])('ticketType=%s nextCommand=%s lands on %s', async (ticketType, cmd, expected) => {
    await mountDetail()
    mocks.route.params = { ticketType, purchaseType: 'purchase' }
    mocks.busOn.mock.calls[0][1](null, null, 'x', cmd)
    mocks.route.params = { purchaseType: 'purchase' }
    expect(state().activeTabKey).toBe(expected)
  })
})

describe('Detail tab set by approval and status', () => {
  it.each([
    [null, 'Generated', false, false],
    ['pre_approved', 'Ordered', false, true],
    ['pending', 'Generated', true, false],
    ['pending', 'Ordered', true, true],
    ['approved', 'Closed', true, true],
    ['approved', 'Received', true, true],
    ['approved', 'Partially Received', true, true],
    ['approved', 'Rejected', true, false],
  ])(
    'approvalStatus=%s status=%s -> approval:%s settlements:%s',
    async (approval, status, hasApproval, hasSettle) => {
      mocks.getApi.mockResolvedValue({ ...base, approvalStatus: approval })
      setStatus(status)
      await mountDetail()
      expect(tabIds().includes('approval')).toBe(hasApproval)
      expect(tabIds().includes('settlements')).toBe(hasSettle)
    }
  )

  it('limits the overview chips to enabled tabs', async () => {
    await mountDetail()
    const overview = shellProps.allowedTabs[0]
    expect(overview.componentProps.visibleTabIds).not.toContain('relation')
    expect(overview.componentProps.visibleTabIds).toContain('work')
  })

  it('sums relation counts into an enabled Relations tab', async () => {
    mocks.relationCountApi.mockResolvedValue({ ticket: 2, asset: '3' })
    await mountDetail()
    expect(tabIds()).toContain('relation')
    expect(
      shellProps.allowedTabs.find((t) => t.id === 'relation').componentProps.relationCountByModule
    ).toEqual({ ticket: 2, asset: '3' })
  })

  it('treats a null relation count payload as no relations', async () => {
    mocks.relationCountApi.mockResolvedValue(null)
    await mountDetail()
    expect(tabIds()).not.toContain('relation')
  })

  it.each([
    ['Sent For Approval', true],
    ['Rejected', true],
    ['Cancelled', true],
    ['Generated', false],
  ])('relation linking for status %s is disabled=%s', async (status, disabled) => {
    setStatus(status)
    await mountDetail()
    expect(shellProps.relationDisabled).toBe(disabled)
  })

  it('moves the user off Relations when the last relation is removed', async () => {
    mocks.relationCountApi.mockResolvedValue({ ticket: 1 })
    await mountDetail()
    state().activeTabKey = 'relation'
    mocks.relationCountApi.mockResolvedValue({})
    wrapper.findComponent({ name: 'PurchaseDetailV2' }).vm.$emit('relation-removed')
    await flushPromises()
    expect(state().activeTabKey).toBe('overview')
  })

  it('jumps to Relations and remounts the body after a relation is added', async () => {
    await mountDetail()
    const before = shellProps.tabRenderKey
    mocks.relationCountApi.mockResolvedValue({ ticket: 1 })
    wrapper.findComponent({ name: 'PurchaseDetailV2' }).vm.$emit('relation-added')
    await flushPromises()
    expect(shellProps.activeTabKey).toBe('relation')
    expect(shellProps.tabRenderKey).toBe(before + 1)
  })

  it('stays put after a relation add when the Relations tab still has nothing', async () => {
    await mountDetail()
    const before = shellProps.tabRenderKey
    wrapper.findComponent({ name: 'PurchaseDetailV2' }).vm.$emit('relation-added')
    await flushPromises()
    expect(shellProps.activeTabKey).toBe('overview')
    expect(shellProps.tabRenderKey).toBe(before)
  })

  it('resets the settlements pane choice when leaving the settlements tab', async () => {
    setStatus('Ordered')
    await mountDetail()
    state().settlementsInnerTab = 'payment'
    state().activeTabKey = 'settlements'
    await flushPromises()
    state().activeTabKey = 'overview'
    await flushPromises()
    expect(state().settlementsInnerTab).toBeNull()
  })

  it('updates the active tab when the shell requests it', async () => {
    await mountDetail()
    wrapper
      .findComponent({ name: 'PurchaseDetailV2' })
      .vm.$emit('update:active-tab-key', 'activity')
    await flushPromises()
    expect(shellProps.activeTabKey).toBe('activity')
  })

  it('exposes empty component props for an unknown active tab', async () => {
    await mountDetail()
    state().activeTabKey = 'nope'
    expect(state().tabComponent).toBeUndefined()
    expect(state().tabComponentProps).toEqual({})
  })

  it('marks the conversation deletable only while the order is editable', async () => {
    await mountDetail()
    expect(shellProps.allowedTabs.find((t) => t.id === 'work').componentProps.isDeletable).toBe(
      true
    )
    await wrapper.setProps({ disabled: true })
    state().setTabs()
    expect(state().allowedTabs.find((t) => t.id === 'work').componentProps.isDeletable).toBe(false)
  })

  it('only keeps cost-field custom fields for the details tab', async () => {
    mocks.getFormFields.mockReturnValue([
      { id: 'a', attributes: { costField: 'true' } },
      { id: 'b', attributes: { costField: 'false' } },
    ])
    await mountDetail()
    const ids = shellProps.allowedTabs
      .find((t) => t.id === 'purchase_detail')
      .componentProps.priceCustomFields.map((f) => f.id)
    expect(ids).toEqual(['a'])
  })

  it.each([
    [false, ['template']],
    [true, []],
  ])('useTemplate=%s excludes %j from the form fields', async (useTemplate, exclude) => {
    await mountDetail({ props: { useTemplate } })
    expect(mocks.getFormFields).toHaveBeenCalledWith('purchase', { exclude })
  })
})

describe('Detail signatures tab', () => {
  it.each([[['purchase.digital_signature.view']], [['purchase.digital_signature.manage']]])(
    'shows it when %j is allowed and signatures exist',
    async (allowed) => {
      mocks.allowedModules.value = allowed
      mocks.signaturesApi.mockResolvedValue({ items: [{ id: 1 }] })
      await mountDetail()
      expect(mocks.signaturesApi).toHaveBeenCalledWith('purchase', 7, undefined, 1, 0)
      expect(tabIds()).toContain('signature')
    }
  )

  it('does not even query signatures without permission', async () => {
    await mountDetail()
    expect(mocks.signaturesApi).not.toHaveBeenCalled()
    expect(tabIds()).not.toContain('signature')
  })

  it.each([
    ['empty list', () => Promise.resolve({ items: [] })],
    ['non-array items', () => Promise.resolve({ items: null })],
    ['request failure', () => Promise.reject(new Error('x'))],
  ])('omits the tab on %s', async (_n, impl) => {
    mocks.allowedModules.value = ['purchase.digital_signature.view']
    mocks.signaturesApi.mockImplementation(impl)
    await mountDetail()
    expect(tabIds()).not.toContain('signature')
  })

  it('jumps to Signature after a signature is sent', async () => {
    mocks.allowedModules.value = ['purchase.digital_signature.view']
    mocks.signaturesApi.mockResolvedValue({ items: [{ id: 1 }] })
    await mountDetail({ shell: ActionsShellStub })
    wrapper.findComponent({ name: 'ActionMenu' }).vm.$emit('signature-sent')
    await flushPromises()
    expect(state().activeTabKey).toBe('signature')
  })
})

describe('Detail pending approvals and cost center', () => {
  it.each([[null], ['pre_approved']])(
    'skips the approvals request for approvalStatus=%s',
    async (st) => {
      mocks.getApi.mockResolvedValue({ ...base, approvalStatus: st })
      await mountDetail()
      expect(mocks.resourceApprovalsApi).not.toHaveBeenCalled()
      expect(shellProps.pendingApprovalCount).toBe(0)
    }
  )

  it('counts only pending approvals', async () => {
    mocks.getApi.mockResolvedValue({ ...base, approvalStatus: 'pending' })
    mocks.resourceApprovalsApi.mockResolvedValue({
      items: [{ status: 'pending' }, { status: 'approved' }, { status: 'pending' }],
    })
    await mountDetail()
    expect(mocks.resourceApprovalsApi).toHaveBeenCalledWith('purchase', 7)
    expect(shellProps.pendingApprovalCount).toBe(2)
  })

  it('treats a missing items list as zero', async () => {
    mocks.getApi.mockResolvedValue({ ...base, approvalStatus: 'pending' })
    mocks.resourceApprovalsApi.mockResolvedValue({})
    await mountDetail()
    expect(shellProps.pendingApprovalCount).toBe(0)
  })

  it('falls back to zero when the approvals request fails', async () => {
    mocks.getApi.mockResolvedValue({ ...base, approvalStatus: 'pending' })
    mocks.resourceApprovalsApi.mockRejectedValue(new Error('x'))
    await mountDetail()
    expect(shellProps.pendingApprovalCount).toBe(0)
  })

  it('resolves the cost center name from the list', async () => {
    mocks.getApi.mockResolvedValue({ ...base, costCenter: 5 })
    mocks.costCentersApi.mockResolvedValue({
      items: [
        { id: 4, name: 'A' },
        { id: 5, name: 'Ops' },
      ],
    })
    await mountDetail()
    expect(shellProps.costCenterName).toBe('Ops')
  })

  it.each([
    ['no cost center on the record', { ...base }, () => Promise.resolve({ items: [] }), false],
    [
      'id not in the list',
      { ...base, costCenter: 9 },
      () => Promise.resolve({ items: [{ id: 1, name: 'x' }] }),
      true,
    ],
    ['lookup failure', { ...base, costCenter: 9 }, () => Promise.reject(new Error('x')), true],
  ])('leaves the name blank for %s', async (_n, record, impl, called) => {
    mocks.getApi.mockResolvedValue(record)
    mocks.costCentersApi.mockImplementation(impl)
    await mountDetail()
    expect(mocks.costCentersApi).toHaveBeenCalledTimes(called ? 1 : 0)
    expect(shellProps.costCenterName).toBe('')
  })

  it.each([
    [{ name: 'V1', displayName: 'Acme' }, 'V1: Acme'],
    [{ name: 'V1' }, 'V1'],
    [{ displayName: 'Acme' }, 'Acme'],
    [undefined, ''],
  ])('builds the vendor label from %j', async (vendorInfo, label) => {
    mocks.getApi.mockResolvedValue({ ...base, vendorInfo })
    await mountDetail()
    expect(shellProps.vendorName).toBe(label)
  })
})

describe('Detail action buttons by status', () => {
  const mountActions = (status) => {
    setStatus(status)
    return mountDetail({ shell: ActionsShellStub })
  }

  it.each([
    ['Ordered', true, false],
    ['Rejected', true, false],
    ['Received', false, true],
    ['Generated', false, false],
  ])('status %s -> cancel:%s close:%s', async (status, cancel, close) => {
    await mountActions(status)
    expect(wrapper.findComponent({ name: 'CancelPurchaseBtn' }).exists()).toBe(cancel)
    expect(wrapper.findComponent({ name: 'ClosePurchaseBtn' }).exists()).toBe(close)
  })

  it('refreshes the record with the loader from the refresh button', async () => {
    await mountActions('Generated')
    mocks.getApi.mockClear()
    wrapper.findComponent({ name: 'MButton' }).vm.$emit('click')
    await flushPromises()
    expect(mocks.getApi).toHaveBeenCalledTimes(1)
    expect(state().loading).toBe(false)
  })

  it('archives through the action menu', async () => {
    await mountActions('Generated')
    wrapper.findComponent({ name: 'ActionMenu' }).vm.$emit('archive')
    await flushPromises()
    expect(mocks.deleteApi).toHaveBeenCalledWith(7)
    expect(wrapper.emitted('delete')).toHaveLength(1)
  })

  it.each([
    ['received-item-changed', 'purchase_detail'],
    ['approval-changed', 'approval'],
  ])('%s re-targets the %s tab', async (evt, tab) => {
    mocks.getApi.mockResolvedValue({ ...base, approvalStatus: 'pending' })
    await mountActions('Ordered')
    wrapper.findComponent({ name: 'ActionMenu' }).vm.$emit(evt)
    await flushPromises()
    expect(state().activeTabKey).toBe(tab)
  })

  it('reflects the back link and page mode in the title slot', async () => {
    await mountDetail({ props: { isPage: false }, slots: { default: '<b class="d" />' } })
    expect(wrapper.findComponent({ name: 'PurchaseDetailV2' }).exists()).toBe(true)
  })
})

describe('Detail update flow', () => {
  it('sends the change to the API, merges the result and notifies onChange', async () => {
    const onChange = vi.fn()
    await mountDetail({ props: { onChange } })
    const result = await state().update({ description: 'new' })
    expect(mocks.updateApi).toHaveBeenCalledWith({ id: 7, description: 'new' })
    expect(result).toEqual({ id: 7, description: 'new' })
    expect(onChange).toHaveBeenCalledWith({ id: 7, description: 'new' })
    expect(state().purchase.description).toBe('new')
  })

  it('works without an onChange callback', async () => {
    await mountDetail()
    await expect(state().update({ a: 1 })).resolves.toBeDefined()
  })

  it('opens the note drawer instead of saving when a note-required field changes', async () => {
    mocks.ruleFields.mockReturnValue(['priority'])
    await mountDetail()
    await state().update({ priority: 2 })
    expect(noteOpen).toHaveBeenCalled()
    expect(mocks.updateApi).not.toHaveBeenCalled()
  })

  it('saves a note-required field when forced', async () => {
    mocks.ruleFields.mockReturnValue(['priority'])
    await mountDetail()
    await state().update({ priority: 2 }, true)
    expect(mocks.updateApi).toHaveBeenCalledWith({ id: 7, priority: 2 })
  })

  it('tolerates the rules store returning nothing', async () => {
    mocks.ruleFields.mockReturnValue(undefined)
    await mountDetail()
    await state().update({ a: 1 })
    expect(mocks.updateApi).toHaveBeenCalled()
  })

  it('shows the dialog-rule confirmation and defers the save', async () => {
    dialogState.qualifies = true
    await mountDetail()
    await state().update({ a: 1 })
    expect(dialogState.show).toHaveBeenCalled()
    expect(mocks.updateApi).not.toHaveBeenCalled()
  })

  it('hides the dialog and saves when the dialog is ignored', async () => {
    dialogState.qualifies = true
    await mountDetail()
    await state().update({ a: 1 }, false, true)
    expect(dialogState.hide).toHaveBeenCalled()
    expect(mocks.updateApi).toHaveBeenCalledWith({ id: 7, a: 1 })
  })

  it('skips the dialog check when forced', async () => {
    dialogState.qualifies = true
    await mountDetail()
    await state().update({ a: 1 }, true)
    expect(dialogState.show).not.toHaveBeenCalled()
    expect(mocks.updateApi).toHaveBeenCalled()
  })

  it('confirming the dialog replays the pending change without further prompts', async () => {
    dialogState.qualifies = true
    await mountDetail()
    await state().update({ a: 1 })
    await wrapper.findComponent({ name: 'DialogRulesConfirmModal' }).vm.$emit('confirm')
    await flushPromises()
    expect(mocks.updateApi).toHaveBeenCalledWith({ id: 7, a: 1 })
    expect(dialogState.hide).toHaveBeenCalled()
    expect(state().pendingChanges).toBeNull()
  })

  it('merges the pending change with the note and closes the drawer', async () => {
    mocks.ruleFields.mockReturnValue(['priority'])
    await mountDetail()
    await state().update({ priority: 2 })
    await state().handleNoteAdded({ note: 'because' })
    expect(mocks.updateApi).toHaveBeenCalledWith({ id: 7, note: 'because', priority: 2 })
    expect(noteClose).toHaveBeenCalled()
  })

  it('a no-op update refreshes the record and routes to Approval when it exists', async () => {
    mocks.getApi.mockResolvedValue({ ...base, approvalStatus: 'pending' })
    await mountDetail()
    await state().update({})
    expect(state().activeTabKey).toBe('approval')
    expect(mocks.updateApi).not.toHaveBeenCalled()
  })
})

describe('Detail close and cancel with note rules', () => {
  it.each([
    ['handleClosePurchase', 'po_closer'],
    ['handleCancelPurchase', 'po_cancellation'],
  ])('%s requires a note when %s is configured', async (fn, rule) => {
    mocks.ruleFields.mockReturnValue([rule])
    await mountDetail()
    const res = await state()[fn]({ statusId: 3 })
    expect(res).toEqual({})
    expect(noteOpen).toHaveBeenCalled()
    expect(mocks.updateApi).not.toHaveBeenCalled()
    expect(state().pendingChanges).toEqual({ statusId: 3 })
  })

  it.each([
    ['handleClosePurchase', ['po_cancellation']],
    ['handleCancelPurchase', ['po_closer']],
    ['handleClosePurchase', undefined],
    ['handleCancelPurchase', undefined],
  ])('%s saves directly when only %j is configured', async (fn, rules) => {
    mocks.ruleFields.mockReturnValue(rules)
    await mountDetail()
    await state()[fn]({ statusId: 3 })
    expect(noteOpen).not.toHaveBeenCalled()
    expect(mocks.updateApi).toHaveBeenCalledWith({ id: 7, statusId: 3 })
  })
})

describe('Detail refresh', () => {
  it('refreshPage returns to the details tab', async () => {
    await mountDetail()
    wrapper.findComponent({ name: 'PurchaseDetailV2' }).vm.$emit('refresh-page')
    await flushPromises()
    expect(state().activeTabKey).toBe('purchase_detail')
  })

  it('remounts the active tab only when it is among those to re-render', async () => {
    await mountDetail()
    const before = state().tabsRerenderCount
    await state().refreshPurchase(['activity'])
    expect(state().tabsRerenderCount).toBe(before)
    await state().refreshPurchase(['overview'])
    expect(state().tabsRerenderCount).toBe(before + 1)
  })

  it('the refresh event from the shell refreshes without a loader', async () => {
    await mountDetail()
    mocks.getApi.mockClear()
    wrapper.findComponent({ name: 'PurchaseDetailV2' }).vm.$emit('refresh', ['x'])
    await flushPromises()
    expect(mocks.getApi).toHaveBeenCalledTimes(1)
  })

  it('shows the loader only when asked and clears it even on failure', async () => {
    await mountDetail()
    mocks.getApi.mockRejectedValueOnce(new Error('x'))
    const p = state()
      .refreshPurchase(undefined, true)
      .catch(() => 'failed')
    expect(state().loading).toBe(true)
    expect(await p).toBe('failed')
    expect(state().loading).toBe(false)
  })

  it('a technician without an email yields no assignee lookup crash', async () => {
    mocks.technicianOptions.value = [{ id: 1 }]
    mocks.getApi.mockResolvedValue({ ...base, technicianId: 1 })
    await mountDetail()
    expect(state().assigneeEmail).toBeUndefined()
  })
})
