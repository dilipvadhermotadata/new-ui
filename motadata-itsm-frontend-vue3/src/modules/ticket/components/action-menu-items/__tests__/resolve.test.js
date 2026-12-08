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

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    getFields: vi.fn(() => []),
    getQualifiedFields: vi.fn(() => ({})),
  }),
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestFindStatus: { value: vi.fn(() => null) },
    incidentFindStatus: { value: vi.fn(() => null) },
  }),
}))

vi.mock('@/modules/ticket/helpers/check-required-note-field', () => ({
  handleCheckRequiredNoteQualified: vi.fn(() => false),
}))

vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: {
    name: 'NoteRules',
    template: '<div class="stub-NoteRules" />',
    setup(_, { expose }) {
      expose({ openForm: vi.fn(), closeForm: vi.fn() })
      return {}
    },
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import Resolve from '../resolve.vue'

describe('Resolve', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(Resolve, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoConfirmModal', () => {
    const wrapper = shallowMountWithPlugins(Resolve, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.html()).toContain('stub-FlotoConfirmModal')
  })

  it('renders NoteRules component', () => {
    const wrapper = shallowMountWithPlugins(Resolve, {
      props: { moduleName: 'request' },
    })
    expect(
      wrapper.html().includes('stub-NoteRules') ||
        wrapper.html().includes('note-rules') ||
        wrapper.findComponent({ name: 'NoteRules' }).exists()
    ).toBe(true)
  })

  it('showConfirmModal is initially false', () => {
    const wrapper = shallowMountWithPlugins(Resolve, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(false)
  })

  it('exposes open method', () => {
    const wrapper = shallowMountWithPlugins(Resolve, {
      props: { moduleName: 'request' },
    })
    expect(typeof wrapper.vm.open).toBe('function')
  })

  it('open method sets showConfirmModal to true', () => {
    const wrapper = shallowMountWithPlugins(Resolve, {
      props: { moduleName: 'request' },
    })
    wrapper.vm.open()
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(true)
  })

  it('triggerAction emits trigger and opens modal after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(Resolve, {
      props: { moduleName: 'request' },
    })
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(true)
    vi.useRealTimers()
  })

  it('executeResolve calls handleResolveRequests and emits done', async () => {
    const handleResolveRequests = vi.fn(() => Promise.resolve())
    const wrapper = shallowMountWithPlugins(Resolve, {
      props: { moduleName: 'request', handleResolveRequests },
    })
    await wrapper.vm.$.setupState.executeResolve()
    expect(handleResolveRequests).toHaveBeenCalled()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('executeResolve emits done even when no handleResolveRequests', async () => {
    const wrapper = shallowMountWithPlugins(Resolve, {
      props: { moduleName: 'request' },
    })
    await wrapper.vm.$.setupState.executeResolve()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('shouldRequireNote is false when statusId not in required fields', () => {
    const wrapper = shallowMountWithPlugins(Resolve, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.shouldRequireNote).toBe(false)
  })

  it('processing starts false', () => {
    const wrapper = shallowMountWithPlugins(Resolve, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})
