import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import Archive from '../archive.vue'

const mountArchive = (moduleName = 'agent') =>
  shallowMount(Archive, {
    props: { moduleName, handleArchiveItems: vi.fn().mockResolvedValue({}) },
  })

describe('Discovery Archive action-menu-item', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // BugHunt #367: the dialog stays mounted, so an unticked toggle leaked into the next archive
  it('restores archiveEndPointScope to its default when the dialog is reopened', () => {
    const wrapper = mountArchive()
    const state = wrapper.vm.$.setupState

    state.triggerAction()
    vi.advanceTimersByTime(400)
    state.archiveEndPointScope = false
    state.showModal = false

    state.triggerAction()
    vi.advanceTimersByTime(400)

    expect(state.archiveEndPointScope).toBe(true)
    expect(state.showModal).toBe(true)
  })

  it('emits trigger and waits 400ms before opening', () => {
    const wrapper = mountArchive()
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })
})
