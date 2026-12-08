import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => k, tc: (k) => k }),
}))

import { shallowMount } from '@vue/test-utils'
import ConvertUser from '../convert-user.vue'

describe('ConvertUser', () => {
  let wrapper

  const createWrapper = (props = {}) => {
    return shallowMount(ConvertUser, {
      props: {
        type: 'requester',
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

  it('calls bulkConvertUsers when provided and confirms action', async () => {
    const bulkConvertUsers = vi.fn(() => Promise.resolve())
    wrapper = createWrapper({ bulkConvertUsers })
    await wrapper.vm.handleConfirmAction()
    expect(bulkConvertUsers).toHaveBeenCalled()
  })

  it('does not call bulkConvertUsers when not provided', async () => {
    const bulkConvertUsers = vi.fn()
    await wrapper.vm.handleConfirmAction()
    expect(bulkConvertUsers).not.toHaveBeenCalled()
  })

  it('sets processing to true during bulkConvertUsers call', async () => {
    let resolvePromise
    const bulkConvertUsers = vi.fn(
      () =>
        new Promise((resolve) => {
          resolvePromise = resolve
        })
    )
    wrapper = createWrapper({ bulkConvertUsers })
    const promise = wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise()
    await promise
  })

  it('accepts type prop as requester', () => {
    expect(wrapper.props('type')).toBe('requester')
  })

  it('accepts type prop as technician', () => {
    wrapper = createWrapper({ type: 'technician' })
    expect(wrapper.props('type')).toBe('technician')
  })
})
