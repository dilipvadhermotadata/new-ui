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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'guid-rtr') }))
vi.mock('@components/conversation/insert-response-template.vue', () => ({
  default: {
    name: 'InsertResponseTemplate',
    template: '<div />',
    emits: ['selected'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ReplyToRequesterAction from '../reply-to-requester-action.vue'

const baseMount = (modelValue = { content: '', fileAttachments: [] }) =>
  shallowMountWithPlugins(ReplyToRequesterAction, { props: { modelValue } })

describe('reply-to-requester-action.vue final coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- content: null modelValue fallback ---
  it('content getter returns undefined when modelValue is null', () => {
    const w = baseMount(null)
    expect(w.vm.content).toBeUndefined()
  })

  // --- content setter: null modelValue ---
  it('content setter emits when modelValue is null', () => {
    const w = baseMount(null)
    w.vm.content = 'New text'
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue').at(-1)[0].content).toBe('New text')
  })

  // --- fileAttachments: null modelValue ---
  it('fileAttachments getter returns an empty array when modelValue is null', () => {
    const w = baseMount(null)
    expect(w.vm.fileAttachments).toEqual([])
  })

  // --- fileAttachments setter: with existing content ---
  it('fileAttachments setter preserves content', () => {
    const w = baseMount({ content: 'Some text', fileAttachments: [] })
    w.vm.fileAttachments = ['doc.pdf']
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.content).toBe('Some text')
    expect(payload.fileAttachments).toEqual(['doc.pdf'])
  })

  // --- handleInsertTemplate: empty fileAttachments ---
  it('handleInsertTemplate with empty fileAttachments works correctly', () => {
    const w = baseMount({ content: 'old', fileAttachments: [] })
    w.vm.$.setupState.handleInsertTemplate({ content: 'from template', fileAttachments: [] })
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.content).toBe('from template')
    expect(payload.fileAttachments).toEqual([])
  })

  // --- handleInsertTemplate: contentRenderCount initial value ---
  it('contentRenderCount starts at 1', () => {
    const w = baseMount()
    expect(w.vm.$.setupState.contentRenderCount).toBe(1)
  })

  // --- handleInsertTemplate: counter increments correctly ---
  it('handleInsertTemplate increments contentRenderCount from 1 to 2', () => {
    const w = baseMount()
    const state = w.vm.$.setupState
    expect(state.contentRenderCount).toBe(1)
    state.handleInsertTemplate({ content: 'x', fileAttachments: [] })
    expect(state.contentRenderCount).toBe(2)
  })

  // --- content setter: empty string ---
  it('content setter emits with empty string', () => {
    const w = baseMount({ content: 'Some text', fileAttachments: [] })
    w.vm.content = ''
    expect(w.emitted('update:modelValue').at(-1)[0].content).toBe('')
  })

  // --- mounts with withSubmit prop ---
  it('mounts with withSubmit=true', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterAction, {
      props: { modelValue: { content: '', fileAttachments: [] }, withSubmit: true },
    })
    expect(w.exists()).toBe(true)
  })

  // --- mounts without modelValue (undefined) ---
  it('mounts with undefined modelValue without throwing', () => {
    expect(() => baseMount(undefined)).not.toThrow()
  })
})
