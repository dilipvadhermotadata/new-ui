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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import Archive from '../archive.vue'
import emitter from '@/utils/emitter'

describe('Archive', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(Archive, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoAnchorLink', () => {
    const wrapper = shallowMountWithPlugins(Archive, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.html()).toContain('stub-FlotoAnchorLink')
  })

  it('renders FlotoConfirmModal', () => {
    const wrapper = shallowMountWithPlugins(Archive, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.html()).toContain('stub-FlotoConfirmModal')
  })

  it('shows archive text', () => {
    const wrapper = shallowMountWithPlugins(Archive, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.text()).toContain('archive')
  })

  it('showModal is initially false', () => {
    const wrapper = shallowMountWithPlugins(Archive, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('processing is initially false', () => {
    const wrapper = shallowMountWithPlugins(Archive, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('triggerAction emits trigger and sets showModal after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(Archive, {
      props: { moduleName: 'request' },
    })
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirmAction emits done', () => {
    const wrapper = shallowMountWithPlugins(Archive, {
      props: { moduleName: 'request' },
    })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('handleConfirmAction calls handleArchiveRequests when provided', () => {
    const handleArchiveRequests = vi.fn(() => Promise.resolve())
    const wrapper = shallowMountWithPlugins(Archive, {
      props: { moduleName: 'request', handleArchiveRequests },
    })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(handleArchiveRequests).toHaveBeenCalled()
  })

  it('handleConfirmAction closes modal when no handleArchiveRequests', () => {
    const wrapper = shallowMountWithPlugins(Archive, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.showModal = true
    state.handleConfirmAction()
    expect(state.showModal).toBe(false)
  })

  it('registers shortcut event when bindShortcut is true', () => {
    shallowMountWithPlugins(Archive, {
      props: { moduleName: 'request', bindShortcut: true },
    })
    expect(emitter.on).toHaveBeenCalledWith('archive', expect.any(Function))
  })

  it('does not register shortcut when bindShortcut is false', () => {
    shallowMountWithPlugins(Archive, {
      props: { moduleName: 'request', bindShortcut: false },
    })
    expect(emitter.on).not.toHaveBeenCalled()
  })
})
