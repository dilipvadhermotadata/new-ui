import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('../../../utils/markdown', () => ({
  renderMarkdown: (c) => `<p>${c || ''}</p>`,
  setupCopyCodeDelegation: vi.fn(),
}))

vi.mock('@/utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

vi.mock('../../../composables/useAiChat', () => ({
  useAiChat: () => ({
    messages: ref([]),
    isStreaming: ref(false),
    toolCalls: { hasActiveToolCalls: ref(false) },
    currentStreamingMessage: ref(null),
  }),
}))

import AssistantMessage from '../AssistantMessage.vue'

describe('AssistantMessage', () => {
  function mountCmp(props = {}) {
    return mount(AssistantMessage, {
      props: {
        message: {
          id: 'a1',
          content: 'Hello there',
          role: 'assistant',
          type: 'text',
          metadata: {},
        },
        ...props,
      },
      global: {
        stubs: {
          AiGradientIcon: { template: '<span />' },
          CitationList: { template: '<div />' },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders markdown content', () => {
    const wrapper = mountCmp()
    expect(wrapper.html()).toContain('<p>Hello there</p>')
  })

  it('shows avatar when showAvatar is true', () => {
    const wrapper = mountCmp({ showAvatar: true })
    expect(wrapper.html()).toContain('ask-ai')
  })

  it('hides avatar when showAvatar is false', () => {
    const wrapper = mountCmp({ showAvatar: false })
    // No avatar, spacer div is shown
    const avatarDivs = wrapper.findAll('.w-5')
    expect(avatarDivs.length).toBeGreaterThan(0)
  })

  it('default props', () => {
    const wrapper = mountCmp()
    expect(wrapper.props('showActions')).toBe(true)
    expect(wrapper.props('showAvatar')).toBe(true)
  })

  it('hasContent is true when message has content', () => {
    const wrapper = mountCmp({
      message: { id: 'a1', content: 'Hello', role: 'assistant', type: 'text', metadata: {} },
    })
    expect(wrapper.vm.$.setupState.hasContent).toBe(true)
  })

  it('hasContent is false when message content is empty', () => {
    const wrapper = mountCmp({
      message: { id: 'a1', content: '', role: 'assistant', type: 'text', metadata: {} },
    })
    expect(wrapper.vm.$.setupState.hasContent).toBeFalsy()
  })

  it('hasContent is false when message content is null', () => {
    const wrapper = mountCmp({
      message: { id: 'a1', content: null, role: 'assistant', type: 'text', metadata: {} },
    })
    expect(wrapper.vm.$.setupState.hasContent).toBeFalsy()
  })

  it('isRunCompleted is false when showActions is false', () => {
    const wrapper = mountCmp({ showActions: false })
    expect(wrapper.vm.$.setupState.isRunCompleted).toBe(false)
  })

  it('isRunCompleted is false when message is partial', () => {
    const wrapper = mountCmp({
      message: {
        id: 'a1',
        content: 'Hi',
        role: 'assistant',
        type: 'text',
        metadata: { isPartial: true },
      },
    })
    expect(wrapper.vm.$.setupState.isRunCompleted).toBe(false)
  })

  it('isRunCompleted is true when streaming done and message is the last in turn', async () => {
    // The existing mock returns: messages=[], isStreaming=false, hasActiveToolCalls=false, currentStreamingMessage=null
    // With messages=[], idx=-1 → nextUserIdx=-1 → bound=0, slice is empty → no subsequent assistant msg
    // nextUserIdx === -1 so check isCompleted: all false refs → isCompleted=true → returns true
    const wrapper = mountCmp()
    expect(wrapper.vm.$.setupState.isRunCompleted).toBe(true)
  })

  it('handleCopyMessage calls copyToClipboard and emits copy', async () => {
    const { copyToClipboard } = await import('@/utils/copy-to-clipboard')
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    await state.handleCopyMessage()
    expect(copyToClipboard).toHaveBeenCalled()
    expect(wrapper.emitted('copy')).toBeTruthy()
    expect(wrapper.emitted('copy')[0][0]).toBe(true)
  })

  it('handleCopyMessage sets copied to true temporarily', async () => {
    vi.useFakeTimers()
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    await state.handleCopyMessage()
    expect(state.copied).toBe(true)
    vi.advanceTimersByTime(2100)
    expect(state.copied).toBe(false)
    vi.useRealTimers()
  })
})
