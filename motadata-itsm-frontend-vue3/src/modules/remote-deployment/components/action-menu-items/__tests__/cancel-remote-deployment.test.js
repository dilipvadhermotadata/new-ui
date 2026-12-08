import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CancelRemoteDeployment from '../cancel-remote-deployment.vue'

describe('action-menu-items/cancel-remote-deployment.vue', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })
  afterEach(() => vi.useRealTimers())

  it('mounts with required moduleName', () => {
    const w = shallowMountWithPlugins(CancelRemoteDeployment, {
      props: { moduleName: 'patch_remote_deployment' },
    })
    expect(w.exists()).toBe(true)
  })

  it('triggerAction emits "trigger" and opens modal after 400ms', () => {
    const w = shallowMountWithPlugins(CancelRemoteDeployment, {
      props: { moduleName: 'patch_remote_deployment' },
    })
    w.vm.$.setupState.triggerAction()
    expect(w.emitted('trigger')).toBeTruthy()
    expect(w.vm.$.setupState.showModal).toBe(false)
    vi.advanceTimersByTime(400)
    expect(w.vm.$.setupState.showModal).toBe(true)
  })

  it('handleConfirmAction calls updateApi with cancelled stage and toggles processing', async () => {
    const updateApi = vi.fn(() => Promise.resolve())
    const w = shallowMountWithPlugins(CancelRemoteDeployment, {
      props: { moduleName: 'patch_remote_deployment', updateApi },
    })
    w.vm.$.setupState.showModal = true
    const p = w.vm.$.setupState.handleConfirmAction({ note: 'test' })
    expect(w.vm.$.setupState.showModal).toBe(false)
    expect(w.vm.$.setupState.processing).toBe(true)
    await p
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith({ note: 'test', remoteDeployStage: 'cancelled' })
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  it('handleConfirmAction without updateApi resolves with no-op', async () => {
    const w = shallowMountWithPlugins(CancelRemoteDeployment, {
      props: { moduleName: 'patch_remote_deployment' },
    })
    await w.vm.$.setupState.handleConfirmAction()
    await flushPromises()
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  it('handleConfirmAction handles missing data argument', async () => {
    const updateApi = vi.fn(() => Promise.resolve())
    const w = shallowMountWithPlugins(CancelRemoteDeployment, {
      props: { moduleName: 'patch_remote_deployment', updateApi },
    })
    await w.vm.$.setupState.handleConfirmAction()
    expect(updateApi).toHaveBeenCalledWith({ remoteDeployStage: 'cancelled' })
  })

  it('handleNoteAdded delegates to handleConfirmAction with the note data', async () => {
    const updateApi = vi.fn(() => Promise.resolve())
    const w = shallowMountWithPlugins(CancelRemoteDeployment, {
      props: { moduleName: 'patch_remote_deployment', updateApi },
    })
    await w.vm.$.setupState.handleNoteAdded({ note: 'reason' })
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith({ note: 'reason', remoteDeployStage: 'cancelled' })
  })

  it('handleNoteAdded tolerates noteDrawer ref being null', async () => {
    const updateApi = vi.fn(() => Promise.resolve())
    const w = shallowMountWithPlugins(CancelRemoteDeployment, {
      props: { moduleName: 'patch_remote_deployment', updateApi },
    })
    await w.vm.$.setupState.handleNoteAdded({})
    await flushPromises()
    expect(updateApi).toHaveBeenCalled()
  })
})
