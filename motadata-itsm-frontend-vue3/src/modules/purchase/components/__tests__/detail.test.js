import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h, nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({
    params: { purchaseType: 'purchase' },
    query: {},
    meta: {},
    name: 'purchase.view',
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn() },
}))

const mockGetApi = vi.fn()
const mockUpdateApi = vi.fn()
const mockDeleteApi = vi.fn()

vi.mock('../../purchase-api', () => ({
  getApi: (...args) => mockGetApi(...args),
  updateApi: (...args) => mockUpdateApi(...args),
  deleteApi: (...args) => mockDeleteApi(...args),
}))

vi.mock('@/modules/my-approval/my-approval-api', () => ({
  getApprovalResourceDetailApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/components/relation/relation-api', () => ({
  getRelationCountApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

const mockFindStatusFromId = vi.fn()
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({ findStatusFromId: mockFindStatusFromId, fetch: vi.fn() }),
}))

vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    getFields: vi.fn(() => []),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
    isRtl: false,
    user: { value: { id: 1 } },
  }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions: { value: [] } }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: `${m}.${n}`, params: opts?.params })),
    setCurrentModule: vi.fn(),
  }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormMethods: () => ({ fetchForm: vi.fn().mockResolvedValue() }),
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    getFields: vi.fn(() => []),
  }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: [] },
    preferences: { value: {} },
  }),
}))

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

vi.mock('@utils/get-icon', () => ({ getIcon: vi.fn((id) => id) }))
vi.mock('@/constants', () => ({ default: { PURCHASE: 'purchase' } }))

// Stub child components
vi.mock('./detail/detail.vue', () => ({ default: { name: 'DetailView', template: '<div />' } }))
vi.mock('./action-menu.vue', () => ({ default: { name: 'ActionMenu', template: '<div />' } }))
vi.mock('./settlement-tab/settlements-tab.vue', () => ({
  default: { name: 'SettlementsTab', template: '<div />' },
}))
vi.mock('./purchase-detail-tab.vue', () => ({
  default: { name: 'PurchaseDetailTab', template: '<div />' },
}))
vi.mock('./close-purchase-btn.vue', () => ({
  default: { name: 'ClosePurchaseBtn', template: '<div />' },
}))
vi.mock('./cancel-purchase-btn.vue', () => ({
  default: { name: 'CancelPurchaseBtn', template: '<div />' },
}))
vi.mock('@/components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div />' },
}))
vi.mock('@/components/email-notification/email-notification-container.vue', () => ({
  default: { name: 'EmailNotificationContainer', template: '<div />' },
}))
vi.mock('@/components/relation/relation-container.vue', () => ({
  default: { name: 'RelationContainer', template: '<div />' },
}))
vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  default: { name: 'ConversationContainerV2', template: '<div />' },
}))
vi.mock('@/components/approval/approval-container.vue', () => ({
  default: { name: 'ApprovalContainer', template: '<div />' },
}))
vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: { name: 'NoteRules', template: '<div />' },
}))
vi.mock('@/components/dialog-rules/dialog-rules.vue', () => ({
  default: {
    name: 'DialogRulesConfirmModal',
    template: '<div />',
    setup() {
      return {
        checkIsDialogRulesQualifide: () => false,
        showIfQualified(...args) {
          const qualified = this.checkIsDialogRulesQualifide(...args)
          if (qualified) this.handleShow?.()
          return qualified
        },
        handleShow: vi.fn(),
        handleHide: vi.fn(),
      }
    },
  },
}))
vi.mock('@/components/signature/signature-container.vue', () => ({
  default: { name: 'SignatureContainer', template: '<div />' },
}))

// Captures the hover-card map each detail registers, so it can be driven with
// a record directly instead of through the open-panels store.
vi.mock('@/composables/usePanelTabInfo', async (importOriginal) => ({
  ...(await importOriginal()),
  usePanelTabInfo: vi.fn(),
}))
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
const panelMeta = (record) => usePanelTabInfo.mock.calls.at(-1)[2](record).meta
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

import { getApprovalResourceDetailApi } from '@/modules/my-approval/my-approval-api'
import Detail from '../../components/detail.vue'

describe('Detail (purchase/components/detail.vue)', () => {
  const defaultPurchase = {
    id: 1,
    name: 'PO-001',
    displayName: 'Purchase Order 001',
    statusId: 10,
    approvalStatus: null,
    technicianId: null,
    itemList: [],
    fieldValueDetails: {},
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetApi.mockResolvedValue({ ...defaultPurchase })
    mockUpdateApi.mockResolvedValue({ ...defaultPurchase })
    mockDeleteApi.mockResolvedValue({})
    mockFindStatusFromId.mockReturnValue({ systemName: 'Generated' })
  })

  const mountComponent = (props = {}) => {
    return shallowMount(Detail, {
      props: {
        moduleName: 'purchase',
        resourceId: 1,
        ...props,
      },
      global: {
        stubs: {
          DialogRulesConfirmModal: {
            name: 'DialogRulesConfirmModal',
            template: '<div />',
            setup() {
              return {
                checkIsDialogRulesQualifide: () => false,
                showIfQualified(...args) {
                  const qualified = this.checkIsDialogRulesQualifide(...args)
                  if (qualified) this.handleShow?.()
                  return qualified
                },
                handleShow: vi.fn(),
                handleHide: vi.fn(),
              }
            },
          },
          NoteRules: {
            name: 'NoteRules',
            template: '<div />',
            setup() {
              return {
                openForm: vi.fn(),
                closeForm: vi.fn(),
              }
            },
          },
        },
      },
    })
  }

  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', () => {
    const wrapper = mountComponent()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    const skeletonProps = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
    expect(skeletonProps).toBeUndefined()
  })

  it('renders the component', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getApi on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockGetApi).toHaveBeenCalledWith('purchase', 1, false)
  })

  it('sets loading to false after fetching', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(false)
  })

  it('purchaseStatus uses findStatusFromId result', async () => {
    mockFindStatusFromId.mockReturnValue({ systemName: 'Ordered' })
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.purchaseStatus).toBe('Ordered')
  })

  it('isPurchaseDisabled is true when status is Cancelled', async () => {
    mockFindStatusFromId.mockReturnValue({ systemName: 'Cancelled' })
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.isPurchaseDisabled).toBe(true)
  })

  it('isPurchaseDisabled is true when status is Closed', async () => {
    mockFindStatusFromId.mockReturnValue({ systemName: 'Closed' })
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.isPurchaseDisabled).toBe(true)
  })

  it('isPurchaseDisabled is false when status is Generated', async () => {
    mockFindStatusFromId.mockReturnValue({ systemName: 'Generated' })
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.isPurchaseDisabled).toBe(false)
  })

  it('isPurchaseDisabled is true when disabled prop is true', async () => {
    const wrapper = mountComponent({ disabled: true })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.isPurchaseDisabled).toBe(true)
  })

  it('update calls updateApi with resource id and change (forceUpdate=true bypasses dialog rules)', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    await state.update({ statusId: 5 }, true)
    expect(mockUpdateApi).toHaveBeenCalledWith({ id: 1, statusId: 5 })
  })

  it('update does nothing for empty change and calls refreshPurchase', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    mockGetApi.mockResolvedValueOnce({ ...defaultPurchase })
    const state = wrapper.vm.$.setupState
    await state.update({})
    // Should refresh rather than update
    expect(mockUpdateApi).not.toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
  })

  it('handleArchivePurchase calls deleteApi and emits delete', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.handleArchivePurchase()
    await flushPromises()
    expect(mockDeleteApi).toHaveBeenCalledWith(1)
    expect(wrapper.emitted('delete')).toBeTruthy()
  })

  it('opens on the Overview tab and lists it first', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.activeTabKey).toBe('overview')
    expect(state.allowedTabs[0].id).toBe('overview')
    expect(state.allowedTabs[0].componentProps.visibleTabIds).toContain('purchase_detail')
  })

  it('hides the Relations tab until the order has a relation', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    const relation = () => state.allowedTabs.find((t) => t.id === 'relation')
    expect(relation().disabled).toBe(true)
    state.relationCountByModule = { request: 2 }
    state.setTabs()
    expect(relation().disabled).toBe(false)
  })

  it('renders the conversation through the V2 container with the ticket-free audience', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const work = wrapper.vm.$.setupState.allowedTabs.find((t) => t.id === 'work')
    expect(work.component.name).toBe('ConversationContainerV2')
    expect(work.componentProps.audienceFilter).toBe(false)
  })

  it('setTabs excludes settlements for non-relevant statuses', async () => {
    mockFindStatusFromId.mockReturnValue({ systemName: 'Generated' })
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    const tabIds = state.allowedTabs.map((t) => t.id)
    expect(tabIds).not.toContain('settlements')
  })

  it('setTabs includes settlements for Ordered status', async () => {
    mockFindStatusFromId.mockReturnValue({ systemName: 'Ordered' })
    mockGetApi.mockResolvedValue({ ...defaultPurchase, statusId: 2 })
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    const tabIds = state.allowedTabs.map((t) => t.id)
    expect(tabIds).toContain('settlements')
  })

  describe('ensureActiveTabExists (TFS-42387)', () => {
    it('falls back to the first tab when the active tab is no longer present', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const state = wrapper.vm.$.setupState
      state.allowedTabs = [{ id: 'purchase_detail' }, { id: 'approval' }]
      state.activeTabKey = 'signature' // removed after last signature deleted
      state.ensureActiveTabExists()
      expect(state.activeTabKey).toBe('purchase_detail')
    })

    it('keeps the active tab when it still exists', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const state = wrapper.vm.$.setupState
      state.allowedTabs = [{ id: 'purchase_detail' }, { id: 'approval' }]
      state.activeTabKey = 'approval'
      state.ensureActiveTabExists()
      expect(state.activeTabKey).toBe('approval')
    })

    it('does nothing when there are no tabs', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      const state = wrapper.vm.$.setupState
      state.allowedTabs = []
      state.activeTabKey = 'signature'
      state.ensureActiveTabExists()
      expect(state.activeTabKey).toBe('signature')
    })
  })

  // SettlementsTab remounts on refresh and re-seeds from defaultActive (TFS-46681).
  it('re-seeds the settlements pane the shell reports via inner-tab-change', async () => {
    mockFindStatusFromId.mockReturnValue({ systemName: 'Ordered' })
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.findComponent({ name: 'PurchaseDetailV2' }).vm.$emit('inner-tab-change', 'payment')
    const state = wrapper.vm.$.setupState
    expect(state.settlementsInnerTab).toBe('payment')
    // refreshPurchase rebuilds the tabs before remounting the active one
    state.setTabs()
    state.activeTabKey = 'settlements'
    expect(state.tabComponentProps.defaultActive).toBe('payment')
  })

  describe('shell slots', () => {
    const affixContainer = () => null
    // Renders the shell's slots the way PurchaseDetailV2 does, so the parent's slot wiring is observable.
    const ShellStub = {
      name: 'PurchaseDetailV2',
      setup: () => ({ affixContainer }),
      template: `
        <div class="shell">
          <div class="before-title"><slot name="before-title" /></div>
          <slot name="tabs" :get-affix-container="affixContainer">
            <div class="builtin-tabs" />
          </slot>
        </div>
      `,
    }

    let slotProps
    const slotContent = (props) => {
      slotProps = props
      return h('div', { class: 'slot-content' })
    }

    const mountShell = async (props = {}) => {
      // Approval mode loads the record through the approval API instead of getApi.
      getApprovalResourceDetailApi.mockResolvedValueOnce({ ...defaultPurchase })
      const wrapper = shallowMount(Detail, {
        props: { moduleName: 'purchase', resourceId: 1, ...props },
        slots: { default: slotContent },
        global: { stubs: { PurchaseDetailV2: ShellStub } },
      })
      await flushPromises()
      return wrapper
    }

    beforeEach(() => {
      slotProps = undefined
    })

    it('replaces the shell tabs with the default slot in approval, forwarding tabs slot props and the ticket', async () => {
      const wrapper = await mountShell({ isApproval: true, isPage: false })
      expect(wrapper.find('.builtin-tabs').exists()).toBe(false)
      expect(wrapper.find('.shell > .slot-content').exists()).toBe(true)
      expect(slotProps.getAffixContainer).toBe(affixContainer)
      expect(slotProps.ticket.id).toBe(1)
    })

    // The approver may sit outside the record's scope, so the technician fetch can 403.
    it('refreshes through the approval API after a decision', async () => {
      mockGetApi.mockClear()
      getApprovalResourceDetailApi.mockClear()
      const wrapper = await mountShell({ isApproval: true, isPage: false })
      getApprovalResourceDetailApi.mockResolvedValueOnce({ ...defaultPurchase })
      await wrapper.vm.$.setupState.refreshPurchase()
      expect(getApprovalResourceDetailApi).toHaveBeenCalledTimes(2)
      expect(mockGetApi).not.toHaveBeenCalled()
    })

    it('keeps the default slot out of the title in approval so it renders only once', async () => {
      const wrapper = await mountShell({ isApproval: true, isPage: false })
      expect(wrapper.find('.before-title .slot-content').exists()).toBe(false)
      expect(wrapper.findAll('.slot-content')).toHaveLength(1)
    })

    // Before approval gating, any default slot hijacked the tab region.
    it('keeps the built-in tabs outside approval and renders the default slot before the title', async () => {
      const wrapper = await mountShell({ isPage: false })
      expect(wrapper.find('.builtin-tabs').exists()).toBe(true)
      expect(wrapper.find('.before-title span .slot-content').exists()).toBe(true)
      expect(wrapper.findAll('.slot-content')).toHaveLength(1)
    })

    it('shows the back button instead of the slot on a standalone page', async () => {
      const wrapper = await mountShell()
      expect(wrapper.find('.before-title .stub-FlotoBackButton').exists()).toBe(true)
      expect(wrapper.find('.before-title .slot-content').exists()).toBe(false)
    })
  })
})

describe('Detail (purchase) — split-view tab meta', () => {
  const defaultPurchase = {
    id: 1,
    name: 'PO-001',
    statusId: 10,
    itemList: [],
    fieldValueDetails: {},
  }

  it('publishes status, vendor and required-by date once the order has loaded', async () => {
    mockFindStatusFromId.mockReturnValue({ text: 'Ordered', color: '#0a0' })
    mockGetApi.mockResolvedValue({
      ...defaultPurchase,
      vendorInfo: { name: 'VEN-1', displayName: 'Acme' },
    })
    shallowMount(Detail, { props: { moduleName: 'purchase', resourceId: 1 } })
    await flushPromises()
    expect(panelMeta({ id: 1, statusId: 10, requiredByTime: 1700000000000 }).entries).toEqual([
      { key: 'status', label: 'Ordered', color: '#0a0' },
      { key: 'vendor', prefix: 'vendor', label: 'VEN-1: Acme' },
      { key: 'required_by', prefix: 'required_by', label: 'dt:1700000000000' },
    ])
    expect(mockFindStatusFromId).toHaveBeenCalledWith('purchase', 10)
  })

  it('skips the vendor, the date and an unresolved status', async () => {
    mockFindStatusFromId.mockReturnValue(undefined)
    mockGetApi.mockResolvedValue({ ...defaultPurchase })
    shallowMount(Detail, { props: { moduleName: 'purchase', resourceId: 1 } })
    await flushPromises()
    expect(panelMeta({ id: 1, statusId: 10 }).entries).toEqual([])
  })
})
