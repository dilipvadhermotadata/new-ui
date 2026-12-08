import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import DeleteItem from '../delete.vue'

const mountComponent = (props = { moduleName: 'ai-knowledge' }) =>
  shallowMountWithPlugins(DeleteItem, { props })

describe('knowledge/components/action-menu-items/delete.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required moduleName', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('triggerAction emits trigger immediately and opens modal after delay', () => {
    vi.useFakeTimers()
    const w = mountComponent()
    w.vm.$.setupState.triggerAction()
    expect(w.emitted('trigger')).toBeTruthy()
    expect(w.vm.$.setupState.showModal).toBe(false)
    vi.advanceTimersByTime(500)
    expect(w.vm.$.setupState.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirmAction without handleDeleteItems closes modal and emits done', () => {
    const w = mountComponent()
    w.vm.$.setupState.showModal = true
    w.vm.$.setupState.handleConfirmAction()
    expect(w.vm.$.setupState.showModal).toBe(false)
    expect(w.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction with handleDeleteItems calls fn, emits done, clears processing', async () => {
    const handleDeleteItems = vi.fn().mockResolvedValue()
    const w = mountComponent({ moduleName: 'ai-knowledge', handleDeleteItems })
    w.vm.$.setupState.showModal = true
    w.vm.$.setupState.handleConfirmAction()
    expect(w.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(handleDeleteItems).toHaveBeenCalled()
    expect(w.emitted('done')).toBeTruthy()
    expect(w.vm.$.setupState.processing).toBe(false)
    expect(w.vm.$.setupState.showModal).toBe(false)
  })

  it('handleConfirmAction clears processing even if handleDeleteItems rejects', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      const handleDeleteItems = vi.fn().mockRejectedValue(new Error('boom'))
      const w = mountComponent({ moduleName: 'ai-knowledge', handleDeleteItems })
      w.vm.$.setupState.handleConfirmAction()
      await flushPromises()
      expect(w.vm.$.setupState.processing).toBe(false)
      expect(w.vm.$.setupState.showModal).toBe(false)
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })

  it('renders without throwing when resourceName is provided', () => {
    const w = mountComponent({ moduleName: 'ai-knowledge', resourceName: 'document' })
    expect(w.exists()).toBe(true)
  })
})
