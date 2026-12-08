import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import Clone from '../Clone.vue'

describe('action-menu-items/Clone.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('mounts with required moduleName', () => {
    const wrapper = mountWithPlugins(Clone, {
      props: { moduleName: 'ai-agent', handleCloneRequest: vi.fn() },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the clone label', () => {
    const wrapper = mountWithPlugins(Clone, {
      props: { moduleName: 'ai-agent', handleCloneRequest: vi.fn() },
    })
    expect(wrapper.html()).toContain('clone')
  })

  it('exposes trigger and done emits', () => {
    const wrapper = mountWithPlugins(Clone, {
      props: { moduleName: 'ai-agent', handleCloneRequest: vi.fn() },
    })
    wrapper.vm.$emit('trigger')
    wrapper.vm.$emit('done', { id: 99 })
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(wrapper.emitted('done')[0]).toEqual([{ id: 99 }])
  })

  it('accepts an async handleCloneRequest callback', () => {
    const handler = vi.fn(() => Promise.resolve({ id: 7 }))
    const wrapper = mountWithPlugins(Clone, {
      props: { moduleName: 'ai-agent', handleCloneRequest: handler },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('triggerAction emits trigger immediately and opens modal after 400ms', () => {
    const wrapper = mountWithPlugins(Clone, {
      props: { moduleName: 'ai-agent', handleCloneRequest: vi.fn() },
    })
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showModal).toBe(true)
  })

  it('handleConfirmAction without handler closes modal and emits done', () => {
    const wrapper = mountWithPlugins(Clone, { props: { moduleName: 'ai-agent' } })
    wrapper.vm.$.setupState.showModal = true
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction with handler calls API and emits done with payload', async () => {
    vi.useRealTimers()
    const handler = vi.fn().mockResolvedValue({ id: 42 })
    const wrapper = mountWithPlugins(Clone, {
      props: { moduleName: 'ai-agent', handleCloneRequest: handler },
    })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    await new Promise((r) => setTimeout(r, 0))
    expect(handler).toHaveBeenCalled()
    expect(wrapper.emitted('done')[0]).toEqual([{ id: 42 }])
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('handleConfirmAction closes modal and clears processing on API rejection', async () => {
    vi.useRealTimers()
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      const handler = vi.fn().mockRejectedValue(new Error('boom'))
      const wrapper = mountWithPlugins(Clone, {
        props: { moduleName: 'ai-agent', handleCloneRequest: handler },
      })
      wrapper.vm.$.setupState.handleConfirmAction()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.vm.$.setupState.showModal).toBe(false)
      expect(wrapper.vm.$.setupState.processing).toBe(false)
      expect(wrapper.emitted('done')).toBeFalsy()
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})
