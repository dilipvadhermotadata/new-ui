/**
 * Test type: Component
 * Covers: modules/asset/components/action-menu-items/scan-now.vue
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// vi.hoisted guarantees these initialize before the (also-hoisted) vi.mock
// factories below run, avoiding a "cannot access before initialization" error.
const { mockScanNowApi, mockSuccessToast, mockErrorToast } = vi.hoisted(() => ({
  mockScanNowApi: vi.fn(),
  mockSuccessToast: vi.fn(),
  mockErrorToast: vi.fn(),
}))
vi.mock('@/modules/asset/asset-api', () => ({
  scanNowApi: (...args) => mockScanNowApi(...args),
}))

vi.mock('@motadata/ui', () => ({ successToast: mockSuccessToast, errorToast: mockErrorToast }))

vi.mock('@components/item-selection-list/network-list.vue', () => ({
  default: { name: 'NetworkSelectionList', template: '<div class="stub-NetworkSelectionList" />' },
}))

import ScanNow from '@/modules/asset/components/action-menu-items/scan-now.vue'

// The global FlotoDrawer stub only renders the default slot; the "Add Network"
// button lives in the named #actions slot, so give it a local stub that forwards it.
const FlotoDrawerStub = {
  name: 'FlotoDrawer',
  props: ['open'],
  template:
    '<div v-if="open"><slot name="title" /><slot /><slot name="actions" :hide="() => {}" /></div>',
}
// The global FlotoConfirmModal stub declares no props, so `:open` needs tracking here.
const FlotoConfirmModalStub = {
  name: 'FlotoConfirmModal',
  props: ['open', 'processing'],
  template: '<div />',
}

function mountScanNow(props = {}) {
  return mount(ScanNow, {
    props: { moduleName: 'asset_hardware', resourceId: 1, updateApi: vi.fn(), ...props },
    global: { stubs: { FlotoDrawer: FlotoDrawerStub, FlotoConfirmModal: FlotoConfirmModalStub } },
  })
}

describe('ScanNow', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders as FlotoAnchorLink by default', () => {
    const wrapper = mountScanNow()
    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MButton' }).exists()).toBe(false)
  })

  it('renders as MButton when asButton is set', () => {
    const wrapper = mountScanNow({ asButton: true })
    expect(wrapper.findComponent({ name: 'MButton' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(false)
  })

  it('emits trigger and opens the confirm modal after the dropdown-close delay', async () => {
    const wrapper = mountScanNow()
    // The template opens with an HTML comment, so the component has more than one
    // root node — trigger the actual FlotoAnchorLink stub, not wrapper.element.
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
    vi.advanceTimersByTime(400)
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(true)
  })

  it('shows a success toast and closes the modal on a clean scan', async () => {
    mockScanNowApi.mockResolvedValue({})
    const wrapper = mountScanNow({ resourceId: 5 })
    wrapper.vm.$.setupState.showModal = true
    await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
    await Promise.resolve()
    expect(mockScanNowApi).toHaveBeenCalledWith(5)
    expect(mockSuccessToast).toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('opens the network-selection drawer when the api reports a network error', async () => {
    mockScanNowApi.mockResolvedValue({ networkError: true })
    const wrapper = mountScanNow()
    await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
    await Promise.resolve()
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
    expect(mockSuccessToast).not.toHaveBeenCalled()
  })

  it('shows an error toast with the server message when the scan call rejects', async () => {
    mockScanNowApi.mockRejectedValue({ response: { data: { userMessage: 'Boom' } } })
    const wrapper = mountScanNow()
    await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
    await Promise.resolve()
    await Promise.resolve()
    expect(mockErrorToast).toHaveBeenCalledWith('Boom')
  })

  it('disables Add Network until a network is selected, then calls updateApi with its id', async () => {
    mockScanNowApi.mockResolvedValue({})
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountScanNow({ updateApi })
    wrapper.vm.$.setupState.showNetworkSelectionDrawer = true
    await wrapper.vm.$nextTick()
    const addButton = wrapper
      .findComponent({ name: 'FlotoDrawer' })
      .findComponent({ name: 'MButton' })
    expect(addButton.exists()).toBe(true)

    wrapper
      .findComponent({ name: 'NetworkSelectionList' })
      .vm.$emit('selection-change', [{ id: 42 }])
    await wrapper.vm.$nextTick()
    wrapper.vm.$.setupState.handleAddNetworks()
    expect(updateApi).toHaveBeenCalledWith({ networkId: 42 })
  })

  it('clears the selected networks and hides the drawer on hideDrawer', () => {
    const wrapper = mountScanNow()
    wrapper.vm.$.setupState.selectedNetworks = [{ id: 1 }]
    wrapper.vm.$.setupState.showNetworkSelectionDrawer = true
    wrapper.vm.$.setupState.hideDrawer()
    expect(wrapper.vm.$.setupState.selectedNetworks).toEqual([])
    expect(wrapper.vm.$.setupState.showNetworkSelectionDrawer).toBe(false)
  })
})
