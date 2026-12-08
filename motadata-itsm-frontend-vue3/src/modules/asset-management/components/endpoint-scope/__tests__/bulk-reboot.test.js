/**
 * Test type: Component
 * Covers: components/endpoint-scope/bulk-reboot.vue — confirm-modal driven
 * bulk reboot action (trigger → confirm → bulkReboot fn, processing state).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k })),
}))

import BulkReboot from '../bulk-reboot.vue'

describe('BulkReboot', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const createWrapper = (props = {}) =>
    shallowMountWithPlugins(BulkReboot, {
      props: { selectedItemIds: [1, 2], ...props },
    })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with showModal=false and processing=false', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.showModal).toBe(false)
    expect(wrapper.vm.processing).toBe(false)
  })

  it('triggerAction emits trigger', () => {
    vi.useFakeTimers()
    const wrapper = createWrapper()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.useRealTimers()
  })

  it('triggerAction opens the modal after the dropdown hide transition', () => {
    vi.useFakeTimers()
    const wrapper = createWrapper()
    wrapper.vm.triggerAction()
    expect(wrapper.vm.showModal).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirmAction emits done', () => {
    const wrapper = createWrapper()
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction closes the modal when no bulkReboot fn is provided', () => {
    const wrapper = createWrapper()
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction calls bulkReboot, then resets processing and closes the modal', async () => {
    const bulkReboot = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ bulkReboot })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(bulkReboot).toHaveBeenCalledTimes(1)
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('resets processing and closes the modal even when bulkReboot rejects', async () => {
    const bulkReboot = vi.fn().mockRejectedValue(new Error('fail'))
    const wrapper = createWrapper({ bulkReboot })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.showModal).toBe(false)
  })
})
