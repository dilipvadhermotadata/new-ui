import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import DeleteAction from '../delete.vue'

const mountComponent = (props = { moduleName: 'asset' }) =>
  shallowMount(DeleteAction, { props })

describe('asset/components/action-menu-items/delete.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('mounts without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('showModal and processing default to false', () => {
    const w = mountComponent()
    expect(w.vm.$.setupState.showModal).toBe(false)
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  describe('triggerAction', () => {
    it('emits trigger immediately', () => {
      const w = mountComponent()
      w.vm.$.setupState.triggerAction()
      expect(w.emitted('trigger')).toBeTruthy()
    })

    it('opens modal after 400ms', () => {
      const w = mountComponent()
      w.vm.$.setupState.triggerAction()
      expect(w.vm.$.setupState.showModal).toBe(false)
      vi.advanceTimersByTime(500)
      expect(w.vm.$.setupState.showModal).toBe(true)
    })
  })

  describe('handleConfirmAction', () => {
    it('emits done even without handleDeleteItems', () => {
      const w = mountComponent()
      w.vm.$.setupState.showModal = true
      w.vm.$.setupState.handleConfirmAction()
      expect(w.emitted('done')).toBeTruthy()
      expect(w.vm.$.setupState.showModal).toBe(false)
    })

    it('does not call API when handleDeleteItems is undefined', () => {
      const w = mountComponent()
      w.vm.$.setupState.showModal = true
      w.vm.$.setupState.handleConfirmAction()
      expect(w.vm.$.setupState.processing).toBe(false)
    })

    it('calls handleDeleteItems and closes modal on success', async () => {
      vi.useRealTimers()
      const handleDeleteItems = vi.fn().mockResolvedValue()
      const w = mountComponent({ moduleName: 'asset', handleDeleteItems })
      w.vm.$.setupState.showModal = true
      w.vm.$.setupState.handleConfirmAction()
      expect(w.vm.$.setupState.processing).toBe(true)
      await flushPromises()
      expect(handleDeleteItems).toHaveBeenCalled()
      expect(w.vm.$.setupState.showModal).toBe(false)
      expect(w.vm.$.setupState.processing).toBe(false)
    })

    it('clears processing and modal even when handleDeleteItems rejects', async () => {
      vi.useRealTimers()
      const swallow = () => {}
      process.on('unhandledRejection', swallow)
      try {
        const handleDeleteItems = vi.fn().mockRejectedValue(new Error('boom'))
        const w = mountComponent({ moduleName: 'asset', handleDeleteItems })
        w.vm.$.setupState.handleConfirmAction()
        await flushPromises()
        expect(w.vm.$.setupState.processing).toBe(false)
        expect(w.vm.$.setupState.showModal).toBe(false)
      } finally {
        process.off('unhandledRejection', swallow)
      }
    })

    it('emits done before invoking handleDeleteItems', () => {
      const handleDeleteItems = vi.fn().mockResolvedValue()
      const w = mountComponent({ moduleName: 'asset', handleDeleteItems })
      w.vm.$.setupState.handleConfirmAction()
      // done event fires synchronously before the promise resolves
      expect(w.emitted('done')).toBeTruthy()
    })
  })

  it('accepts and forwards moduleName prop', () => {
    const w = mountComponent({ moduleName: 'cmdb' })
    expect(w.props('moduleName')).toBe('cmdb')
  })
})
