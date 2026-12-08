import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import DeleteAction from '../delete.vue'

describe('action-menu-items/delete.vue', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })
  afterEach(() => vi.useRealTimers())

  it('mounts with required moduleName', () => {
    const w = shallowMountWithPlugins(DeleteAction, {
      props: { moduleName: 'patch_remote_deployment' },
    })
    expect(w.exists()).toBe(true)
  })

  it('triggerAction emits "trigger" and opens modal after 400ms', () => {
    const w = shallowMountWithPlugins(DeleteAction, {
      props: { moduleName: 'patch_remote_deployment' },
    })
    w.vm.$.setupState.triggerAction()
    expect(w.emitted('trigger')).toBeTruthy()
    expect(w.vm.$.setupState.showModal).toBe(false)
    vi.advanceTimersByTime(400)
    expect(w.vm.$.setupState.showModal).toBe(true)
  })

  it('handleConfirmAction emits "done" and invokes handleDeleteItems with processing toggle', async () => {
    const handle = vi.fn(() => Promise.resolve())
    const w = shallowMountWithPlugins(DeleteAction, {
      props: { moduleName: 'patch_remote_deployment', handleDeleteItems: handle },
    })
    w.vm.$.setupState.showModal = true
    w.vm.$.setupState.handleConfirmAction()
    expect(w.emitted('done')).toBeTruthy()
    expect(handle).toHaveBeenCalled()
    expect(w.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(w.vm.$.setupState.processing).toBe(false)
    expect(w.vm.$.setupState.showModal).toBe(false)
  })

  it('handleConfirmAction without handleDeleteItems just closes modal', () => {
    const w = shallowMountWithPlugins(DeleteAction, {
      props: { moduleName: 'patch_remote_deployment' },
    })
    w.vm.$.setupState.showModal = true
    w.vm.$.setupState.handleConfirmAction()
    expect(w.emitted('done')).toBeTruthy()
    expect(w.vm.$.setupState.showModal).toBe(false)
  })
})
