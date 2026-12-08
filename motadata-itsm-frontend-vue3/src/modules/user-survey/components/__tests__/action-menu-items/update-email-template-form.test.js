import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'gid'),
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    props: ['moduleName', 'placement'],
    emits: ['selected', 'hide', 'is-open'],
    template: '<div class="stub-KeywordSelector" />',
    methods: { handleClose() {} },
  },
}))

import UpdateEmailTemplateForm from '../../action-menu-items/update-email-template-form.vue'

const FlotoFormItemStub = {
  name: 'FlotoFormItem',
  props: ['modelValue', 'placeholder', 'label', 'rules', 'id'],
  emits: ['update:modelValue'],
  template:
    '<div class="stub-FlotoFormItem" :data-label="label"><slot name="before-input" /><slot /></div>',
}

const FlotoRichEditorStub = {
  name: 'FlotoRichEditor',
  props: ['modelValue'],
  emits: ['update:modelValue'],
  template: '<div class="stub-FlotoRichEditor" />',
  methods: { addContentAtCurrentPosition: vi.fn(), focus: vi.fn() },
}

const mountForm = (overrides = {}) =>
  mount(UpdateEmailTemplateForm, {
    props: {
      modelValue: { emailSubject: 's', emailContent: 'c' },
      moduleName: 'user_survey',
      ...overrides,
    },
    global: {
      stubs: {
        FlotoFormItem: FlotoFormItemStub,
        FlotoRichEditor: FlotoRichEditorStub,
      },
    },
  })

describe('UpdateEmailTemplateForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders both subject + content form items', () => {
    const wrapper = mountForm()
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(items).toHaveLength(2)
    expect(items[0].props('label')).toBe('subject')
    expect(items[1].props('label')).toBe('content')
  })

  it('renders the rich-text editor for content', () => {
    const wrapper = mountForm()
    expect(wrapper.findComponent({ name: 'FlotoRichEditor' }).exists()).toBe(true)
  })

  it('renders two KeywordSelector instances (subject + content)', () => {
    const wrapper = mountForm()
    expect(wrapper.findAllComponents({ name: 'KeywordSelector' })).toHaveLength(2)
  })

  it('passes moduleName down to keyword selectors', () => {
    const wrapper = mountForm({ moduleName: 'schedule_survey' })
    wrapper.findAllComponents({ name: 'KeywordSelector' }).forEach((sel) => {
      expect(sel.props('moduleName')).toBe('schedule_survey')
    })
  })

  it('uses the keywordPlacement prop on keyword selectors (default bottomLeft)', () => {
    const wrapper = mountForm()
    wrapper.findAllComponents({ name: 'KeywordSelector' }).forEach((sel) => {
      expect(sel.props('placement')).toBe('bottomLeft')
    })
  })

  it('respects custom keywordPlacement', () => {
    const wrapper = mountForm({ keywordPlacement: 'topLeft' })
    wrapper.findAllComponents({ name: 'KeywordSelector' }).forEach((sel) => {
      expect(sel.props('placement')).toBe('topLeft')
    })
  })

  it('handles undefined modelValue safely (subject + content default to undefined)', () => {
    const wrapper = mountForm({ modelValue: undefined })
    expect(wrapper.exists()).toBe(true)
  })

  it('content keyword inserts via FlotoRichEditor.addContentAtCurrentPosition', async () => {
    const wrapper = mountForm()
    const selectors = wrapper.findAllComponents({ name: 'KeywordSelector' })
    const editor = wrapper.findComponent({ name: 'FlotoRichEditor' })
    const spy = vi.spyOn(editor.vm, 'addContentAtCurrentPosition')
    // selectors[1] is the content selector — emit selected
    await selectors[1].vm.$emit('selected', { keyword: '{name}' })
    expect(spy).toHaveBeenCalledWith('{name}')
  })

  it('declares moduleName as required', () => {
    expect(UpdateEmailTemplateForm.props.moduleName.required).toBe(true)
    expect(UpdateEmailTemplateForm.props.keywordPlacement.default).toBe('bottomLeft')
  })

  it('subject v-model emits update:modelValue with new emailSubject', async () => {
    const wrapper = mountForm({ modelValue: { emailSubject: 'old', emailContent: 'c' } })
    const subjectItem = wrapper.findAllComponents({ name: 'FlotoFormItem' })[0]
    await subjectItem.vm.$emit('update:modelValue', 'new subject')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      emailSubject: 'new subject',
    })
  })

  it('content v-model emits update:modelValue with new emailContent', async () => {
    const wrapper = mountForm({ modelValue: { emailSubject: 's', emailContent: 'old' } })
    const contentItem = wrapper.findAllComponents({ name: 'FlotoFormItem' })[1]
    await contentItem.vm.$emit('update:modelValue', 'new content')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      emailContent: 'new content',
    })
  })

  it('subjectKeywordPopupIsOpen(true) calls handleClose on the content keyword popup', async () => {
    const wrapper = mountForm()
    const selectors = wrapper.findAllComponents({ name: 'KeywordSelector' })
    const contentSelectorSpy = vi.spyOn(selectors[1].vm, 'handleClose')
    await selectors[0].vm.$emit('is-open', true)
    expect(contentSelectorSpy).toHaveBeenCalled()
  })

  it('contentKeywordPopupIsOpen(true) calls handleClose on the subject keyword popup', async () => {
    const wrapper = mountForm()
    const selectors = wrapper.findAllComponents({ name: 'KeywordSelector' })
    const subjectSelectorSpy = vi.spyOn(selectors[0].vm, 'handleClose')
    await selectors[1].vm.$emit('is-open', true)
    expect(subjectSelectorSpy).toHaveBeenCalled()
  })

  it('content keyword hide event calls focus on the rich editor', async () => {
    const wrapper = mountForm()
    const editor = wrapper.findComponent({ name: 'FlotoRichEditor' })
    const focusSpy = vi.spyOn(editor.vm, 'focus')
    const selectors = wrapper.findAllComponents({ name: 'KeywordSelector' })
    await selectors[1].vm.$emit('hide')
    expect(focusSpy).toHaveBeenCalled()
  })

  it('insertKeywordForSubject inserts keyword into subject at cursor position', async () => {
    const wrapper = mountForm({ modelValue: { emailSubject: 'hello', emailContent: 'c' } })
    let selectionStartVal = 5
    const mockInput = {
      value: 'hello',
      focus: vi.fn(),
      get selectionStart() {
        return selectionStartVal
      },
      set selectionStart(v) {
        selectionStartVal = v
      },
    }
    const originalQS = document.querySelector
    document.querySelector = vi.fn().mockReturnValue(mockInput)
    const selectors = wrapper.findAllComponents({ name: 'KeywordSelector' })
    await selectors[0].vm.$emit('selected', { keyword: '{name}' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0].emailSubject).toContain('{name}')
    document.querySelector = originalQS
  })

  it('subjectKeywordSelectorHide calls focus on the subject input element', async () => {
    const wrapper = mountForm()
    const mockInput = { focus: vi.fn() }
    const originalQS = document.querySelector
    document.querySelector = vi.fn().mockReturnValue(mockInput)
    const selectors = wrapper.findAllComponents({ name: 'KeywordSelector' })
    await selectors[0].vm.$emit('hide')
    expect(mockInput.focus).toHaveBeenCalled()
    document.querySelector = originalQS
  })
})

// The rich editor stub above emits nothing, so the content v-model never wrote back.
describe('UpdateEmailTemplateForm — content write-back', () => {
  const editorStub = {
    name: 'FlotoRichEditor',
    props: {
      modelValue: { default: undefined },
      minRows: { type: Number, default: undefined },
      maxHeight: { type: Number, default: undefined },
      affixToolbar: { type: Boolean, default: true },
      placeholder: { type: String, default: undefined },
      disallowedExtensions: { type: Array, default: () => [] },
    },
    emits: ['update:modelValue'],
    template: '<div class="rich-editor" />',
  }

  const mountWithEditor = (overrides = {}) =>
    mount(UpdateEmailTemplateForm, {
      props: {
        modelValue: { emailSubject: 's', emailContent: 'c' },
        moduleName: 'user_survey',
        ...overrides,
      },
      global: { stubs: { FlotoFormItem: FlotoFormItemStub, FlotoRichEditor: editorStub } },
    })

  beforeEach(() => vi.clearAllMocks())

  it('configures the editor for survey email content', () => {
    const wrapper = mountWithEditor()
    const editor = wrapper.findComponent({ name: 'FlotoRichEditor' })
    expect(editor.props('minRows')).toBe(5)
    expect(editor.props('maxHeight')).toBe(200)
    expect(editor.props('affixToolbar')).toBe(false)
    expect(editor.props('disallowedExtensions')).toEqual(['video'])
  })

  it('emits the updated content upward when the editor changes', async () => {
    const wrapper = mountWithEditor()
    await wrapper
      .findComponent({ name: 'FlotoRichEditor' })
      .vm.$emit('update:modelValue', '<p>new</p>')
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toHaveLength(1)
    expect(emitted[0][0]).toMatchObject({ emailSubject: 's', emailContent: '<p>new</p>' })
  })
})
