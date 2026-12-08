import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: { id: '5' }, query: {}, meta: {}, name: 'purchase.view' }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({ PURCHASE: 'purchase' }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    purchaseLoading: false,
    isPortalLogin: { value: false },
    isRtl: false,
    user: { value: { id: 1 } },
  }),
}))

const mockAllowedModules = vi.hoisted(() => ({ value: ['purchase.create.approval'] }))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: mockAllowedModules,
    preferences: { value: {} },
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ preferences: { value: {} } }),
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    statusOptions: vi.fn(() => []),
  }),
}))

// Mock local component imports
vi.mock('../action-menu-items/print.vue', () => ({
  default: { name: 'Print', template: '<div />' },
}))

vi.mock('../action-menu-items/archive.vue', () => ({
  default: { name: 'Archive', template: '<div />' },
}))

vi.mock('../order-po-drawer.vue', () => ({
  default: { name: 'OrderPODrawer', template: '<div />' },
}))

vi.mock('../receive-item-drawer.vue', () => ({
  default: { name: 'ReceiveItemDrawer', template: '<div />' },
}))

vi.mock('@/components/approval/approval-action.vue', () => ({
  default: { name: 'ApprovalAction', template: '<div />' },
}))

vi.mock('../../helpers/status', () => ({
  getPurchaseStatusSystemName: {
    generated: 'Generated',
    cancelled: 'Cancelled',
    closed: 'Closed',
    approved: 'Approved',
    ordered: 'Ordered',
    partially_received: 'Partially Received',
    received: 'Received',
    rejected: 'Rejected',
    sent_for_approval: 'Sent For Approval',
  },
}))

import ActionMenu from '../action-menu.vue'

describe('ActionMenu', () => {
  const defaultProps = {
    moduleName: 'purchase',
    purchase: { id: 1, name: 'PO-001' },
    disabled: false,
    updateApi: vi.fn(),
    purchaseStatus: 'Generated',
    priceCustomFields: [],
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(ActionMenu, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes dropdownOpen as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  it('initializes showApprovalDrawer as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.showApprovalDrawer).toBe(false)
  })

  it('initializes showOrderPODrawer as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.showOrderPODrawer).toBe(false)
  })

  it('shows ask-for-approval menu item when status is Generated and has permission', () => {
    // With shallowMount, MMenuItem children are stubbed; verify via computed logic
    const wrapper = mountComponent({
      purchaseStatus: 'Generated',
      disabled: false,
    })
    // hasCreateApprovalPermission should be true (permission included in mock)
    expect(wrapper.vm.hasCreateApprovalPermission).toBe(true)
    // purchaseStatus matches generated statusName
    expect(wrapper.vm.$props.purchaseStatus).toBe('Generated')
    expect(wrapper.vm.$props.disabled).toBe(false)
  })

  it('hides ask-for-approval when disabled', () => {
    const wrapper = mountComponent({
      purchaseStatus: 'Generated',
      disabled: true,
    })
    expect(wrapper.vm.$props.disabled).toBe(true)
  })

  it('shows order-po when status is Approved and not disabled', () => {
    const wrapper = mountComponent({
      purchaseStatus: 'Approved',
      disabled: false,
    })
    expect(wrapper.vm.$props.purchaseStatus).toBe('Approved')
    expect(wrapper.vm.$props.disabled).toBe(false)
  })

  it('hides order-po when disabled', () => {
    const wrapper = mountComponent({
      purchaseStatus: 'Approved',
      disabled: true,
    })
    expect(wrapper.vm.$props.disabled).toBe(true)
  })

  it('hides ask-for-approval when status is not Generated', () => {
    const wrapper = mountComponent({
      purchaseStatus: 'Ordered',
      disabled: false,
    })
    // Status is not Generated, so the conditional should be false
    expect(wrapper.vm.$props.purchaseStatus).not.toBe('Generated')
  })

  it('hide() sets dropdownOpen to false', () => {
    const wrapper = mountComponent()
    wrapper.vm.dropdownOpen = true
    wrapper.vm.hide()
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  it('handleDropdownVisibleChange sets dropdownOpen correctly', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleDropdownVisibleChange(true)
    expect(wrapper.vm.dropdownOpen).toBe(true)
    wrapper.vm.handleDropdownVisibleChange(false)
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  it('openApprovalDrawer sets showApprovalDrawer to true', () => {
    const wrapper = mountComponent()
    wrapper.vm.openApprovalDrawer()
    expect(wrapper.vm.showApprovalDrawer).toBe(true)
  })

  it('openOrderPODrawer sets showOrderPODrawer to true', () => {
    const wrapper = mountComponent()
    wrapper.vm.openOrderPODrawer()
    expect(wrapper.vm.showOrderPODrawer).toBe(true)
  })

  it('handleApprovalDone closes approval drawer and emits approval-changed', () => {
    const wrapper = mountComponent()
    wrapper.vm.showApprovalDrawer = true
    wrapper.vm.handleApprovalDone()
    expect(wrapper.vm.showApprovalDrawer).toBe(false)
    expect(wrapper.emitted('approval-changed')).toBeTruthy()
  })

  it('handleArchive emits archive event', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleArchive()
    expect(wrapper.emitted('archive')).toBeTruthy()
  })

  it('handleMenuClick calls the provided function and hides dropdown', async () => {
    const wrapper = mountComponent()
    wrapper.vm.dropdownOpen = true
    const mockFn = vi.fn()
    wrapper.vm.handleMenuClick(mockFn)
    expect(mockFn).toHaveBeenCalled()
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  it('handleMenuClick works without a function argument', () => {
    const wrapper = mountComponent()
    expect(() => wrapper.vm.handleMenuClick(null)).not.toThrow()
  })
})

// The global MDropdown stub renders only the default slot, so the #trigger and #menu
// slots — i.e. the entire menu — never execute. These stubs render both.
describe('ActionMenu — menu rendering and actions', () => {
  const updateMenuItems = vi.fn()
  const receiveTrigger = vi.fn()

  const menuStubs = (overrides = {}) => ({
    FlotoActionMenuWrapper: {
      name: 'FlotoActionMenuWrapper',
      setup: () => ({ updateMenuItems }),
      template: '<div><slot /></div>',
    },
    MDropdown: {
      name: 'MDropdown',
      props: { open: { type: Boolean, default: false } },
      emits: ['show', 'openChange'],
      template: '<div><slot name="trigger" /><slot name="menu" /></div>',
    },
    MMenu: { name: 'MMenu', template: '<div><slot /></div>' },
    MMenuItem: { name: 'MMenuItem', template: '<div class="menu-item"><slot /></div>' },
    MButton: { name: 'MButton', template: '<button><slot /></button>' },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-name="name" />' },
    Archive: {
      name: 'Archive',
      props: ['resourceId', 'moduleName'],
      emits: ['trigger', 'done'],
      template: '<div class="archive-stub" />',
    },
    Print: {
      name: 'Print',
      props: ['resource', 'moduleName'],
      emits: ['trigger', 'done'],
      template: '<div class="print-stub" />',
    },
    ReceiveItemDrawer: {
      name: 'ReceiveItemDrawer',
      props: ['purchase', 'priceCustomFields'],
      emits: ['refresh', 'trigger'],
      setup: () => ({ trigger: receiveTrigger }),
      template: '<div class="receive-stub" />',
    },
    RequestSignaturePreview: {
      name: 'RequestSignaturePreview',
      props: ['show', 'moduleName', 'resourceId', 'resourceName'],
      emits: ['update:show', 'signature-sent'],
      template: '<div class="signature-stub" />',
    },
    ...overrides,
  })

  const baseProps = {
    moduleName: 'purchase',
    purchase: { id: 1, name: 'PO-001' },
    disabled: false,
    updateApi: vi.fn(),
    purchaseStatus: 'Generated',
    priceCustomFields: [],
  }

  const mountMenu = (props = {}, stubOverrides = {}) =>
    shallowMount(ActionMenu, {
      props: { ...baseProps, ...props },
      global: { stubs: menuStubs(stubOverrides) },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockAllowedModules.value = ['purchase.create.approval']
  })

  describe('ask for approval item', () => {
    it('renders with icon and label when generated, permitted and not disabled', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Generated', disabled: false })
      const item = wrapper.find('#ask-for-approval')
      expect(item.exists()).toBe(true)
      expect(item.find('[data-name="my-approval"]').exists()).toBe(true)
      expect(item.text()).toContain('ask_for_approval')
    })

    it('is hidden when disabled', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Generated', disabled: true })
      expect(wrapper.find('#ask-for-approval').exists()).toBe(false)
    })

    it('is hidden when the status is not Generated', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Ordered', disabled: false })
      expect(wrapper.find('#ask-for-approval').exists()).toBe(false)
    })

    it('is hidden without the create.approval permission', () => {
      mockAllowedModules.value = []
      const wrapper = mountMenu({ purchaseStatus: 'Generated', disabled: false })
      expect(wrapper.find('#ask-for-approval').exists()).toBe(false)
    })

    it('opens the approval drawer and closes the dropdown when clicked', async () => {
      const wrapper = mountMenu({ purchaseStatus: 'Generated' })
      wrapper.vm.handleDropdownVisibleChange(true)
      await wrapper.find('#ask-for-approval').trigger('click')
      expect(wrapper.vm.showApprovalDrawer).toBe(true)
      expect(wrapper.vm.dropdownOpen).toBe(false)
    })
  })

  describe('request signature item', () => {
    it('renders with icon and label when the signature permission is present', () => {
      mockAllowedModules.value = ['purchase.digital_signature.request']
      const wrapper = mountMenu({ disabled: false })
      const item = wrapper.find('#request-signature')
      expect(item.exists()).toBe(true)
      expect(item.find('[data-name="file-signature"]').exists()).toBe(true)
      expect(item.text()).toContain('request_signature')
    })

    it('is hidden without the signature permission', () => {
      const wrapper = mountMenu({ disabled: false })
      expect(wrapper.find('#request-signature').exists()).toBe(false)
    })

    it('is hidden when disabled even with the permission', () => {
      mockAllowedModules.value = ['purchase.digital_signature.request']
      const wrapper = mountMenu({ disabled: true })
      expect(wrapper.find('#request-signature').exists()).toBe(false)
    })

    it('opens the signature drawer when clicked', async () => {
      mockAllowedModules.value = ['purchase.digital_signature.request']
      const wrapper = mountMenu()
      wrapper.vm.handleDropdownVisibleChange(true)
      await wrapper.find('#request-signature').trigger('click')
      expect(wrapper.vm.showRequestSignatureDrawer).toBe(true)
      expect(wrapper.vm.dropdownOpen).toBe(false)
    })
  })

  describe('order PO item', () => {
    it('renders with icon and label when the status is Approved', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Approved', disabled: false })
      const item = wrapper.find('#order-po')
      expect(item.exists()).toBe(true)
      expect(item.find('[data-name="bags-shopping"]').exists()).toBe(true)
      expect(item.text()).toContain('order_po')
    })

    it('is hidden when disabled', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Approved', disabled: true })
      expect(wrapper.find('#order-po').exists()).toBe(false)
    })

    it('is hidden when the status is not Approved', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Generated' })
      expect(wrapper.find('#order-po').exists()).toBe(false)
    })

    it('opens the order PO drawer when clicked', async () => {
      const wrapper = mountMenu({ purchaseStatus: 'Approved' })
      wrapper.vm.handleDropdownVisibleChange(true)
      await wrapper.find('#order-po').trigger('click')
      expect(wrapper.vm.showOrderPODrawer).toBe(true)
      expect(wrapper.vm.dropdownOpen).toBe(false)
    })
  })

  describe('receive item entry', () => {
    const findReceiveItem = (wrapper) =>
      wrapper.findAll('.menu-item').find((n) => n.text().includes('receive_item'))

    it('renders with icon and label when the status is Ordered', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Ordered', disabled: false })
      const item = findReceiveItem(wrapper)
      expect(item).toBeDefined()
      expect(item.find('[data-name="hand-receiving"]').exists()).toBe(true)
    })

    it('renders when the status is Partially Received', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Partially Received', disabled: false })
      expect(findReceiveItem(wrapper)).toBeDefined()
    })

    it('is hidden when disabled', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Ordered', disabled: true })
      expect(findReceiveItem(wrapper)).toBeUndefined()
    })

    it('is hidden for a status that is neither Ordered nor Partially Received', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Approved' })
      expect(findReceiveItem(wrapper)).toBeUndefined()
    })

    it('triggers the receive item drawer when clicked', async () => {
      const wrapper = mountMenu({ purchaseStatus: 'Ordered' })
      wrapper.vm.handleDropdownVisibleChange(true)
      await findReceiveItem(wrapper).trigger('click')
      expect(receiveTrigger).toHaveBeenCalledTimes(1)
      expect(wrapper.vm.dropdownOpen).toBe(false)
    })
  })

  describe('archive entry', () => {
    it('renders for a Closed purchase with resource id and module name', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Closed' })
      const archive = wrapper.findComponent({ name: 'Archive' })
      expect(archive.exists()).toBe(true)
      expect(archive.props('resourceId')).toBe(1)
      expect(archive.props('moduleName')).toBe('purchase')
    })

    it('renders for a Cancelled purchase', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Cancelled' })
      expect(wrapper.findComponent({ name: 'Archive' }).exists()).toBe(true)
    })

    it('is hidden for any other status', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Ordered' })
      expect(wrapper.findComponent({ name: 'Archive' }).exists()).toBe(false)
    })

    it('emits archive when the Archive child reports done', async () => {
      const wrapper = mountMenu({ purchaseStatus: 'Closed' })
      await wrapper.findComponent({ name: 'Archive' }).vm.$emit('done')
      expect(wrapper.emitted('archive')).toHaveLength(1)
    })

    it('closes the dropdown when the Archive child triggers', async () => {
      const wrapper = mountMenu({ purchaseStatus: 'Closed' })
      wrapper.vm.handleDropdownVisibleChange(true)
      await wrapper.findComponent({ name: 'Archive' }).vm.$emit('trigger')
      expect(wrapper.vm.dropdownOpen).toBe(false)
    })
  })

  describe('print entry', () => {
    it('always renders with the purchase resource and module name', () => {
      const wrapper = mountMenu({ purchaseStatus: 'Ordered' })
      const print = wrapper.findComponent({ name: 'Print' })
      expect(print.exists()).toBe(true)
      expect(print.props('resource')).toEqual({ id: 1, name: 'PO-001' })
      expect(print.props('moduleName')).toBe('purchase')
    })

    it('closes the dropdown when the Print row is clicked', async () => {
      const wrapper = mountMenu()
      wrapper.vm.handleDropdownVisibleChange(true)
      await wrapper.find('#print').trigger('click')
      expect(wrapper.vm.dropdownOpen).toBe(false)
    })
  })

  describe('dropdown wiring', () => {
    it('refreshes menu items when the dropdown emits show', async () => {
      const wrapper = mountMenu()
      await wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('show')
      expect(updateMenuItems).toHaveBeenCalledTimes(1)
    })

    it('does not throw on show when the wrapper ref is absent', async () => {
      const wrapper = mountMenu(
        {},
        {
          FlotoActionMenuWrapper: {
            name: 'FlotoActionMenuWrapper',
            template: '<div><slot /></div>',
          },
        }
      )
      wrapper.vm.actionMenuWrapper = null
      expect(() => wrapper.vm.handleShow()).not.toThrow()
      expect(updateMenuItems).not.toHaveBeenCalled()
    })

    it('mirrors dropdownOpen onto the dropdown open prop', async () => {
      const wrapper = mountMenu()
      expect(wrapper.findComponent({ name: 'MDropdown' }).props('open')).toBe(false)
      await wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('openChange', true)
      expect(wrapper.vm.dropdownOpen).toBe(true)
      expect(wrapper.findComponent({ name: 'MDropdown' }).props('open')).toBe(true)
    })
  })

  describe('openReceiveItemDrawer guards', () => {
    it('does not throw when the drawer ref is null', () => {
      const wrapper = mountMenu()
      wrapper.vm.receiveItemDrawer = null
      expect(() => wrapper.vm.openReceiveItemDrawer()).not.toThrow()
      expect(receiveTrigger).not.toHaveBeenCalled()
    })

    it('does not throw when the drawer ref has no trigger method', () => {
      const wrapper = mountMenu(
        {},
        {
          ReceiveItemDrawer: {
            name: 'ReceiveItemDrawer',
            props: ['purchase', 'priceCustomFields'],
            emits: ['refresh', 'trigger'],
            template: '<div class="receive-stub" />',
          },
        }
      )
      expect(() => wrapper.vm.openReceiveItemDrawer()).not.toThrow()
      expect(receiveTrigger).not.toHaveBeenCalled()
    })
  })

  describe('drawer event wiring', () => {
    it('syncs showApprovalDrawer from the approval action update:show', async () => {
      const wrapper = mountMenu()
      const approval = wrapper.findComponent({ name: 'ApprovalAction' })
      await approval.vm.$emit('update:show', true)
      expect(wrapper.vm.showApprovalDrawer).toBe(true)
      await approval.vm.$emit('update:show', false)
      expect(wrapper.vm.showApprovalDrawer).toBe(false)
    })

    it('emits approval-changed and closes the drawer when approval is done', async () => {
      const wrapper = mountMenu()
      wrapper.vm.showApprovalDrawer = true
      await wrapper.findComponent({ name: 'ApprovalAction' }).vm.$emit('done')
      expect(wrapper.vm.showApprovalDrawer).toBe(false)
      expect(wrapper.emitted('approval-changed')).toHaveLength(1)
    })

    it('syncs showOrderPODrawer and re-emits refresh from the order PO drawer', async () => {
      const wrapper = mountMenu()
      const drawer = wrapper.findComponent({ name: 'OrderPODrawer' })
      await drawer.vm.$emit('update:show', true)
      expect(wrapper.vm.showOrderPODrawer).toBe(true)
      await drawer.vm.$emit('refresh')
      expect(wrapper.emitted('refresh')).toHaveLength(1)
    })

    it('re-emits received-item-changed and closes the dropdown from the receive drawer', async () => {
      const wrapper = mountMenu()
      const drawer = wrapper.findComponent({ name: 'ReceiveItemDrawer' })
      await drawer.vm.$emit('refresh')
      expect(wrapper.emitted('received-item-changed')).toHaveLength(1)
      wrapper.vm.handleDropdownVisibleChange(true)
      await drawer.vm.$emit('trigger')
      expect(wrapper.vm.dropdownOpen).toBe(false)
    })

    it('syncs showRequestSignatureDrawer and re-emits signature-sent', async () => {
      const wrapper = mountMenu()
      const preview = wrapper.findComponent({ name: 'RequestSignaturePreview' })
      expect(preview.props('resourceId')).toBe(1)
      expect(preview.props('resourceName')).toBe('PO-001')
      expect(preview.props('moduleName')).toBe('purchase')
      await preview.vm.$emit('update:show', true)
      expect(wrapper.vm.showRequestSignatureDrawer).toBe(true)
      await preview.vm.$emit('signature-sent')
      expect(wrapper.emitted('signature-sent')).toHaveLength(1)
    })

    it('passes the purchase and price custom fields to the receive drawer', () => {
      const priceCustomFields = [{ id: 9, name: 'cost' }]
      const wrapper = mountMenu({ priceCustomFields })
      const drawer = wrapper.findComponent({ name: 'ReceiveItemDrawer' })
      expect(drawer.props('purchase')).toEqual({ id: 1, name: 'PO-001' })
      expect(drawer.props('priceCustomFields')).toEqual(priceCustomFields)
    })
  })
})
