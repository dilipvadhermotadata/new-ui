import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@assets/icons/custom/modal/spam.svg', () => ({
  default: { name: 'SpamIcon', template: '<div class="stub-SpamIcon" />' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import MarkAsSpam from '../mark-as-spam.vue'
import emitter from '@/utils/emitter'

describe('MarkAsSpam', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(MarkAsSpam, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoAnchorLink', () => {
    const wrapper = shallowMountWithPlugins(MarkAsSpam, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.html()).toContain('stub-FlotoAnchorLink')
  })

  it('renders FlotoConfirmModal', () => {
    const wrapper = shallowMountWithPlugins(MarkAsSpam, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.html()).toContain('stub-FlotoConfirmModal')
  })

  it('shows mark_as_spam text', () => {
    const wrapper = shallowMountWithPlugins(MarkAsSpam, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.text()).toContain('mark_as_spam')
  })

  it('showModal is initially false', () => {
    const wrapper = shallowMountWithPlugins(MarkAsSpam, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('processing is initially false', () => {
    const wrapper = shallowMountWithPlugins(MarkAsSpam, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('triggerAction emits trigger and sets showModal after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(MarkAsSpam, {
      props: { moduleName: 'request' },
    })
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirmAction emits done', () => {
    const wrapper = shallowMountWithPlugins(MarkAsSpam, {
      props: { moduleName: 'request' },
    })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('handleConfirmAction calls handleSpamRequests when provided', () => {
    const handleSpamRequests = vi.fn(() => Promise.resolve())
    const wrapper = shallowMountWithPlugins(MarkAsSpam, {
      props: { moduleName: 'request', handleSpamRequests },
    })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(handleSpamRequests).toHaveBeenCalled()
  })

  it('handleConfirmAction closes modal when no handleSpamRequests', () => {
    const wrapper = shallowMountWithPlugins(MarkAsSpam, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.showModal = true
    state.handleConfirmAction()
    expect(state.showModal).toBe(false)
  })

  it('registers mark-spam shortcut when bindShortcut is true', () => {
    shallowMountWithPlugins(MarkAsSpam, {
      props: { moduleName: 'request', bindShortcut: true },
    })
    expect(emitter.on).toHaveBeenCalledWith('mark-spam', expect.any(Function))
  })
})
