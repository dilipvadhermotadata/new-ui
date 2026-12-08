import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k })),
}))

import FormRuleDisable from '../../action-menu-items/disable.vue'

describe('FormRuleDisable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(FormRuleDisable, {
      props: {},
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with showModal=false', () => {
    const wrapper = shallowMountWithPlugins(FormRuleDisable, {
      props: {},
    })
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('triggerAction emits trigger', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(FormRuleDisable, {
      props: {},
    })
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.useRealTimers()
  })

  it('handleConfirmAction emits done', async () => {
    const wrapper = shallowMountWithPlugins(FormRuleDisable, {
      props: {},
    })
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction closes modal when no handleDisableItems', async () => {
    const wrapper = shallowMountWithPlugins(FormRuleDisable, {
      props: {},
    })
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction calls handleDisableItems when provided', async () => {
    const handleDisableItems = vi.fn().mockResolvedValue({})
    const wrapper = shallowMountWithPlugins(FormRuleDisable, {
      props: { handleDisableItems },
    })
    await wrapper.vm.handleConfirmAction()
    await flushPromises()
    expect(handleDisableItems).toHaveBeenCalled()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('emits done AFTER handleDisableItems resolves, not before', async () => {
    // Regression for bulk-disable refresh race: emitting done before the API
    // resolved caused the parent refreshList to fetch stale state.
    let resolveApi
    const apiPromise = new Promise((resolve) => {
      resolveApi = resolve
    })
    const handleDisableItems = vi.fn(() => apiPromise)
    const wrapper = shallowMountWithPlugins(FormRuleDisable, {
      props: { handleDisableItems },
    })

    wrapper.vm.handleConfirmAction()
    await flushPromises()

    // API is still pending — done must NOT have been emitted yet.
    expect(handleDisableItems).toHaveBeenCalled()
    expect(wrapper.emitted('done')).toBeFalsy()

    resolveApi({})
    await flushPromises()

    expect(wrapper.emitted('done')).toBeTruthy()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('triggerAction sets showModal=true after 400ms timer fires (line 57-58)', () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(FormRuleDisable, {
      props: { selectedItems: [] },
    })
    wrapper.vm.triggerAction()
    expect(wrapper.vm.showModal).toBe(false) // not yet
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('renders FlotoConfirmModal with the confirmation message slot (template lines 14-17)', () => {
    const wrapper = shallowMountWithPlugins(FormRuleDisable, {
      props: { selectedItems: [{ id: 1 }] },
      global: {
        stubs: {
          FlotoConfirmModal: {
            template: '<div class="local-confirm"><slot name="icon" /><slot name="message" /></div>',
          },
        },
      },
    })
    expect(wrapper.find('.local-confirm').exists()).toBe(true)
    expect(wrapper.html()).toContain('confirm_disable_item')
  })

  it('handleConfirmAction closes modal after handleDisableItems resolves (line 47)', async () => {
    const handleDisableItems = vi.fn().mockResolvedValue({})
    const wrapper = shallowMountWithPlugins(FormRuleDisable, {
      props: { selectedItems: [{ id: 1 }], handleDisableItems },
    })
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    await flushPromises()
    expect(wrapper.vm.showModal).toBe(false)
  })
})
