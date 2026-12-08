import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

vi.mock('@/components/data-picker/response-template-picker.vue', () => ({
  default: {
    name: 'ResponseTemplatePicker',
    props: ['modelValue', 'moduleName'],
    emits: ['update:modelValue', 'selected'],
    template: '<div class="response-template-picker" />',
  },
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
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
    template: '<div class="rich-editor" />',
  },
}))

import ReplyToRequesterInput from '../reply-to-requester-action.vue'

describe('ReplyToRequesterInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = {
    modelValue: { content: 'Hello', fileAttachments: [] },
    moduleName: 'request',
  }

  it('renders without errors', () => {
    const wrapper = mount(ReplyToRequesterInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads content from modelValue', () => {
    const wrapper = mount(ReplyToRequesterInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.content).toBe('Hello')
  })

  it('emits update:modelValue with content when set', async () => {
    const wrapper = mount(ReplyToRequesterInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.content = 'Updated content'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ content: 'Updated content' })
  })

  it('reads fileAttachments from modelValue', () => {
    const wrapper = mount(ReplyToRequesterInput, {
      props: { ...defaultProps, modelValue: { content: '', fileAttachments: [{ id: 1 }] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.fileAttachments).toEqual([{ id: 1 }])
  })

  it('emits update:modelValue with fileAttachments when set', async () => {
    const wrapper = mount(ReplyToRequesterInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.fileAttachments = [{ id: 99 }]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      fileAttachments: [{ id: 99 }],
    })
  })

  it('handleSelectedResponseTemplate emits content and fileAttachments from template', async () => {
    const wrapper = mount(ReplyToRequesterInput, { props: defaultProps })
    const picker = wrapper.findComponent({ name: 'ResponseTemplatePicker' })
    await picker.vm.$emit('selected', {
      content: 'Template content',
      fileAttachments: [{ id: 5 }],
    })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.content).toBe('Template content')
    expect(emitted.fileAttachments).toEqual([{ id: 5 }])
  })

  it('handleSelectedResponseTemplate increments contentRenderCount', async () => {
    const wrapper = mount(ReplyToRequesterInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const initial = state.contentRenderCount
    const picker = wrapper.findComponent({ name: 'ResponseTemplatePicker' })
    await picker.vm.$emit('selected', { content: 'X', fileAttachments: [] })
    expect(state.contentRenderCount).toBe(initial + 1)
  })

  it('does not render file attachment section when fileAttachments is empty', () => {
    const wrapper = mount(ReplyToRequesterInput, {
      props: { ...defaultProps, modelValue: { content: '', fileAttachments: [] } },
    })
    expect(wrapper.find('#file-attachment').exists()).toBe(false)
  })

  it('renders file attachment section when fileAttachments has items', () => {
    const wrapper = mount(ReplyToRequesterInput, {
      props: { ...defaultProps, modelValue: { content: '', fileAttachments: [{ id: 1 }] } },
    })
    expect(wrapper.find('#file-attachment').exists()).toBe(true)
  })

  it('does not lose other modelValue keys when setting content', async () => {
    const wrapper = mount(ReplyToRequesterInput, {
      props: { ...defaultProps, modelValue: { content: '', extra: 'keep' } },
    })
    const state = wrapper.vm.$.setupState
    state.content = 'New'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0].extra).toBe('keep')
  })
})
