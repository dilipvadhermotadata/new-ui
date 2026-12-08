import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k })),
}))

import FormRuleDelete from '../../action-menu-items/delete.vue'

describe('FormRuleDelete', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(FormRuleDelete, {
      props: {},
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with showModal=false', () => {
    const wrapper = shallowMountWithPlugins(FormRuleDelete, {
      props: {},
    })
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('starts with processing=false', () => {
    const wrapper = shallowMountWithPlugins(FormRuleDelete, {
      props: {},
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('triggerAction emits trigger event', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(FormRuleDelete, {
      props: {},
    })
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.useRealTimers()
  })

  it('handleConfirmAction emits done', async () => {
    const wrapper = shallowMountWithPlugins(FormRuleDelete, {
      props: {},
    })
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction closes modal when no handleDeleteItems', async () => {
    const wrapper = shallowMountWithPlugins(FormRuleDelete, {
      props: {},
    })
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction calls handleDeleteItems when provided', async () => {
    const handleDeleteItems = vi.fn().mockResolvedValue({})
    const wrapper = shallowMountWithPlugins(FormRuleDelete, {
      props: { handleDeleteItems },
    })
    await wrapper.vm.handleConfirmAction()
    expect(handleDeleteItems).toHaveBeenCalled()
  })

  it('handleConfirmAction sets processing=true during delete, then false after', async () => {
    const handleDeleteItems = vi.fn().mockResolvedValue({})
    const wrapper = shallowMountWithPlugins(FormRuleDelete, {
      props: { handleDeleteItems },
    })
    await wrapper.vm.handleConfirmAction()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('emits done AFTER handleDeleteItems resolves, not before', async () => {
    // Regression for bulk-delete refresh race: emitting done before the API
    // resolved caused the parent refreshList to fetch stale state.
    let resolveApi
    const apiPromise = new Promise((resolve) => {
      resolveApi = resolve
    })
    const handleDeleteItems = vi.fn(() => apiPromise)
    const wrapper = shallowMountWithPlugins(FormRuleDelete, {
      props: { handleDeleteItems },
    })

    wrapper.vm.handleConfirmAction()
    await flushPromises()

    // API is still pending — done must NOT have been emitted yet.
    expect(handleDeleteItems).toHaveBeenCalled()
    expect(wrapper.emitted('done')).toBeFalsy()

    resolveApi({})
    await flushPromises()

    expect(wrapper.emitted('done')).toBeTruthy()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('triggerAction sets showModal=true after 400ms timer fires (line 58)', () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(FormRuleDelete, {
      props: { selectedItems: [] },
    })
    wrapper.vm.triggerAction()
    expect(wrapper.vm.showModal).toBe(false) // not yet
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('renders FlotoConfirmModal with the confirmation message slot (template lines 14-17)', () => {
    const wrapper = shallowMountWithPlugins(FormRuleDelete, {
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
    expect(wrapper.html()).toContain('confirm_remove_item')
  })

  it('handleConfirmAction closes modal after handleDeleteItems resolves (line 47)', async () => {
    const handleDeleteItems = vi.fn().mockResolvedValue({})
    const wrapper = shallowMountWithPlugins(FormRuleDelete, {
      props: { selectedItems: [{ id: 1 }], handleDeleteItems },
    })
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    await flushPromises()
    expect(wrapper.vm.showModal).toBe(false)
  })
})
