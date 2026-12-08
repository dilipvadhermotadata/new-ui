import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => k, tc: (k) => k }),
}))

import { shallowMount } from '@vue/test-utils'
import Delete from '../delete.vue'

describe('Delete', () => {
  let wrapper

  const createWrapper = (props = {}) => {
    return shallowMount(Delete, {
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

  it('calls bulkDeleteItems when provided', async () => {
    const bulkDeleteItems = vi.fn(() => Promise.resolve())
    wrapper = createWrapper({ bulkDeleteItems })
    await wrapper.vm.handleConfirmAction()
    expect(bulkDeleteItems).toHaveBeenCalled()
  })

  it('does not call bulkDeleteItems when not provided', async () => {
    const bulkDeleteItems = vi.fn()
    await wrapper.vm.handleConfirmAction()
    expect(bulkDeleteItems).not.toHaveBeenCalled()
  })

  it('sets processing to true during bulkDeleteItems call', async () => {
    let resolvePromise
    const bulkDeleteItems = vi.fn(
      () =>
        new Promise((resolve) => {
          resolvePromise = resolve
        })
    )
    wrapper = createWrapper({ bulkDeleteItems })
    const promise = wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise()
    await promise
  })

  it('closes modal when no bulkDeleteItems and confirm is called', async () => {
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('accepts type prop', () => {
    expect(wrapper.props('type')).toBe('technician')
  })
})
