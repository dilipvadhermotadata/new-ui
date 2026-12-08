import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../../../icons', () => new Proxy({}, { get: () => 'mock-icon' }))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: { id: '42' } }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/components/chat/chat-api', () => ({
  chatPreviewSendMessageApi: vi.fn(() => Promise.resolve([])),
}))

import ChatFlowPreview from '../../preview/chat-flow-preview.vue'

function createWrapper() {
  return shallowMount(ChatFlowPreview, {
    global: {
      provide: {
        chatConfigContext: { config: {} },
      },
      stubs: {
        MPopover: {
          template:
            '<div class="mock-popover"><slot name="trigger" /><slot name="content" /></div>',
          props: ['placement', 'overlayClassName', 'overlayStyle'],
        },
        MButton: {
          template: '<button class="mock-btn"><slot /></button>',
          props: ['variant'],
        },
        AIBot: {
          template: '<div class="mock-ai-bot" />',
          props: ['isChatPreview', 'historyMessages', 'chatConfig'],
        },
      },
    },
  })
}

describe('ChatFlowPreview (chat-flow-preview.vue)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-popover').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(ChatFlowPreview.name || ChatFlowPreview.__name).toMatch(/ChatFlowPreview/i)
  })

  it('renders a preview button', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-btn').exists()).toBe(true)
    expect(wrapper.find('.mock-btn').text()).toContain('preview')
  })

  it('renders AIBot component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-ai-bot').exists()).toBe(true)
  })

  it('handleOpenChange calls getInitMessages when open is true', async () => {
    const { chatPreviewSendMessageApi } = await import('@/components/chat/chat-api')
    chatPreviewSendMessageApi.mockResolvedValue([{ text: 'Hello' }])
    const wrapper = createWrapper()
    wrapper.vm.handleOpenChange(true)
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    expect(chatPreviewSendMessageApi).toHaveBeenCalledWith('', '42', { init: true })
  })

  it('handleOpenChange does nothing when open is false', async () => {
    const { chatPreviewSendMessageApi } = await import('@/components/chat/chat-api')
    chatPreviewSendMessageApi.mockClear()
    const wrapper = createWrapper()
    wrapper.vm.handleOpenChange(false)
    expect(chatPreviewSendMessageApi).not.toHaveBeenCalled()
  })

  it('getInitMessages updates defaultMessages and increments botRenderCount', async () => {
    const { chatPreviewSendMessageApi } = await import('@/components/chat/chat-api')
    chatPreviewSendMessageApi.mockResolvedValue([{ text: 'msg1' }, { text: 'msg2' }])
    const wrapper = createWrapper()
    const initialCount = wrapper.vm.botRenderCount
    wrapper.vm.getInitMessages()
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.defaultMessages).toEqual([{ text: 'msg1' }, { text: 'msg2' }])
    expect(wrapper.vm.botRenderCount).toBe(initialCount + 1)
  })

  it('defaultMessages starts as empty array', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.defaultMessages).toEqual([])
  })

  it('botRenderCount starts at 1', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.botRenderCount).toBe(1)
  })
})
