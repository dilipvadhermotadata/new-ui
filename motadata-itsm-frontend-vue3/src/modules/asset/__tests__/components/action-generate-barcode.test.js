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

import GenerateBarcode from '../../components/action-menu-items/generate-barcode.vue'

describe('GenerateBarcode', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
  }

  const createWrapper = (props = {}) => {
    return shallowMount(GenerateBarcode, {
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
    expect(wrapper.vm.$options.name).toBe('GenerateBarcode')
  })

  it('renders FlotoAnchorLink', () => {
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(anchor.exists()).toBe(true)
  })

  it('renders MIcon with barcode icon', () => {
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

  it('shows modal after timeout on triggerAction', () => {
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

  it('closes modal when no handleGenerateBarcode provided', () => {
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('calls handleGenerateBarcode when provided', async () => {
    const handleGenerateBarcode = vi.fn().mockResolvedValue()
    wrapper = createWrapper({ handleGenerateBarcode })
    await wrapper.vm.handleConfirmAction()
    expect(handleGenerateBarcode).toHaveBeenCalled()
  })

  it('sets processing=true when handleGenerateBarcode is called', async () => {
    let resolvePromise
    const handleGenerateBarcode = vi.fn().mockReturnValue(
      new Promise((r) => {
        resolvePromise = r
      })
    )
    wrapper = createWrapper({ handleGenerateBarcode })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise()
    await vi.dynamicImportSettled()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
    wrapper.vm.showModal = true
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('cancel')
    expect(wrapper.vm.showModal).toBe(false)
  })
})
