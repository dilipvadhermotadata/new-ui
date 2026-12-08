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

vi.mock('@components/data-picker/warranty-sync-picker.vue', () => ({
  default: {
    name: 'WarrantySyncPicker',
    template: '<div />',
    props: [
      'modelValue',
      'asInput',
      'searchable',
      'mandatory',
      'onlyEnabledAllowed',
      'moduleName',
      'allowClear',
    ],
  },
}))

import SyncWarranty from '../../components/action-menu-items/sync-warranty.vue'

describe('SyncWarranty', () => {
  let wrapper

  const mockHandleSyncWarranty = vi.fn().mockResolvedValue({})

  const defaultProps = {
    moduleName: 'asset_hardware',
    handleSyncWarranty: mockHandleSyncWarranty,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(SyncWarranty, {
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

  it('renders FlotoAnchorLink', () => {
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(anchor.exists()).toBe(true)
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

  it('formData is empty reactive object initially', () => {
    expect(wrapper.vm.formData).toEqual({})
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

  it('handleConfirmAction returns early when no warrantySyncId', () => {
    wrapper.vm.formData = {}
    wrapper.vm.handleConfirmAction()
    expect(mockHandleSyncWarranty).not.toHaveBeenCalled()
  })

  it('handleConfirmAction calls handleSyncWarranty with warrantySyncId', async () => {
    wrapper.vm.formData.warrantySyncId = 55
    await wrapper.vm.handleConfirmAction()
    expect(mockHandleSyncWarranty).toHaveBeenCalledWith(55)
  })

  it('emits done on successful sync', async () => {
    mockHandleSyncWarranty.mockResolvedValue({})
    wrapper.vm.formData.warrantySyncId = 55
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('closes modal on successful sync', async () => {
    mockHandleSyncWarranty.mockResolvedValue({})
    wrapper.vm.formData.warrantySyncId = 55
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('sets processing=true immediately when handleSyncWarranty is called', () => {
    let resolvePromise
    mockHandleSyncWarranty.mockReturnValue(
      new Promise((r) => {
        resolvePromise = r
      })
    )
    wrapper.vm.formData.warrantySyncId = 55
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise({})
  })

  it('closes modal on catch (rejected promise)', async () => {
    const rejectingFn = vi.fn().mockRejectedValue(new Error('fail'))
    wrapper = createWrapper({ handleSyncWarranty: rejectingFn })
    wrapper.vm.formData.warrantySyncId = 55
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    await vi.dynamicImportSettled()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
    wrapper.vm.showModal = true
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('cancel')
    expect(wrapper.vm.showModal).toBe(false)
  })
})
