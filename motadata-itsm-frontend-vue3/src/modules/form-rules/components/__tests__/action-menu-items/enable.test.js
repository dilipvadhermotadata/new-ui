import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k })),
}))

import FormRuleEnable from '../../action-menu-items/enable.vue'

describe('FormRuleEnable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(FormRuleEnable, {
      props: {},
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with showModal=false', () => {
    const wrapper = shallowMountWithPlugins(FormRuleEnable, {
      props: {},
    })
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('triggerAction emits trigger', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(FormRuleEnable, {
      props: {},
    })
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.useRealTimers()
  })

  it('handleConfirmAction emits done', async () => {
    const wrapper = shallowMountWithPlugins(FormRuleEnable, {
      props: {},
    })
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction closes modal when no handleEnableItems', async () => {
    const wrapper = shallowMountWithPlugins(FormRuleEnable, {
      props: {},
    })
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction calls handleEnableItems when provided', async () => {
    const handleEnableItems = vi.fn().mockResolvedValue({})
    const wrapper = shallowMountWithPlugins(FormRuleEnable, {
      props: { handleEnableItems },
    })
    await wrapper.vm.handleConfirmAction()
    await flushPromises()
    expect(handleEnableItems).toHaveBeenCalled()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('emits done AFTER handleEnableItems resolves, not before', async () => {
    // Regression for bulk-enable refresh race (Improvement 40566): emitting
    // done before the API resolved caused the parent refreshList to fetch
    // stale state.
    let resolveApi
    const apiPromise = new Promise((resolve) => {
      resolveApi = resolve
    })
    const handleEnableItems = vi.fn(() => apiPromise)
    const wrapper = shallowMountWithPlugins(FormRuleEnable, {
      props: { handleEnableItems },
    })

    wrapper.vm.handleConfirmAction()
    await flushPromises()

    // API is still pending — done must NOT have been emitted yet.
    expect(handleEnableItems).toHaveBeenCalled()
    expect(wrapper.emitted('done')).toBeFalsy()

    resolveApi({})
    await flushPromises()

    expect(wrapper.emitted('done')).toBeTruthy()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

})
