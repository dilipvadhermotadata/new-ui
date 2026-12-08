import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import ScanExistingSoftwareBtn from '../scan-existing-software-btn.vue'

describe('ScanExistingSoftwareBtn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (props = {}) =>
    shallowMount(ScanExistingSoftwareBtn, {
      props,
      global: { plugins: [createPinia()] },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('showModal is initially false', () => {
    expect(mountComponent().vm.$.setupState.showModal).toBe(false)
  })

  it('processing is initially false', () => {
    expect(mountComponent().vm.$.setupState.processing).toBe(false)
  })

  it('triggerAction emits trigger', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('triggerAction sets showModal to true after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.triggerAction()
    vi.advanceTimersByTime(500)
    expect(state.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirmAction emits done', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction closes modal when no handleScanExistingSoftware', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.showModal = true
    state.handleConfirmAction()
    expect(state.showModal).toBe(false)
  })

  it('handleConfirmAction calls handleScanExistingSoftware if provided', async () => {
    const handleScanExistingSoftware = vi.fn(() => Promise.resolve())
    const wrapper = mountComponent({ handleScanExistingSoftware })
    await wrapper.vm.$.setupState.handleConfirmAction()
    expect(handleScanExistingSoftware).toHaveBeenCalled()
  })

  it('handleConfirmAction sets processing to false on success', async () => {
    const handleScanExistingSoftware = vi.fn(() => Promise.resolve())
    const wrapper = mountComponent({ handleScanExistingSoftware })
    wrapper.vm.$.setupState.handleConfirmAction()
    // Flush all microtasks so the inner promise chain settles
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('handleConfirmAction closes modal on scan success', async () => {
    const handleScanExistingSoftware = vi.fn(() => Promise.resolve())
    const wrapper = mountComponent({ handleScanExistingSoftware })
    const state = wrapper.vm.$.setupState
    state.showModal = true
    state.handleConfirmAction()
    await new Promise((r) => setTimeout(r, 0))
    expect(state.showModal).toBe(false)
  })

  it('handleConfirmAction closes modal in finally block on failure', async () => {
    const handleScanExistingSoftware = vi.fn(() => Promise.reject(new Error('fail')))
    const wrapper = mountComponent({ handleScanExistingSoftware })
    const state = wrapper.vm.$.setupState
    state.showModal = true
    state.handleConfirmAction()
    await new Promise((r) => setTimeout(r, 0))
    expect(state.showModal).toBe(false)
  })
})
