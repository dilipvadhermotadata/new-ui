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

import DeleteBarcode from '../../components/barcode/delete-barcode.vue'

describe('DeleteBarcode', () => {
  let wrapper

  const createWrapper = (props = {}) => {
    return shallowMount(DeleteBarcode, {
      props: { ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(wrapper.vm.$options.name).toBe('DeleteBarcode')
  })

  it('renders FlotoAnchorLink', () => {
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(anchor.exists()).toBe(true)
  })

  it('renders action menu text', () => {
    expect(wrapper.find('.action-menu-text').text()).toBe('remove_barcode')
  })

  it('renders FlotoConfirmModal', () => {
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    expect(modal.exists()).toBe(true)
  })

  it('renders MIcon with trash-alt icon', () => {
    const icon = wrapper.findComponent({ name: 'MIcon' })
    expect(icon.exists()).toBe(true)
  })

  it('emits trigger and shows modal after timeout on triggerAction', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('emits done on confirm action', () => {
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('calls handleDeleteBarcode when provided', () => {
    const mockAction = vi.fn().mockResolvedValue({})
    wrapper = createWrapper({ handleDeleteBarcode: mockAction })
    wrapper.vm.handleConfirmAction()
    expect(mockAction).toHaveBeenCalled()
  })

  it('sets processing to true when handleDeleteBarcode is called', () => {
    const mockAction = vi.fn().mockResolvedValue({})
    wrapper = createWrapper({ handleDeleteBarcode: mockAction })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('closes modal when handleDeleteBarcode is not provided', () => {
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('initializes showModal as false', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('initializes processing as false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleConfirmAction resolves and resets processing after handleDeleteBarcode', async () => {
    const handleDeleteBarcode = vi.fn().mockResolvedValue({})
    wrapper = createWrapper({ handleDeleteBarcode })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    await vi.waitFor(() => {
      expect(wrapper.vm.processing).toBe(false)
      expect(wrapper.vm.showModal).toBe(false)
    })
  })
})

describe('DeleteBarcode - cancel handler', () => {
  it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
    const wrapper = shallowMount(DeleteBarcode, {
      props: { resourceId: 1 },
    })
    wrapper.vm.showModal = true
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('cancel')
    expect(wrapper.vm.showModal).toBe(false)
  })
})
