import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('../conversation.vue', () => ({
  default: {
    name: 'Conversation',
    template: '<div class="conversation-stub" />',
    props: [
      'id',
      'type',
      'disabled',
      'canEdit',
      'canDelete',
      'isPrivate',
      'text',
      'createdAt',
      'attachments',
      'owner',
      'rating',
      'fieldValueDetails',
      'subject',
      'emailIds',
      'ccEmailIds',
      'usePrivateIndicator',
      'inlineEdit',
      'isDraft',
    ],
  },
}))

vi.mock('../api', () => ({
  getConversationApi: vi.fn().mockResolvedValue({
    id: 1,
    type: 'note',
    text: 'Test conversation',
    isPrivate: false,
    createdAt: Date.now(),
    fileAttachments: [],
    conversationState: 'sent',
  }),
}))

import ConversationViewDrawer from '../components/conversation-view-drawer.vue'
import { getConversationApi } from '../api'

const mountComp = (props = {}) =>
  mount(ConversationViewDrawer, {
    props: {
      conversationId: 1,
      ...props,
    },
  })

describe('ConversationViewDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes state correctly', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.showDrawer).toBe(false)
    expect(state.conversation).toBeNull()
  })

  it('triggerAction emits trigger event', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('triggerAction calls getConversationApi', () => {
    const wrapper = mountComp({ conversationId: 42 })
    const state = wrapper.vm.$.setupState
    state.triggerAction()
    expect(getConversationApi).toHaveBeenCalledWith(42)
  })

  it('triggerAction sets showDrawer after timeout', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.triggerAction()
    expect(state.showDrawer).toBe(false)
    vi.advanceTimersByTime(400)
    expect(state.showDrawer).toBe(true)
  })

  it('getConversation fetches and sets conversation data', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.getConversation()
    await flushPromises()
    expect(state.conversation).toEqual({
      id: 1,
      type: 'note',
      text: 'Test conversation',
      isPrivate: false,
      createdAt: expect.any(Number),
      fileAttachments: [],
      conversationState: 'sent',
    })
  })

  it('hideDrawer sets showDrawer to false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.showDrawer = true
    state.hideDrawer()
    expect(state.showDrawer).toBe(false)
  })
})
