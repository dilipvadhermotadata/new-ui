import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

import Restore from '../../components/action-menu-items/restore.vue'

describe('Restore', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
  }

  const createWrapper = (props = {}) => {
    return shallowMount(Restore, {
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
    expect(wrapper.vm.$options.name).toBe('Unarchive')
  })

  it('renders FlotoAnchorLink', () => {
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(anchor.exists()).toBe(true)
  })

  it('renders MIcon', () => {
    const icon = wrapper.findComponent({ name: 'MIcon' })
    expect(icon.exists()).toBe(true)
  })

  it('renders FlotoConfirmModal', () => {
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    expect(modal.exists()).toBe(true)
  })

  it('showModal is false initially', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('processing is false initially', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('emits trigger on triggerAction', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('shows modal after 400ms on triggerAction', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('emits done on handleConfirmAction', () => {
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('closes modal when no handleRestoreItems provided', () => {
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('calls handleRestoreItems when provided', async () => {
    const handleRestoreItems = vi.fn().mockResolvedValue()
    wrapper = createWrapper({ handleRestoreItems })
    await wrapper.vm.handleConfirmAction()
    expect(handleRestoreItems).toHaveBeenCalled()
  })

  it('sets processing=true when handleRestoreItems is running', async () => {
    let resolvePromise
    const handleRestoreItems = vi.fn().mockReturnValue(
      new Promise((r) => {
        resolvePromise = r
      })
    )
    wrapper = createWrapper({ handleRestoreItems })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise()
    await vi.dynamicImportSettled()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('closes modal on finally', async () => {
    const handleRestoreItems = vi.fn().mockResolvedValue()
    wrapper = createWrapper({ handleRestoreItems })
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
    wrapper.vm.showModal = true
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('cancel')
    expect(wrapper.vm.showModal).toBe(false)
  })
})
