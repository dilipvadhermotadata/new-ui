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

import ExcludeIncludeFromScan from '../../components/action-menu-items/exclude-include-from-scan.vue'

describe('ExcludeIncludeFromScan', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
    asset: { id: 1, name: 'Test Asset', excludedFromScan: false },
  }

  const createWrapper = (props = {}) => {
    return shallowMount(ExcludeIncludeFromScan, {
      props: { ...defaultProps, ...props },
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
    expect(wrapper.vm.$options.name).toBe('ExcludeIncludeFromScan')
  })

  it('renders FlotoAnchorLink', () => {
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(anchor.exists()).toBe(true)
  })

  it('shows exclude_from_scan text when asset is not excluded', () => {
    expect(wrapper.find('.action-menu-text').text()).toBe('exclude_from_scan')
  })

  it('shows include_in_scan text when asset is excluded', () => {
    wrapper = createWrapper({ asset: { id: 1, excludedFromScan: true } })
    expect(wrapper.find('.action-menu-text').text()).toBe('include_in_scan')
  })

  it('emits trigger on click and shows modal after timeout', async () => {
    vi.useFakeTimers()
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    await anchor.vm.$emit('click')
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('emits done on confirm action', () => {
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('calls handleExcludeIncludeAction prop when provided', async () => {
    const mockAction = vi.fn().mockResolvedValue({})
    wrapper = createWrapper({ handleExcludeIncludeAction: mockAction })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(mockAction).toHaveBeenCalled()
  })

  it('closes modal when handleExcludeIncludeAction is not provided', () => {
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('renders FlotoConfirmModal', () => {
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    expect(modal.exists()).toBe(true)
  })

  it('triggerAction emits trigger and shows modal after timeout', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })
})

describe('ExcludeIncludeFromScan - cancel handler', () => {
  it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
    const wrapper = shallowMount(ExcludeIncludeFromScan, {
      props: { moduleName: 'asset_hardware', asset: { id: 1, excludedFromScan: false } },
    })
    wrapper.vm.showModal = true
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('cancel')
    expect(wrapper.vm.showModal).toBe(false)
  })
})
