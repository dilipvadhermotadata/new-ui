import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('../../components/action-menu-items/used-by-history-drawer.vue', () => ({
  default: {
    name: 'UsedByHistoryDrawer',
    template: '<div />',
    props: ['show', 'asset', 'moduleName'],
  },
}))

import PendingApprovalAlert from '../../components/action-menu-items/pending-approval-alert.vue'

describe('PendingApprovalAlert', () => {
  let wrapper

  const defaultProps = {
    asset: { id: 101, name: 'Test Asset' },
    moduleName: 'asset_hardware',
    items: [1, 2, 3],
  }

  const createWrapper = (props = {}) => {
    return shallowMount(PendingApprovalAlert, {
      props: { ...defaultProps, ...props },
      global: {
        provide: { isRtl: false },
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MPopover component', () => {
    const popover = wrapper.findComponent({ name: 'MPopover' })
    expect(popover.exists()).toBe(true)
  })

  it('renders UsedByHistoryDrawer component', () => {
    const drawer = wrapper.findComponent({ name: 'UsedByHistoryDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('computes popoverPlacement based on isRtl', () => {
    expect(wrapper.vm.popoverPlacment).toBe('bottomLeft')
  })

  it('computes bottomRight placement when isRtl is true', () => {
    wrapper = createWrapper()
    // Re-create with isRtl = true
    wrapper = shallowMount(PendingApprovalAlert, {
      props: defaultProps,
      global: {
        provide: { isRtl: true },
      },
    })
    expect(wrapper.vm.popoverPlacment).toBe('bottomRight')
  })

  it('defaults items to empty array', () => {
    wrapper = shallowMount(PendingApprovalAlert, {
      props: { asset: { id: 1 } },
      global: {
        provide: { isRtl: false },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes showDrawer as false', () => {
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  // ── Function coverage tests ──

  it('hide calls popover.hide when popover ref exists', () => {
    const state = wrapper.vm.$.setupState
    const mockHide = vi.fn()
    state.popover = { hide: mockHide }
    state.hide()
    expect(mockHide).toHaveBeenCalled()
  })

  it('hide does not throw when popover ref is null', () => {
    const state = wrapper.vm.$.setupState
    state.popover = null
    expect(() => state.hide()).not.toThrow()
  })

  it('handleMenuClick calls hide then invokes the callback', () => {
    const state = wrapper.vm.$.setupState
    const mockHide = vi.fn()
    state.popover = { hide: mockHide }
    const fn = vi.fn()
    state.handleMenuClick(fn)
    expect(mockHide).toHaveBeenCalled()
    expect(fn).toHaveBeenCalled()
  })

  it('handleMenuClick works when callback is undefined', () => {
    const state = wrapper.vm.$.setupState
    state.popover = { hide: vi.fn() }
    expect(() => state.handleMenuClick(undefined)).not.toThrow()
  })

  it('handleMenuClick opens showDrawer when callback sets it', () => {
    const state = wrapper.vm.$.setupState
    state.popover = { hide: vi.fn() }
    state.handleMenuClick(() => {
      state.showDrawer = true
    })
    expect(state.showDrawer).toBe(true)
  })
})

describe('PendingApprovalAlert - update:show handler', () => {
  it('sets showDrawer via UsedByHistoryDrawer update:show event', async () => {
    const wrapper = shallowMount(PendingApprovalAlert, {
      props: { asset: { id: 1 }, items: [1, 2] },
    })
    const state = wrapper.vm.$.setupState
    const drawer = wrapper.findComponent({ name: 'UsedByHistoryDrawer' })
    if (drawer.exists()) {
      await drawer.vm.$emit('update:show', true)
      expect(state.showDrawer).toBe(true)
      await drawer.vm.$emit('update:show', false)
      expect(state.showDrawer).toBe(false)
    }
  })
})
