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
import Watch from '../watch.vue'

describe('Watch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(Watch, {
      props: { isWatching: false, moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoAnchorLink', () => {
    const wrapper = shallowMountWithPlugins(Watch, {
      props: { isWatching: false, moduleName: 'request' },
    })
    expect(wrapper.html()).toContain('stub-FlotoAnchorLink')
  })

  it('renders watch text when not watching', () => {
    const wrapper = shallowMountWithPlugins(Watch, {
      props: { isWatching: false, moduleName: 'request' },
    })
    expect(wrapper.text()).toContain('watch')
  })

  it('renders unwatch text when watching', () => {
    const wrapper = shallowMountWithPlugins(Watch, {
      props: { isWatching: true, moduleName: 'request' },
    })
    expect(wrapper.text()).toContain('unwatch')
  })

  it('showModal is initially false', () => {
    const wrapper = shallowMountWithPlugins(Watch, {
      props: { isWatching: false, moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('triggerAction emits done and sets showModal after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(Watch, {
      props: { isWatching: false, moduleName: 'request' },
    })
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('done')).toHaveLength(1)
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirm emits watch when not watching', () => {
    const wrapper = shallowMountWithPlugins(Watch, {
      props: { isWatching: false, moduleName: 'request' },
    })
    wrapper.vm.$.setupState.handleConfirm()
    expect(wrapper.emitted('watch')).toHaveLength(1)
    expect(wrapper.emitted('unwatch')).toBeFalsy()
  })

  it('handleConfirm emits unwatch when watching', () => {
    const wrapper = shallowMountWithPlugins(Watch, {
      props: { isWatching: true, moduleName: 'request' },
    })
    wrapper.vm.$.setupState.handleConfirm()
    expect(wrapper.emitted('unwatch')).toHaveLength(1)
    expect(wrapper.emitted('watch')).toBeFalsy()
  })

  it('handleConfirm closes the modal', () => {
    const wrapper = shallowMountWithPlugins(Watch, {
      props: { isWatching: false, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.showModal = true
    state.handleConfirm()
    expect(state.showModal).toBe(false)
  })
})
