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

import BulkReconcile from '../../components/action-menu-items/bulk-reconcile.vue'

describe('BulkReconcile', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
  }

  const createWrapper = (props = {}) => {
    return shallowMount(BulkReconcile, {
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
    expect(wrapper.vm.$options.name).toBe('BulkReconcile')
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

  it('shows modal after 400ms timeout on triggerAction', () => {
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

  it('closes modal when no handleReconcileAsset provided', () => {
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('calls handleReconcileAsset when provided', async () => {
    const handleReconcileAsset = vi.fn().mockResolvedValue()
    wrapper = createWrapper({ handleReconcileAsset })
    await wrapper.vm.handleConfirmAction()
    expect(handleReconcileAsset).toHaveBeenCalled()
  })

  it('sets processing=true during handleReconcileAsset execution', async () => {
    let resolvePromise
    const handleReconcileAsset = vi.fn().mockReturnValue(
      new Promise((r) => {
        resolvePromise = r
      })
    )
    wrapper = createWrapper({ handleReconcileAsset })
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

  it('handleConfirmAction resets state on finally even when handleReconcileAsset rejects', async () => {
    const handleReconcileAsset = vi.fn().mockRejectedValue(new Error('fail'))
    wrapper = createWrapper({ handleReconcileAsset })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    await vi.dynamicImportSettled()
    expect(wrapper.vm.showModal).toBe(false)
    expect(wrapper.vm.processing).toBe(false)
  })
})
