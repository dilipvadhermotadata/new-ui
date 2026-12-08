import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import Archive from '../archive.vue'

const mountArchive = () =>
  shallowMount(Archive, {
    props: { moduleName: 'asset_hardware', handleArchiveItems: vi.fn().mockResolvedValue({}) },
  })

describe('Asset Archive action-menu-item', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // BugHunt #367: the dialog stays mounted, so an unticked toggle leaked into the next archive
  it('restores archiveAgent to its default when the dialog is reopened', () => {
    const wrapper = mountArchive()
    const state = wrapper.vm.$.setupState

    state.triggerAction()
    vi.advanceTimersByTime(400)
    state.archiveAgent = false
    state.showModal = false

    state.triggerAction()
    vi.advanceTimersByTime(400)

    expect(state.archiveAgent).toBe(true)
    expect(state.showModal).toBe(true)
  })

  it('does not open the dialog before the 400ms dropdown-close delay', () => {
    const wrapper = mountArchive()
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })
})
