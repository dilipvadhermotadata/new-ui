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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import Delete from '../delete.vue'

describe('Delete', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(Delete, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoAnchorLink', () => {
    const wrapper = shallowMountWithPlugins(Delete, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.html()).toContain('stub-FlotoAnchorLink')
  })

  it('renders FlotoConfirmModal', () => {
    const wrapper = shallowMountWithPlugins(Delete, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.html()).toContain('stub-FlotoConfirmModal')
  })

  it('shows delete text', () => {
    const wrapper = shallowMountWithPlugins(Delete, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.text()).toContain('delete')
  })

  it('showModal is initially false', () => {
    const wrapper = shallowMountWithPlugins(Delete, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('processing is initially false', () => {
    const wrapper = shallowMountWithPlugins(Delete, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('triggerAction emits trigger and sets showModal after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(Delete, {
      props: { moduleName: 'request' },
    })
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirmAction emits done', () => {
    const wrapper = shallowMountWithPlugins(Delete, {
      props: { moduleName: 'request' },
    })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('handleConfirmAction calls handleDeleteItems when provided', () => {
    const handleDeleteItems = vi.fn(() => Promise.resolve())
    const wrapper = shallowMountWithPlugins(Delete, {
      props: { moduleName: 'request', handleDeleteItems },
    })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(handleDeleteItems).toHaveBeenCalled()
  })

  it('handleConfirmAction closes modal when no handleDeleteItems', () => {
    const wrapper = shallowMountWithPlugins(Delete, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.showModal = true
    state.handleConfirmAction()
    expect(state.showModal).toBe(false)
  })

  it('accepts incident moduleName', () => {
    const wrapper = shallowMountWithPlugins(Delete, {
      props: { moduleName: 'incident' },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
