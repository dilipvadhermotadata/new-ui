import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: { id: '42' }, name: 'aibot-chatflow-view', fullPath: '/test/42' }),
}))

const mockGetChatFlowDetailApi = vi.fn()

vi.mock('../../../../../api/ai-bot-api.js', () => ({
  getChatFlowDetailApi: (...args) => mockGetChatFlowDetailApi(...args),
}))

vi.mock('@/components/flowbuilder/builder.vue', () => ({
  default: { name: 'FlowBuilder', template: '<div />' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ChatFlowDetail from '../detail.vue'

describe('ChatFlowDetail', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockGetChatFlowDetailApi.mockResolvedValue({ id: 42, name: 'Test Flow', nodes: [] })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ChatFlowDetail)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name ChatFlowDetail', () => {
    const wrapper = shallowMount(ChatFlowDetail)
    expect(wrapper.vm.$options.name).toBe('ChatFlowDetail')
  })

  it('calls getChatFlowDetailApi with route.params.id on mount', async () => {
    shallowMount(ChatFlowDetail)
    await flushPromises()
    expect(mockGetChatFlowDetailApi).toHaveBeenCalledWith('42')
  })

  it('populates chatFlowData from API response', async () => {
    const wrapper = shallowMount(ChatFlowDetail)
    await flushPromises()
    expect(wrapper.vm.$.setupState.chatFlowData).toEqual({ id: 42, name: 'Test Flow', nodes: [] })
  })

  it('chatFlowData initializes as empty object before API resolves', () => {
    // prevent resolution during this test
    mockGetChatFlowDetailApi.mockReturnValue(new Promise(() => {}))
    const wrapper = shallowMount(ChatFlowDetail)
    expect(wrapper.vm.$.setupState.chatFlowData).toEqual({})
  })
})
