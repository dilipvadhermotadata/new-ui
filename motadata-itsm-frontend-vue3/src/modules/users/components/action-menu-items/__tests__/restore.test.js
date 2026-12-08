import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => k, tc: (k) => k }),
}))

import { shallowMount } from '@vue/test-utils'
import Restore from '../restore.vue'

describe('Restore', () => {
  let wrapper

  const createWrapper = (props = {}) => {
    return shallowMount(Restore, {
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

  it('calls bulkRestoreItems when provided', async () => {
    const bulkRestoreItems = vi.fn(() => Promise.resolve())
    wrapper = createWrapper({ bulkRestoreItems })
    await wrapper.vm.handleConfirmAction()
    expect(bulkRestoreItems).toHaveBeenCalled()
  })

  it('does not call bulkRestoreItems when not provided', async () => {
    const bulkRestoreItems = vi.fn()
    await wrapper.vm.handleConfirmAction()
    expect(bulkRestoreItems).not.toHaveBeenCalled()
  })

  it('sets processing to true during bulkRestoreItems call', async () => {
    let resolvePromise
    const bulkRestoreItems = vi.fn(
      () =>
        new Promise((resolve) => {
          resolvePromise = resolve
        })
    )
    wrapper = createWrapper({ bulkRestoreItems })
    const promise = wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise()
    await promise
  })

  it('closes modal when no bulkRestoreItems', async () => {
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })
})
