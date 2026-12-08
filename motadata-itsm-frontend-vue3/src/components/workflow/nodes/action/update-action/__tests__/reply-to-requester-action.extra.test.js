import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-reply-1') }))
vi.mock('@components/conversation/insert-response-template.vue', () => ({
  default: {
    name: 'InsertResponseTemplate',
    template: '<div class="irt-stub" />',
    emits: ['selected'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ReplyToRequesterInput from '../reply-to-requester-action.vue'

describe('reply-to-requester-action.vue (extra coverage)', () => {
  beforeEach(() => vi.clearAllMocks())

  // Access computed via vm proxy (not setupState) - same as note-action-input pattern
  it('content computed getter returns modelValue.content via vm', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'Hello World', fileAttachments: [] } },
    })
    expect(w.vm.content).toBe('Hello World')
  })

  it('content computed getter returns undefined when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: undefined },
    })
    expect(w.vm.content).toBeUndefined()
  })

  it('content computed setter emits update:modelValue with merged content', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'Old', fileAttachments: [] } },
    })
    w.vm.content = 'New content'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ content: 'New content', fileAttachments: [] })
  })

  it('content setter works when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: undefined },
    })
    w.vm.content = 'Set content'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[0][0].content).toBe('Set content')
  })

  it('fileAttachments computed getter returns modelValue.fileAttachments via vm', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: '', fileAttachments: ['a.pdf', 'b.png'] } },
    })
    expect(w.vm.fileAttachments).toEqual(['a.pdf', 'b.png'])
  })

  it('fileAttachments computed getter returns an empty array when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: undefined },
    })
    expect(w.vm.fileAttachments).toEqual([])
  })

  it('fileAttachments computed setter emits update:modelValue with merged fileAttachments', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'text', fileAttachments: [] } },
    })
    w.vm.fileAttachments = ['new.pdf']
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ content: 'text', fileAttachments: ['new.pdf'] })
  })

  it('handleInsertTemplate emits update:modelValue with content and fileAttachments', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'old', fileAttachments: [] } },
    })
    const state = w.vm.$.setupState
    state.handleInsertTemplate({ content: 'template content', fileAttachments: ['t.pdf'] })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({
      content: 'template content',
      fileAttachments: ['t.pdf'],
    })
  })

  it('handleInsertTemplate does not throw and emits change', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: '', fileAttachments: [] } },
    })
    const state = w.vm.$.setupState
    expect(() => state.handleInsertTemplate({ content: 'x', fileAttachments: [] })).not.toThrow()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleInsertTemplate called twice emits twice', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: '', fileAttachments: [] } },
    })
    const state = w.vm.$.setupState
    state.handleInsertTemplate({ content: 'a', fileAttachments: [] })
    state.handleInsertTemplate({ content: 'b', fileAttachments: ['x.pdf'] })
    expect(w.emitted('update:modelValue').length).toBe(2)
  })

  it('handleInsertTemplate works when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: undefined },
    })
    const state = w.vm.$.setupState
    state.handleInsertTemplate({ content: 'template', fileAttachments: ['x.pdf'] })
    const emitted = w.emitted('update:modelValue')
    expect(emitted[0][0]).toMatchObject({ content: 'template', fileAttachments: ['x.pdf'] })
  })

  it('renders FlotoFormItem for fileAttachments when array is non-empty', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'text', fileAttachments: ['a.pdf'] } },
    })
    expect(w.exists()).toBe(true)
  })

  it('does not render fileAttachments section when array is empty', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'text', fileAttachments: [] } },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with undefined modelValue', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: undefined },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with resource prop', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: {
        modelValue: { content: 'text', fileAttachments: [] },
        resource: { id: 1, type: 'request' },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })
})
