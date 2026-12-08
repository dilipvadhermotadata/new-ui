import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const emitterOn = vi.fn()
const emitterOff = vi.fn()
vi.mock('@utils/emitter', () => ({
  default: { on: (...a) => emitterOn(...a), off: (...a) => emitterOff(...a) },
}))

import Archive from '../archive.vue'

describe('action-menu-items/archive.vue', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })
  afterEach(() => vi.useRealTimers())

  it('mounts with required moduleName', () => {
    const w = shallowMountWithPlugins(Archive, { props: { moduleName: 'patch_remote_deployment' } })
    expect(w.exists()).toBe(true)
  })

  it('emits "trigger" and shows modal after 400ms when triggerAction is invoked', async () => {
    const w = shallowMountWithPlugins(Archive, { props: { moduleName: 'patch_remote_deployment' } })
    w.vm.$.setupState.triggerAction()
    expect(w.emitted('trigger')).toBeTruthy()
    expect(w.vm.$.setupState.showModal).toBe(false)
    vi.advanceTimersByTime(400)
    expect(w.vm.$.setupState.showModal).toBe(true)
  })

  it('handleConfirmAction emits "done" and runs handleArchiveItems with processing toggle', async () => {
    const handle = vi.fn(() => Promise.resolve())
    const w = shallowMountWithPlugins(Archive, {
      props: { moduleName: 'patch_remote_deployment', handleArchiveItems: handle },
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

  it('handleConfirmAction without handleArchiveItems just closes modal', () => {
    const w = shallowMountWithPlugins(Archive, { props: { moduleName: 'patch_remote_deployment' } })
    w.vm.$.setupState.showModal = true
    w.vm.$.setupState.handleConfirmAction()
    expect(w.emitted('done')).toBeTruthy()
    expect(w.vm.$.setupState.showModal).toBe(false)
  })

  it('binds emitter "archive" event when bindShortcut=true', () => {
    shallowMountWithPlugins(Archive, {
      props: { moduleName: 'patch_remote_deployment', bindShortcut: true },
    })
    expect(emitterOn).toHaveBeenCalledWith('archive', expect.any(Function))
  })

  it('does NOT bind emitter when bindShortcut=false (default)', () => {
    shallowMountWithPlugins(Archive, { props: { moduleName: 'patch_remote_deployment' } })
    expect(emitterOn).not.toHaveBeenCalled()
  })

  it('archiveShortcutHandler delegates to triggerAction (registered handler emits "trigger")', () => {
    const w = shallowMountWithPlugins(Archive, {
      props: { moduleName: 'patch_remote_deployment', bindShortcut: true },
    })
    const handler = emitterOn.mock.calls.find((c) => c[0] === 'archive')[1]
    handler()
    expect(w.emitted('trigger')).toBeTruthy()
  })

  it('unbinds emitter listener on unmount when bindShortcut=true', () => {
    const w = shallowMountWithPlugins(Archive, {
      props: { moduleName: 'patch_remote_deployment', bindShortcut: true },
    })
    w.unmount()
    expect(emitterOff).toHaveBeenCalledWith('archive', expect.any(Function))
  })
})
