import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../conversation-action-add-box.vue', () => ({
  default: {
    name: 'ConversationActionAddBox',
    props: ['conversation', 'action', 'allowKnowledges', 'allowTemplates'],
    emits: ['change'],
    template: '<div class="conversation-action-add-box" />',
  },
}))

import TicketWorkActionInput from '../ticket-work-action-input.vue'

describe('TicketWorkActionInput', () => {
  const modelValue = { conversationDetails: 'hello', attachments: [] }
  const action = { crossModuleAction: false }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(TicketWorkActionInput, { props: { modelValue, action } })
    expect(wrapper.exists()).toBe(true)
  })

  it('passes modelValue as conversation to ConversationActionAddBox', () => {
    const wrapper = mount(TicketWorkActionInput, { props: { modelValue, action } })
    const addBox = wrapper.findComponent({ name: 'ConversationActionAddBox' })
    expect(addBox.props('conversation')).toMatchObject(modelValue)
  })

  it('passes action prop to ConversationActionAddBox', () => {
    const wrapper = mount(TicketWorkActionInput, { props: { modelValue, action } })
    const addBox = wrapper.findComponent({ name: 'ConversationActionAddBox' })
    expect(addBox.props('action')).toMatchObject(action)
  })

  it('handleChange merges modelValue with change and emits update:modelValue', async () => {
    const wrapper = mount(TicketWorkActionInput, { props: { modelValue, action } })
    const addBox = wrapper.findComponent({ name: 'ConversationActionAddBox' })
    await addBox.vm.$emit('change', { conversationDetails: 'new content' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      attachments: [],
      conversationDetails: 'new content',
    })
  })

  it('handleChange does not lose existing modelValue keys', async () => {
    const wrapper = mount(TicketWorkActionInput, {
      props: { modelValue: { ...modelValue, extra: true }, action },
    })
    const addBox = wrapper.findComponent({ name: 'ConversationActionAddBox' })
    await addBox.vm.$emit('change', { conversationDetails: 'updated' })
    expect(wrapper.emitted('update:modelValue')[0][0].extra).toBe(true)
  })
})
