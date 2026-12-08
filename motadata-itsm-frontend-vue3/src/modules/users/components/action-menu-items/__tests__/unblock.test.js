import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => k, tc: (k) => k }),
}))

import { shallowMount } from '@vue/test-utils'
import Unblock from '../unblock.vue'

describe('Unblock', () => {
  let wrapper

  const createWrapper = (props = {}) => {
    return shallowMount(Unblock, {
      props: {
        type: 'technician',
        ...props,
      },
      global: {
        stubs: {
          FlotoAnchorLink: { template: '<div><slot /></div>' },
          FlotoConfirmModal: {
            template: '<div><slot name="icon" /><slot name="message" /></div>',
          },
          MIcon: { template: '<span />' },
        },
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with modal closed', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('emits trigger event when triggerAction is called', async () => {
    await wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('emits done event when handleConfirmAction is called', async () => {
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('calls bulkUnblockItems when provided', async () => {
    const bulkUnblockItems = vi.fn(() => Promise.resolve())
    wrapper = createWrapper({ bulkUnblockItems })
    await wrapper.vm.handleConfirmAction()
    expect(bulkUnblockItems).toHaveBeenCalled()
  })

  it('does not call bulkUnblockItems when not provided', async () => {
    const bulkUnblockItems = vi.fn()
    await wrapper.vm.handleConfirmAction()
    expect(bulkUnblockItems).not.toHaveBeenCalled()
  })

  it('sets processing to true during bulkUnblockItems call', async () => {
    let resolvePromise
    const bulkUnblockItems = vi.fn(
      () =>
        new Promise((resolve) => {
          resolvePromise = resolve
        })
    )
    wrapper = createWrapper({ bulkUnblockItems })
    const promise = wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise()
    await promise
  })

  it('closes modal when no bulkUnblockItems', async () => {
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('accepts requester type prop', () => {
    wrapper = createWrapper({ type: 'requester' })
    expect(wrapper.props('type')).toBe('requester')
  })
})
