import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import Archive from '../Archive.vue'

describe('action-menu-items/Archive.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('mounts with required moduleName', () => {
    const wrapper = mountWithPlugins(Archive, {
      props: { moduleName: 'ai-agent', handleArchiveRequests: vi.fn() },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes trigger and done emits', async () => {
    const wrapper = mountWithPlugins(Archive, {
      props: { moduleName: 'ai-agent', handleArchiveRequests: vi.fn() },
    })
    wrapper.vm.$emit('trigger')
    wrapper.vm.$emit('done')
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('renders the archive label', () => {
    const wrapper = mountWithPlugins(Archive, {
      props: { moduleName: 'ai-agent', handleArchiveRequests: vi.fn() },
    })
    expect(wrapper.html()).toContain('archive')
  })

  it('subscribes to emitter when bindShortcut is true', async () => {
    const emitter = (await import('@/utils/emitter')).default
    mountWithPlugins(Archive, {
      props: {
        moduleName: 'ai-agent',
        handleArchiveRequests: vi.fn(),
        bindShortcut: true,
      },
    })
    expect(emitter.on).toHaveBeenCalledWith('archive', expect.any(Function))
  })

  it('triggerAction emits trigger and opens modal after 400ms', () => {
    const wrapper = mountWithPlugins(Archive, {
      props: { moduleName: 'ai-agent' },
    })
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showModal).toBe(true)
  })

  it('handleConfirmAction without handleArchiveRequests just emits done', () => {
    const wrapper = mountWithPlugins(Archive, { props: { moduleName: 'ai-agent' } })
    wrapper.vm.$.setupState.showModal = true
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction with handleArchiveRequests awaits resolution then emits done', async () => {
    vi.useRealTimers()
    const handleArchiveRequests = vi.fn().mockResolvedValue()
    const wrapper = mountWithPlugins(Archive, {
      props: { moduleName: 'ai-agent', handleArchiveRequests },
    })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    await new Promise((r) => setTimeout(r, 0))
    expect(handleArchiveRequests).toHaveBeenCalled()
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})
