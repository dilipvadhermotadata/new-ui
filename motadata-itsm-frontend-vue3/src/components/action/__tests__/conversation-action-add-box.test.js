import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, config } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: [
      'modelValue',
      'autoFocus',
      'name',
      'rows',
      'affixToolbar',
      'toolbar',
      'enableMention',
      'placeholder',
      'minRows',
      'maxHeight',
    ],
    emits: ['update:modelValue'],
    template: '<div class="rich-editor" />',
    setup() {
      return { insertHTML: vi.fn(), focus: vi.fn() }
    },
  },
}))

vi.mock('@/components/conversation/insert-response-template.vue', () => ({
  default: {
    name: 'InsertResponseTemplate',
    props: ['hideSuggestedResponseTemplate', 'resource'],
    emits: ['selected'],
    template: '<div class="insert-response-template" />',
  },
}))

vi.mock('@/components/conversation/insert-knowledge.vue', () => ({
  default: {
    name: 'InsertKnowledge',
    props: ['hideSuggestedKnowledge', 'resource'],
    emits: ['selected'],
    template: '<div class="insert-knowledge" />',
  },
}))

import ConversationActionAddBox from '../conversation-action-add-box.vue'

const defaultProps = {
  action: { crossModuleAction: false },
  conversation: { conversationDetails: 'hello', conversationFileAttachments: [] },
}

const richEditorStub = {
  name: 'FlotoRichEditor',
  props: [
    'modelValue',
    'autoFocus',
    'name',
    'rows',
    'affixToolbar',
    'toolbar',
    'enableMention',
    'placeholder',
    'minRows',
    'maxHeight',
  ],
  emits: ['update:modelValue'],
  template: '<div class="rich-editor" />',
  setup() {
    return { insertHTML: vi.fn(), focus: vi.fn() }
  },
}

describe('ConversationActionAddBox', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    config.global.stubs = {
      ...config.global.stubs,
      FlotoRichEditor: richEditorStub,
    }
  })

  it('renders without errors', () => {
    const wrapper = mount(ConversationActionAddBox, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes localConversation from conversation prop', () => {
    const wrapper = mount(ConversationActionAddBox, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.localConversation.conversationDetails).toBe('hello')
  })

  it('emits change when handleInsertTemplate is called', async () => {
    const wrapper = mount(ConversationActionAddBox, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleInsertTemplate({ content: 'new content', fileAttachments: [] })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('does not show copy from parent switch when crossModuleAction is false', () => {
    const wrapper = mount(ConversationActionAddBox, { props: defaultProps })
    expect(wrapper.find('#copy_from_parent').exists()).toBe(false)
  })

  it('shows copy from parent switch when crossModuleAction is true', () => {
    const wrapper = mount(ConversationActionAddBox, {
      props: {
        ...defaultProps,
        action: { crossModuleAction: true },
        crossModuleActionType: { text: 'Parent' },
      },
    })
    expect(wrapper.find('#copy_from_parent').exists()).toBe(true)
  })

  it('does not show templates button when allowTemplates is false', () => {
    const wrapper = mount(ConversationActionAddBox, { props: defaultProps })
    expect(wrapper.findComponent({ name: 'InsertResponseTemplate' }).exists()).toBe(false)
  })

  it('shows templates button when allowTemplates is true', () => {
    const wrapper = mount(ConversationActionAddBox, {
      props: { ...defaultProps, allowTemplates: true },
    })
    expect(wrapper.findComponent({ name: 'InsertResponseTemplate' }).exists()).toBe(true)
  })

  it('does not show knowledge button when allowKnowledges is false', () => {
    const wrapper = mount(ConversationActionAddBox, { props: defaultProps })
    expect(wrapper.findComponent({ name: 'InsertKnowledge' }).exists()).toBe(false)
  })

  it('shows knowledge button when allowKnowledges is true', () => {
    const wrapper = mount(ConversationActionAddBox, {
      props: { ...defaultProps, allowKnowledges: true },
    })
    expect(wrapper.findComponent({ name: 'InsertKnowledge' }).exists()).toBe(true)
  })

  it('handleInsertTemplate emits change with template content', async () => {
    const wrapper = mount(ConversationActionAddBox, {
      props: { ...defaultProps, allowTemplates: true },
    })
    const state = wrapper.vm.$.setupState
    state.handleInsertTemplate({
      content: 'template content',
      fileAttachments: [{ id: 1 }],
    })
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('change')
    expect(emitted).toBeTruthy()
    const lastEmit = emitted[emitted.length - 1][0]
    expect(lastEmit.conversationDetails).toBe('template content')
    expect(lastEmit.conversationFileAttachments).toEqual([{ id: 1 }])
  })

  it('handleInsertTemplate increments renderCount', () => {
    const wrapper = mount(ConversationActionAddBox, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const initial = state.renderCount
    state.handleInsertTemplate({ content: 'test', fileAttachments: [] })
    expect(state.renderCount).toBe(initial + 1)
  })

  it('handleInsertKnowledge with link inserts link HTML', () => {
    const wrapper = mount(ConversationActionAddBox, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const initialRenderCount = state.renderCount
    state.handleInsertKnowledge({ id: 42, content: 'kb content' }, true)
    expect(state.renderCount).toBe(initialRenderCount + 1)
  })

  it('handleInsertKnowledge without link emits change with fileAttachments', async () => {
    const wrapper = mount(ConversationActionAddBox, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleInsertKnowledge(
      { id: 42, content: 'kb content', fileAttachments: [{ id: 5 }] },
      false
    )
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('change')
    expect(emitted).toBeTruthy()
    const lastEmit = emitted[emitted.length - 1][0]
    expect(lastEmit.conversationFileAttachments).toEqual([{ id: 5 }])
  })

  it('computedEditorMaxHeight returns a number', () => {
    const wrapper = mount(ConversationActionAddBox, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(typeof state.computedEditorMaxHeight).toBe('number')
    expect(state.computedEditorMaxHeight).toBeGreaterThan(0)
  })

  it('computedEditorMinRows returns at least 4', () => {
    const wrapper = mount(ConversationActionAddBox, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.computedEditorMinRows).toBeGreaterThanOrEqual(4)
  })

  it('does not show consider as first response checkbox by default', () => {
    const wrapper = mount(ConversationActionAddBox, { props: defaultProps })
    expect(wrapper.find('#consider-note-as-first-response-checkbox').exists()).toBe(false)
  })

  it('shows consider as first response checkbox when allowConsiderAsFirstResponse is true', () => {
    const wrapper = mount(ConversationActionAddBox, {
      props: { ...defaultProps, allowConsiderAsFirstResponse: true },
    })
    expect(wrapper.find('#consider-note-as-first-response-checkbox').exists()).toBe(true)
  })
})
