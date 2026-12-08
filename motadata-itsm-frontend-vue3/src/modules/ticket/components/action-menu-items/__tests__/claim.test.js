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

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1, name: 'Test User' } },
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
import Claim from '../claim.vue'

describe('Claim', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(Claim, {
      props: { moduleName: 'request', selectedItemIds: [1, 2] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoConfirmModal', () => {
    const wrapper = shallowMountWithPlugins(Claim, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    expect(wrapper.html()).toContain('stub-FlotoConfirmModal')
  })

  it('renders NoteRules component', () => {
    const wrapper = shallowMountWithPlugins(Claim, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    expect(
      wrapper.html().includes('stub-NoteRules') ||
        wrapper.html().includes('note-rules') ||
        wrapper.findComponent({ name: 'NoteRules' }).exists()
    ).toBe(true)
  })

  it('showConfirmModal is initially false', () => {
    const wrapper = shallowMountWithPlugins(Claim, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(false)
  })

  it('processing is initially false', () => {
    const wrapper = shallowMountWithPlugins(Claim, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('exposes open method', () => {
    const wrapper = shallowMountWithPlugins(Claim, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    expect(typeof wrapper.vm.open).toBe('function')
  })

  it('open method sets showConfirmModal to true', () => {
    const wrapper = shallowMountWithPlugins(Claim, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    wrapper.vm.open()
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(true)
  })

  it('executeClaim calls handleClaimRequests and emits done', async () => {
    const handleClaimRequests = vi.fn(() => Promise.resolve())
    const wrapper = shallowMountWithPlugins(Claim, {
      props: { moduleName: 'request', selectedItemIds: [1], handleClaimRequests },
    })
    await wrapper.vm.$.setupState.executeClaim()
    expect(handleClaimRequests).toHaveBeenCalled()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('executeClaim emits done even without handleClaimRequests', async () => {
    const wrapper = shallowMountWithPlugins(Claim, {
      props: { moduleName: 'request', selectedItemIds: [] },
    })
    await wrapper.vm.$.setupState.executeClaim()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('shouldRequireNote is false when no required note fields', () => {
    const wrapper = shallowMountWithPlugins(Claim, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    expect(wrapper.vm.$.setupState.shouldRequireNote).toBe(false)
  })
})
