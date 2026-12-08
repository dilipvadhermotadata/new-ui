import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import SyncWarranty from '../sync-warranty.vue'

const mountSync = () =>
  shallowMount(SyncWarranty, {
    props: { moduleName: 'asset_hardware', handleSyncWarranty: vi.fn().mockResolvedValue({}) },
  })

describe('Asset SyncWarranty action-menu-item', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // BugHunt #367: the dialog stays mounted, so the previous sync option leaked into the next run
  it('clears the selected warranty sync option when the dialog is reopened', () => {
    const wrapper = mountSync()
    const state = wrapper.vm.$.setupState

    state.triggerAction()
    vi.advanceTimersByTime(400)
    state.formData.warrantySyncId = 5
    state.showModal = false

    state.triggerAction()
    vi.advanceTimersByTime(400)

    expect(state.formData.warrantySyncId).toBeUndefined()
    expect(state.showModal).toBe(true)
  })

  it('emits trigger and waits 400ms before opening', () => {
    const wrapper = mountSync()
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })
})
