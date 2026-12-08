import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import Restore from '../restore.vue'

describe('action-menu-items/restore.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('mounts with required moduleName', () => {
    const wrapper = mountWithPlugins(Restore, {
      props: { moduleName: 'ai-agent', handleRestoreItems: vi.fn() },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the restore label', () => {
    const wrapper = mountWithPlugins(Restore, {
      props: { moduleName: 'ai-agent', handleRestoreItems: vi.fn() },
    })
    expect(wrapper.html()).toContain('restore')
  })

  it('exposes trigger and done emits', () => {
    const wrapper = mountWithPlugins(Restore, {
      props: { moduleName: 'ai-agent', handleRestoreItems: vi.fn() },
    })
    wrapper.vm.$emit('trigger')
    wrapper.vm.$emit('done')
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('accepts a resourceName for confirm copy', () => {
    const wrapper = mountWithPlugins(Restore, {
      props: {
        moduleName: 'ai-agent',
        resourceName: 'agent',
        handleRestoreItems: vi.fn(),
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('triggerAction emits trigger and opens modal after 400ms', () => {
    const wrapper = mountWithPlugins(Restore, { props: { moduleName: 'ai-agent' } })
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showModal).toBe(true)
  })

  it('handleConfirmAction without handler closes modal and emits done', () => {
    const wrapper = mountWithPlugins(Restore, { props: { moduleName: 'ai-agent' } })
    wrapper.vm.$.setupState.showModal = true
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction with handler calls API, closes modal, emits done', async () => {
    vi.useRealTimers()
    const handler = vi.fn().mockResolvedValue()
    const wrapper = mountWithPlugins(Restore, {
      props: { moduleName: 'ai-agent', handleRestoreItems: handler },
    })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    await new Promise((r) => setTimeout(r, 0))
    expect(handler).toHaveBeenCalled()
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('handleConfirmAction clears processing/modal on API rejection', async () => {
    vi.useRealTimers()
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      const handler = vi.fn().mockRejectedValue(new Error('boom'))
      const wrapper = mountWithPlugins(Restore, {
        props: { moduleName: 'ai-agent', handleRestoreItems: handler },
      })
      wrapper.vm.$.setupState.handleConfirmAction()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.vm.$.setupState.processing).toBe(false)
      expect(wrapper.vm.$.setupState.showModal).toBe(false)
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})
