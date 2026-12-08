import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))
vi.mock('@components/conversation/insert-response-template.vue', () => ({
  default: {
    name: 'InsertResponseTemplate',
    template: '<div class="irt-stub" />',
    emits: ['selected'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ReplyToRequesterInput from '../reply-to-requester-action.vue'

describe('reply-to-requester-action.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- content computed getter ---
  it('content getter returns modelValue.content', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'Hello World', fileAttachments: [] } },
    })
    expect(w.vm.content).toBe('Hello World')
  })

  it('content getter returns undefined when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: undefined },
    })
    expect(w.vm.content).toBeUndefined()
  })

  // --- content computed setter ---
  it('content setter emits update:modelValue merging content', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'Old', fileAttachments: [] } },
    })
    w.vm.content = 'New content'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].content).toBe('New content')
  })

  it('content setter preserves fileAttachments in emit', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'Old', fileAttachments: ['f1.pdf'] } },
    })
    w.vm.content = 'Updated'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].fileAttachments).toEqual(['f1.pdf'])
  })

  it('content setter works when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: undefined },
    })
    w.vm.content = 'New'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].content).toBe('New')
  })

  // --- fileAttachments computed ---
  it('fileAttachments getter returns modelValue.fileAttachments', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: '', fileAttachments: ['a.pdf', 'b.pdf'] } },
    })
    expect(w.vm.fileAttachments).toEqual(['a.pdf', 'b.pdf'])
  })

  it('fileAttachments getter coerces to an empty array when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: undefined },
    })
    expect(w.vm.fileAttachments).toEqual([])
  })

  // Reference mode stores a `$.ReferenceValueRest...` string in fileAttachments; the getter
  // must never hand that to the uploader (Task 43034).
  it('fileAttachments getter coerces a non-array value to an empty array', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'x', fileAttachments: '$.ReferenceValueRest.n1.files' } },
    })
    expect(w.vm.fileAttachments).toEqual([])
  })

  it('fileAttachments setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'text', fileAttachments: [] } },
    })
    w.vm.fileAttachments = ['new.pdf']
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].fileAttachments).toEqual(['new.pdf'])
  })

  // --- handleInsertTemplate ---
  it('handleInsertTemplate emits update:modelValue with template content and attachments', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'old', fileAttachments: [] } },
    })
    w.vm.$.setupState.handleInsertTemplate({
      content: 'template content',
      fileAttachments: ['t.pdf'],
    })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const last = emitted[emitted.length - 1][0]
    expect(last.content).toBe('template content')
    expect(last.fileAttachments).toEqual(['t.pdf'])
  })

  it('handleInsertTemplate increments contentRenderCount', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'old', fileAttachments: [] } },
    })
    const state = w.vm.$.setupState
    const initialCount = state.contentRenderCount
    state.handleInsertTemplate({ content: 'new', fileAttachments: [] })
    expect(state.contentRenderCount).toBe(initialCount + 1)
  })

  it('handleInsertTemplate replaces the attachments with the template ones', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'old', fileAttachments: ['old.pdf'] } },
    })
    w.vm.$.setupState.handleInsertTemplate({ content: 'x', fileAttachments: ['a.pdf'] })
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].fileAttachments).toEqual(['a.pdf'])
  })

  it('handleInsertTemplate called multiple times increments counters', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: '', fileAttachments: [] } },
    })
    const state = w.vm.$.setupState
    state.handleInsertTemplate({ content: 'a', fileAttachments: [] })
    state.handleInsertTemplate({ content: 'b', fileAttachments: ['b.pdf'] })
    state.handleInsertTemplate({ content: 'c', fileAttachments: [] })
    expect(state.contentRenderCount).toBe(4)
  })

  it('handleInsertTemplate with undefined fileAttachments in item', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'x', fileAttachments: [] } },
    })
    const state = w.vm.$.setupState
    state.handleInsertTemplate({ content: 'new', fileAttachments: undefined })
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].content).toBe('new')
  })

  it('handleInsertTemplate preserves other modelValue properties', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: 'old', fileAttachments: [], extra: 'data' } },
    })
    w.vm.$.setupState.handleInsertTemplate({ content: 'tmpl', fileAttachments: ['x.pdf'] })
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].extra).toBe('data')
  })
})
