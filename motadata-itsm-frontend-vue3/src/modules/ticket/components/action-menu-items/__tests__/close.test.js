import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, arg) => {
      if (typeof arg === 'number') return arg === 1 ? k : `${k}s`
      if (arg && typeof arg === 'object') return `${k}:${arg.resource}`
      return k
    },
    tc: (k) => k,
  }),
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
import Close from '../close.vue'

describe('Close', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(Close, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoConfirmModal', () => {
    const wrapper = shallowMountWithPlugins(Close, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    expect(wrapper.html()).toContain('stub-FlotoConfirmModal')
  })

  it('renders NoteRules component', () => {
    const wrapper = shallowMountWithPlugins(Close, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    // shallowMount stubs local vi.mock components with lowercase-kebab-stub or the mock template
    expect(
      wrapper.html().includes('stub-NoteRules') ||
        wrapper.html().includes('note-rules') ||
        wrapper.findComponent({ name: 'NoteRules' }).exists()
    ).toBe(true)
  })

  it('showConfirmModal is initially false', () => {
    const wrapper = shallowMountWithPlugins(Close, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(false)
  })

  it('processing is initially false', () => {
    const wrapper = shallowMountWithPlugins(Close, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('exposes open method', () => {
    const wrapper = shallowMountWithPlugins(Close, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    expect(typeof wrapper.vm.open).toBe('function')
  })

  it('open method sets showConfirmModal to true', () => {
    const wrapper = shallowMountWithPlugins(Close, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    wrapper.vm.open()
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(true)
  })

  it('triggerAction emits trigger and shows modal after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(Close, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(true)
    vi.useRealTimers()
  })

  it('executeClose calls handleCloseRequests and emits done', async () => {
    const handleCloseRequests = vi.fn(() => Promise.resolve())
    const wrapper = shallowMountWithPlugins(Close, {
      props: { moduleName: 'request', selectedItemIds: [1], handleCloseRequests },
    })
    await wrapper.vm.$.setupState.executeClose()
    expect(handleCloseRequests).toHaveBeenCalled()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('executeClose does not call handleCloseRequests when undefined', async () => {
    const wrapper = shallowMountWithPlugins(Close, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    await wrapper.vm.$.setupState.executeClose()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  describe('confirmation message', () => {
    const mountWithMessage = (selectedItemIds) =>
      shallowMountWithPlugins(Close, {
        props: { moduleName: 'request', selectedItemIds },
        global: {
          stubs: {
            FlotoConfirmModal: { template: '<div class="message"><slot name="message" /></div>' },
          },
        },
      })

    it('pluralizes the resource when multiple tickets are selected', () => {
      const wrapper = mountWithMessage([1, 2, 3, 4, 5])
      expect(wrapper.find('.message').text()).toBe('confirm_close:requests')
    })

    it('uses the singular resource when one ticket is selected', () => {
      const wrapper = mountWithMessage([1])
      expect(wrapper.find('.message').text()).toBe('confirm_close:request')
    })
  })

  it('shouldRequireNote is false when statusId not in required fields', () => {
    const wrapper = shallowMountWithPlugins(Close, {
      props: { moduleName: 'request', selectedItemIds: [1] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.shouldRequireNote).toBe(false)
  })
})
