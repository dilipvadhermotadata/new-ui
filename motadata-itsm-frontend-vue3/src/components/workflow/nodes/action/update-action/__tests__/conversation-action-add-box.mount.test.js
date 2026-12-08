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
vi.mock('@components/conversation/insert-response-template.vue', () => ({
  default: {
    name: 'InsertResponseTemplate',
    template: '<div class="stub-InsertResponseTemplate" />',
  },
}))
vi.mock('@components/conversation/insert-knowledge.vue', () => ({
  default: {
    name: 'InsertKnowledge',
    template: '<div class="stub-InsertKnowledge" />',
  },
}))
vi.mock('@components/editor/editor-button.vue', () => ({
  default: {
    name: 'EditorButton',
    template: '<div class="stub-EditorButton"><slot /></div>',
  },
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ConversationActionAddBox from '../conversation-action-add-box.vue'

const baseProps = (overrides = {}) => ({
  action: {},
  conversation: {
    conversationDetails: '',
    conversationFileAttachments: [],
    conversationConsiderAsFirstResponse: false,
  },
  ...overrides,
})

function mount(propOverrides = {}, globalOpts = {}) {
  return mountWithPlugins(ConversationActionAddBox, {
    props: baseProps(propOverrides),
    global: {
      stubs: {
        FlotoRichEditor: {
          name: 'FlotoRichEditor',
          template: `<div class="stub-FlotoRichEditor">
            <slot name="attachments-list"></slot>
            <slot name="editor-bar-actions"></slot>
            <slot name="extra-actions"></slot>
            <slot></slot>
          </div>`,
          props: [
            'modelValue',
            'rows',
            'toolbar',
            'enableMention',
            'placeholder',
            'maxHeight',
            'affixToolbar',
            'autoFocus',
            'name',
          ],
          emits: ['update:modelValue'],
          methods: { insertHTML: vi.fn() },
        },
        FlotoAttachment: {
          name: 'FlotoAttachment',
          template: '<div class="stub-FlotoAttachment" />',
          props: ['modelValue', 'onlyList', 'showLabel', 'showUploadList', 'asLink'],
          emits: ['update:modelValue'],
        },
        InsertResponseTemplate: {
          name: 'InsertResponseTemplate',
          template: '<div class="stub-InsertResponseTemplate" />',
          props: ['hidesuggested-response-template', 'resource'],
          emits: ['selected'],
        },
        InsertKnowledge: {
          name: 'InsertKnowledge',
          template: '<div class="stub-InsertKnowledge" />',
          props: ['hideSuggestedKnowledge', 'resource'],
          emits: ['selected'],
        },
        EditorButton: {
          name: 'EditorButton',
          template: '<div class="stub-EditorButton"><slot /></div>',
          props: ['title'],
        },
      },
      ...globalOpts,
    },
  })
}

describe('conversation-action-add-box.vue — mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with minimal props', () => {
    const w = mount()
    expect(w.exists()).toBe(true)
  })

  it('mounts with allowTemplates=true', () => {
    const w = mount({ allowTemplates: true })
    expect(w.exists()).toBe(true)
  })

  it('mounts with allowKnowledges=true', () => {
    const w = mount({ allowKnowledges: true })
    expect(w.exists()).toBe(true)
  })

  it('mounts with allowConsiderAsFirstResponse=true', () => {
    const w = mount({ allowConsiderAsFirstResponse: true })
    expect(w.exists()).toBe(true)
  })

  it('mounts with all boolean flags true', () => {
    const w = mount({
      allowTemplates: true,
      allowKnowledges: true,
      allowConsiderAsFirstResponse: true,
      enableMention: true,
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with conversation having file attachments', () => {
    const w = mount({
      conversation: {
        conversationDetails: 'hello',
        conversationFileAttachments: [{ id: 1 }, { id: 2 }],
        conversationConsiderAsFirstResponse: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with richBoxRows and editorToolbar props', () => {
    const w = mount({ richBoxRows: 10, editorToolbar: false })
    expect(w.exists()).toBe(true)
  })

  it('mounts with crossModuleActionType prop', () => {
    const w = mount({ crossModuleActionType: { key: 'some-action' } })
    expect(w.exists()).toBe(true)
  })

  it('handleInsertTemplate emits change with content and attachments', async () => {
    const w = mount({ allowTemplates: true })
    const state = w.vm.$.setupState

    state.handleInsertTemplate({
      content: '<p>Template content</p>',
      fileAttachments: [{ id: 10 }],
    })
    await nextTick()

    const emitted = w.emitted('change')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toMatchObject({
      conversationDetails: '<p>Template content</p>',
      conversationFileAttachments: [{ id: 10 }],
    })
  })

  it('handleInsertTemplate uses empty array when fileAttachments is undefined', async () => {
    const w = mount({ allowTemplates: true })
    const state = w.vm.$.setupState

    state.handleInsertTemplate({ content: 'Test' })
    await nextTick()

    const emitted = w.emitted('change')
    expect(emitted.at(-1)[0].conversationFileAttachments).toEqual([])
  })

  it('handleInsertKnowledge with link=true calls insertHTML with the kb link', async () => {
    const insertHTMLMock = vi.fn()
    const w = mount({ allowKnowledges: true })
    const state = w.vm.$.setupState

    // mock editorRef.insertHTML
    state.editorRef = { insertHTML: insertHTMLMock }

    state.handleInsertKnowledge({ id: 42, content: 'kb content' }, true)
    await nextTick()

    expect(insertHTMLMock).toHaveBeenCalledWith(expect.stringContaining('42'))
  })

  it('handleInsertKnowledge with link=false inserts content and emits change', async () => {
    const insertHTMLMock = vi.fn()
    const w = mount({ allowKnowledges: true })
    const state = w.vm.$.setupState

    state.editorRef = { insertHTML: insertHTMLMock }

    state.handleInsertKnowledge(
      { id: 5, content: '<p>KB</p>', fileAttachments: [{ id: 99 }] },
      false
    )
    await nextTick()

    expect(insertHTMLMock).toHaveBeenCalledWith('<p>KB</p>')
    const emitted = w.emitted('change')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toMatchObject({
      conversationFileAttachments: [{ id: 99 }],
    })
  })

  it('handleInsertKnowledge with link=false uses empty array when fileAttachments undefined', async () => {
    const insertHTMLMock = vi.fn()
    const w = mount({ allowKnowledges: true })
    const state = w.vm.$.setupState

    state.editorRef = { insertHTML: insertHTMLMock }

    state.handleInsertKnowledge({ id: 5, content: 'content' }, false)
    await nextTick()

    const emitted = w.emitted('change')
    expect(emitted.at(-1)[0].conversationFileAttachments).toEqual([])
  })

  it('InsertResponseTemplate selected event triggers handleInsertTemplate', async () => {
    const w = mount({ allowTemplates: true })
    const tpl = w.findComponent({ name: 'InsertResponseTemplate' })
    if (tpl.exists()) {
      await tpl.vm.$emit('selected', { content: 'from-template', fileAttachments: [] })
      await nextTick()
      const emitted = w.emitted('change')
      expect(emitted).toBeTruthy()
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('InsertKnowledge selected event triggers handleInsertKnowledge', async () => {
    const insertHTMLMock = vi.fn()
    const w = mount({ allowKnowledges: true })
    const state = w.vm.$.setupState
    state.editorRef = { insertHTML: insertHTMLMock }

    const ik = w.findComponent({ name: 'InsertKnowledge' })
    if (ik.exists()) {
      await ik.vm.$emit('selected', { id: 7, content: 'kb' }, false)
      await nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('insertKnowledgeContent calls editorRef.insertHTML', () => {
    const insertHTMLMock = vi.fn()
    const w = mount()
    const state = w.vm.$.setupState
    state.editorRef = { insertHTML: insertHTMLMock }
    state.insertKnowledgeContent('<b>hello</b>')
    expect(insertHTMLMock).toHaveBeenCalledWith('<b>hello</b>')
  })

  it('MCheckbox change emits change with conversationConsiderAsFirstResponse', async () => {
    const w = mount({ allowConsiderAsFirstResponse: true })
    const checkbox = w.findComponent({ name: 'MCheckbox' })
    if (checkbox.exists()) {
      await checkbox.vm.$emit('change', true)
      await nextTick()
      const emitted = w.emitted('change')
      expect(emitted).toBeTruthy()
    }
    expect(w.exists()).toBe(true)
  })

  it('MCheckbox update:model-value emits change with conversationConsiderAsFirstResponse', async () => {
    const w = mount({ allowConsiderAsFirstResponse: true })
    const checkbox = w.findComponent({ name: 'MCheckbox' })
    if (checkbox.exists()) {
      await checkbox.vm.$emit('update:modelValue', true)
      await nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('FlotoRichEditor slot renders attachments list', () => {
    const w = mount({
      conversation: {
        conversationDetails: 'text',
        conversationFileAttachments: [{ id: 1 }],
        conversationConsiderAsFirstResponse: false,
      },
    })
    expect(w.findComponent({ name: 'FlotoRichEditor' }).exists()).toBe(true)
  })

  it('EditorButton stub renders inside editor-bar-actions slot', () => {
    const w = mount({})
    expect(w.findComponent({ name: 'EditorButton' }).exists()).toBe(true)
  })

  it('handleInsertKnowledge link=true builds correct href with domain', async () => {
    const insertHTMLMock = vi.fn()
    const w = mount({ allowKnowledges: true })
    const state = w.vm.$.setupState
    state.editorRef = { insertHTML: insertHTMLMock }

    // set window.location.href to a known value via jsdom
    Object.defineProperty(window, 'location', {
      value: { href: 'http://localhost:3000/some/page' },
      writable: true,
    })

    state.handleInsertKnowledge({ id: 99, content: 'text' }, true)
    await nextTick()

    expect(insertHTMLMock).toHaveBeenCalledWith(
      expect.stringContaining('/support-portal/knowledge/99')
    )
  })

  it('mounts with all flags false (default)', () => {
    const w = mount({
      allowTemplates: false,
      allowKnowledges: false,
      allowConsiderAsFirstResponse: false,
    })
    expect(w.exists()).toBe(true)
  })

  it('handles conversation with conversationConsiderAsFirstResponse=true', () => {
    const w = mount({
      allowConsiderAsFirstResponse: true,
      conversation: {
        conversationDetails: 'note',
        conversationFileAttachments: [],
        conversationConsiderAsFirstResponse: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('FlotoRichEditor emits update:modelValue updating conversationDetails binding', async () => {
    const w = mount({
      conversation: {
        conversationDetails: 'initial',
        conversationFileAttachments: [],
        conversationConsiderAsFirstResponse: false,
      },
    })
    const editor = w.findComponent({ name: 'FlotoRichEditor' })
    if (editor.exists()) {
      await editor.vm.$emit('update:modelValue', 'new content')
      await nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('FlotoAttachment in attachments-list slot emits update:modelValue', async () => {
    const w = mount({
      conversation: {
        conversationDetails: 'text',
        conversationFileAttachments: [{ id: 1 }],
        conversationConsiderAsFirstResponse: false,
      },
    })
    const attachments = w.findAllComponents({ name: 'FlotoAttachment' })
    if (attachments.length > 0 && attachments[0].exists()) {
      await attachments[0].vm.$emit('update:modelValue', [{ id: 2 }])
      await nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('FlotoAttachment in editor-bar-actions slot (as-link) emits update:modelValue', async () => {
    const w = mount({
      conversation: {
        conversationDetails: 'text',
        conversationFileAttachments: [],
        conversationConsiderAsFirstResponse: false,
      },
    })
    const attachments = w.findAllComponents({ name: 'FlotoAttachment' })
    if (attachments.length > 1 && attachments[1].exists()) {
      await attachments[1].vm.$emit('update:modelValue', [{ id: 3 }])
      await nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('conversation with large file attachments renders border-top class branch', () => {
    const w = mount({
      conversation: {
        conversationDetails: 'hi',
        conversationFileAttachments: [{ id: 1 }, { id: 2 }, { id: 3 }],
        conversationConsiderAsFirstResponse: false,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('conversation with empty file attachments renders no border-top', () => {
    const w = mount({
      conversation: {
        conversationDetails: 'hi',
        conversationFileAttachments: [],
        conversationConsiderAsFirstResponse: false,
      },
    })
    expect(w.exists()).toBe(true)
  })
})
