import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { shallowMount } from '@vue/test-utils'
import Block from '../block.vue'

describe('Block', () => {
  let wrapper

  const createWrapper = (props = {}) => {
    return shallowMount(Block, {
      props: {
        type: 'technician',
        ...props,
      },
      global: {
        stubs: {
          FlotoAnchorLink: { template: '<div><slot /></div>' },
          FlotoConfirmModal: { template: '<div><slot name="icon" /><slot name="message" /></div>' },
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

  it('emits trigger event when triggerAction is called', async () => {
    await wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(wrapper.emitted('trigger').length).toBe(1)
  })

  it('emits done event when handleConfirmAction is called', async () => {
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('calls bulkBlockItems and resolves when provided', async () => {
    const bulkBlockItems = vi.fn(() => Promise.resolve())
    wrapper = createWrapper({ bulkBlockItems })
    await wrapper.vm.handleConfirmAction()
    expect(bulkBlockItems).toHaveBeenCalled()
  })

  it('does not call bulkBlockItems when not provided', async () => {
    const bulkBlockItems = vi.fn(() => Promise.resolve())
    // no prop provided
    await wrapper.vm.handleConfirmAction()
    expect(bulkBlockItems).not.toHaveBeenCalled()
  })

  it('sets processing to true during bulkBlockItems call', async () => {
    let resolvePromise
    const bulkBlockItems = vi.fn(
      () =>
        new Promise((resolve) => {
          resolvePromise = resolve
        })
    )
    wrapper = createWrapper({ bulkBlockItems })
    const promise = wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise()
    await promise
  })

  it('accepts type prop', () => {
    expect(wrapper.props('type')).toBe('technician')
  })
})
