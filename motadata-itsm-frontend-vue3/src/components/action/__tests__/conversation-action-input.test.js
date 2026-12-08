import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../conversation-action-add-box.vue', () => ({
  default: {
    name: 'ConversationActionAddBox',
    props: [
      'conversation',
      'action',
      'allowKnowledges',
      'allowTemplates',
      'allowConsiderAsFirstResponse',
    ],
    emits: ['change'],
    template: '<div class="conversation-action-add-box" />',
  },
}))

import ConversationActionInput from '../conversation-action-input.vue'

describe('ConversationActionInput', () => {
  const modelValue = { conversationDetails: 'hello', attachments: [] }
  const action = { crossModuleAction: false }

  it('renders without errors', () => {
    const wrapper = mount(ConversationActionInput, {
      props: { modelValue, action },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('passes modelValue as conversation to ConversationActionAddBox', () => {
    const wrapper = mount(ConversationActionInput, {
      props: { modelValue, action },
    })
    const addBox = wrapper.findComponent({ name: 'ConversationActionAddBox' })
    expect(addBox.props('conversation')).toMatchObject(modelValue)
  })

  it('handleChange merges modelValue with change and emits update:modelValue', async () => {
    const wrapper = mount(ConversationActionInput, {
      props: { modelValue, action },
    })
    const addBox = wrapper.findComponent({ name: 'ConversationActionAddBox' })
    await addBox.vm.$emit('change', { conversationDetails: 'new content' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      attachments: [],
      conversationDetails: 'new content',
    })
  })

  it('handleChange does not lose existing modelValue keys', async () => {
    const wrapper = mount(ConversationActionInput, {
      props: { modelValue: { ...modelValue, extra: true }, action },
    })
    const addBox = wrapper.findComponent({ name: 'ConversationActionAddBox' })
    await addBox.vm.$emit('change', { conversationDetails: 'updated' })
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.extra).toBe(true)
  })
})
