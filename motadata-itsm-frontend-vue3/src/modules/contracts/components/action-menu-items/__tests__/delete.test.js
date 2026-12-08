import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
  }),
}))

import DeleteAction from '../delete.vue'

describe('DeleteAction', () => {
  const defaultProps = {
    moduleName: 'contract',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const mountComponent = (options = {}) =>
    shallowMount(DeleteAction, {
      global: { plugins: [createPinia()] },
      props: { ...defaultProps },
      ...options,
    })

  it('renders with required moduleName prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts moduleName as a required string prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('moduleName')).toBe('contract')
  })

  it('accepts handleDeleteItems as an optional function prop', () => {
    const handler = vi.fn().mockResolvedValue()
    const wrapper = mountComponent({
      props: { ...defaultProps, handleDeleteItems: handler },
    })
    expect(wrapper.props('handleDeleteItems')).toBe(handler)
  })

  describe('triggerAction', () => {
    it('emits trigger event when clicked', async () => {
      const wrapper = mountComponent()
      wrapper.vm.triggerAction()
      expect(wrapper.emitted('trigger')).toHaveLength(1)
    })

    it('sets showModal to true after setTimeout', async () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.showModal).toBe(false)

      wrapper.vm.triggerAction()

      // Before timeout, modal should not be open
      expect(wrapper.vm.showModal).toBe(false)

      // Advance timers
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.showModal).toBe(true)
    })
  })

  describe('handleConfirmAction', () => {
    it('emits done event', async () => {
      const wrapper = mountComponent()
      wrapper.vm.handleConfirmAction()
      expect(wrapper.emitted('done')).toHaveLength(1)
    })

    it('calls handleDeleteItems when provided and closes modal on resolve', async () => {
      const handleDeleteItems = vi.fn().mockResolvedValue()
      const wrapper = mountComponent({
        props: { ...defaultProps, handleDeleteItems },
      })

      // Open modal first
      wrapper.vm.triggerAction()
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.showModal).toBe(true)

      wrapper.vm.handleConfirmAction()

      expect(handleDeleteItems).toHaveBeenCalled()
      expect(wrapper.emitted('done')).toHaveLength(1)

      // Wait for promise to resolve
      await handleDeleteItems()
      await wrapper.vm.$nextTick()

      // Modal should be closed after promise resolves
      expect(wrapper.vm.showModal).toBe(false)
    })

    it('closes modal when no handleDeleteItems is provided', async () => {
      const wrapper = mountComponent()

      // Open modal first
      wrapper.vm.triggerAction()
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.showModal).toBe(true)

      wrapper.vm.handleConfirmAction()
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.showModal).toBe(false)
    })
  })
})
