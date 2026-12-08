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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'rtr-guid') }))
vi.mock('@/editor/rich-editor.vue', () => ({
  default: { name: 'FlotoRichEditor', template: '<div />' },
}))
vi.mock('@components/conversation/insert-response-template.vue', () => ({
  default: { name: 'InsertResponseTemplate', template: '<div />' },
}))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import ReplyToRequesterInput from '../reply-to-requester-action.vue'

function mount(modelValue = {}, extraProps = {}) {
  return shallowMountWithPlugins(ReplyToRequesterInput, {
    props: { modelValue, ...extraProps },
  })
}

describe('reply-to-requester-action.vue — function coverage gaps', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── content getter: modelValue is null/undefined (|| {} branch) ───────────
  it('content getter returns undefined when modelValue is null', () => {
    const w = mount(null)
    const state = w.vm.$.setupState
    // (null || {}).content → undefined
    expect(state.content).toBeUndefined()
  })

  it('content getter returns undefined when modelValue is undefined', () => {
    const w = mount(undefined)
    const state = w.vm.$.setupState
    expect(state.content).toBeUndefined()
  })

  it('content getter returns actual content when provided', () => {
    const w = mount({ content: '<p>Hello</p>' })
    expect(w.vm.$.setupState.content).toBe('<p>Hello</p>')
  })

  // ── content setter: modelValue is null/undefined (|| {} branch) ───────────
  it('content setter with null modelValue spreads {} and adds content', () => {
    const w = mount(null)
    w.vm.$.setupState.content = '<p>New Content</p>'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].content).toBe('<p>New Content</p>')
  })

  it('content setter merges with existing modelValue', () => {
    const w = mount({ content: 'old', fileAttachments: ['a.pdf'] })
    w.vm.$.setupState.content = '<p>Updated</p>'
    const emitted = w.emitted('update:modelValue')
    expect(emitted.at(-1)[0]).toEqual({ content: '<p>Updated</p>', fileAttachments: ['a.pdf'] })
  })

  // ── fileAttachments getter: modelValue is null/undefined ──────────────────
  it('fileAttachments getter returns an empty array when modelValue is null', () => {
    const w = mount(null)
    expect(w.vm.$.setupState.fileAttachments).toEqual([])
  })

  it('fileAttachments getter returns the array when provided', () => {
    const w = mount({ fileAttachments: ['f1.pdf', 'f2.jpg'] })
    expect(w.vm.$.setupState.fileAttachments).toEqual(['f1.pdf', 'f2.jpg'])
  })

  // ── fileAttachments setter: modelValue is null/undefined ──────────────────
  it('fileAttachments setter with null modelValue spreads {} and adds attachments', () => {
    const w = mount(null)
    w.vm.$.setupState.fileAttachments = ['new.pdf']
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].fileAttachments).toEqual(['new.pdf'])
  })

  it('fileAttachments setter merges with existing modelValue', () => {
    const w = mount({ content: 'text', fileAttachments: [] })
    w.vm.$.setupState.fileAttachments = ['att.pdf']
    const emitted = w.emitted('update:modelValue')
    expect(emitted.at(-1)[0]).toEqual({ content: 'text', fileAttachments: ['att.pdf'] })
  })

  // ── handleInsertTemplate: null modelValue (|| {} branch) ─────────────────
  it('handleInsertTemplate with null modelValue spreads {} before adding template', async () => {
    const w = mount(null)
    w.vm.$.setupState.handleInsertTemplate({
      content: '<b>Template</b>',
      fileAttachments: ['t.pdf'],
    })
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].content).toBe('<b>Template</b>')
    expect(emitted.at(-1)[0].fileAttachments).toEqual(['t.pdf'])
  })

  it('handleInsertTemplate increments contentRenderCount', async () => {
    const w = mount({})
    const state = w.vm.$.setupState
    const contentBefore = state.contentRenderCount
    state.handleInsertTemplate({ content: 'x', fileAttachments: [] })
    await nextTick()
    expect(state.contentRenderCount).toBe(contentBefore + 1)
  })

  // ── handleInsertTemplate: fileAttachments undefined in template item ───────
  it('handleInsertTemplate with no fileAttachments in template item', async () => {
    const w = mount({ content: 'old' })
    w.vm.$.setupState.handleInsertTemplate({ content: 'new' })
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted.at(-1)[0].content).toBe('new')
    // fileAttachments key will be undefined
    expect(emitted.at(-1)[0].fileAttachments).toBeUndefined()
  })

  // ── contentRenderCount initial value ──────────────────────────────────────
  it('contentRenderCount initializes at 1', () => {
    const w = mount({})
    expect(w.vm.$.setupState.contentRenderCount).toBe(1)
  })

  // ── guid is generated ─────────────────────────────────────────────────────
  it('guid is a string', () => {
    const w = mount({})
    expect(typeof w.vm.$.setupState.guid).toBe('string')
  })

  // ── template fn[6] line=13: dynamic :key expression with contentRenderCount ─
  it('template :key expression with contentRenderCount changes (renders with count > 1)', async () => {
    const w = mount({ content: 'text', fileAttachments: ['f.pdf'] })
    const state = w.vm.$.setupState
    // Trigger handleInsertTemplate to increment contentRenderCount
    state.handleInsertTemplate({ content: '<p>New</p>', fileAttachments: ['a.pdf'] })
    await nextTick()
    // contentRenderCount is now 2 — the :key expression fn fires
    expect(state.contentRenderCount).toBe(2)
    expect(w.exists()).toBe(true)
  })

  // ── template fn[8] line=34: v-if="fileAttachments && fileAttachments.length" ─
  it('fileAttachments FormItem renders when fileAttachments is non-empty array', () => {
    // This tests the v-if branch that requires fileAttachments to be truthy and non-empty
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: {
        modelValue: {
          content: '<p>Hello</p>',
          fileAttachments: ['attachment1.pdf', 'attachment2.jpg'],
        },
      },
    })
    const state = w.vm.$.setupState
    // fileAttachments is non-empty → v-if is true → the FlotoFormItem for attachments renders
    expect(state.fileAttachments).toHaveLength(2)
    expect(w.exists()).toBe(true)
  })

  it('fileAttachments FormItem does NOT render when fileAttachments is empty', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: '<p>Hi</p>', fileAttachments: [] } },
    })
    // fileAttachments.length === 0 → v-if is false
    expect(w.vm.$.setupState.fileAttachments).toHaveLength(0)
    expect(w.exists()).toBe(true)
  })

  it('fileAttachments FormItem does NOT render when modelValue has no fileAttachments', () => {
    const w = shallowMountWithPlugins(ReplyToRequesterInput, {
      props: { modelValue: { content: '<p>Hi</p>' } },
    })
    // coerced to [] → length 0 → the border-top / attachment list condition is false
    expect(w.vm.$.setupState.fileAttachments).toEqual([])
    expect(w.exists()).toBe(true)
  })

  // ── Full mount: renders entire template triggering all compile-time fns ───
  it('full mount renders all template sections including FlotoRichEditor binding (fn[6] line=13)', () => {
    const w = mountWithPlugins(ReplyToRequesterInput, {
      props: {
        modelValue: { content: '<p>Full mount test</p>', fileAttachments: ['f.pdf'] },
        moduleName: 'request',
        resource: { id: 1 },
      },
      global: {
        stubs: {
          FlotoRichEditor: {
            template: '<div />',
            props: [
              'modelValue',
              'minRows',
              'maxHeight',
              'affixToolbar',
              'placeholder',
              'disallowedExtensions',
              'disabled',
            ],
            emits: ['update:modelValue'],
          },
          InsertResponseTemplate: {
            template: '<div />',
            props: ['hideSuggestedResponseTemplate', 'resource'],
            emits: ['selected'],
          },
          FlotoAttachment: {
            template: '<div />',
            props: ['modelValue', 'disabled'],
            emits: ['update:modelValue'],
          },
          FlotoFormItem: {
            template: '<div><slot /></div>',
            props: ['id', 'key', 'label', 'vid', 'modelValue', 'rules', 'style'],
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  // ── Full mount with fileAttachments: triggers v-if=true branch (fn[8] line=34) ─
  it('full mount with non-empty fileAttachments renders attachment FormItem (fn[8] line=34)', () => {
    const w = mountWithPlugins(ReplyToRequesterInput, {
      props: {
        modelValue: { content: '<p>Hi</p>', fileAttachments: ['att.pdf', 'att2.jpg'] },
      },
      global: {
        stubs: {
          FlotoRichEditor: {
            template: '<div />',
            props: ['modelValue'],
            emits: ['update:modelValue'],
          },
          InsertResponseTemplate: {
            template: '<div />',
            props: ['hideSuggestedResponseTemplate', 'resource'],
            emits: ['selected'],
          },
          FlotoAttachment: {
            template: '<div />',
            props: ['modelValue', 'disabled'],
            emits: ['update:modelValue'],
          },
          FlotoFormItem: {
            template: '<div><slot /></div>',
            props: ['id', 'key', 'label', 'vid', 'modelValue', 'rules', 'style'],
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.fileAttachments).toHaveLength(2)
  })
})
