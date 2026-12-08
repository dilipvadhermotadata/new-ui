/**
 * Test type: Component
 * Covers: components/endpoint-scope/bulk-scan.vue — confirm-modal driven
 * bulk scan action (trigger → confirm → bulkScan fn, processing state).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k })),
}))

import BulkScan from '../bulk-scan.vue'

describe('BulkScan', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const createWrapper = (props = {}) =>
    shallowMountWithPlugins(BulkScan, {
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

  it('handleConfirmAction closes the modal when no bulkScan fn is provided', () => {
    const wrapper = createWrapper()
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction calls bulkScan, then resets processing and closes the modal', async () => {
    const bulkScan = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ bulkScan })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(bulkScan).toHaveBeenCalledTimes(1)
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('resets processing and closes the modal even when bulkScan rejects', async () => {
    const bulkScan = vi.fn().mockRejectedValue(new Error('fail'))
    const wrapper = createWrapper({ bulkScan })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.showModal).toBe(false)
  })
})
