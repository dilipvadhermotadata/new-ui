import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useRoute: () => ({ params: {} }),
}))

vi.mock('@/composables/useCurrentModule', () => ({
  useCurrentModule: () => ({
    getRoute: (name, opts) => ({ name, ...opts }),
  }),
}))

import AIBotLanding from '../ai-bot-landing.vue'

const mountComp = () => mount(AIBotLanding)

describe('AIBotLanding', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders greeting text', () => {
    const wrapper = mountComp()
    expect(wrapper.text()).toContain('Hi there')
    expect(wrapper.text()).toContain('we are here to help you')
  })

  it('searchTerm initializes as empty string', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.searchTerm).toBe('')
  })

  it('emits start-chat when send message button is clicked', async () => {
    const wrapper = mountComp()
    const btn = wrapper.findComponent({ name: 'MButton' })
    await btn.trigger('click')
    expect(wrapper.emitted('start-chat')).toBeTruthy()
  })

  it('emits view-conversation when anchor link is clicked', async () => {
    const wrapper = mountComp()
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    await anchor.trigger('click')
    expect(wrapper.emitted('view-conversation')).toBeTruthy()
  })

  it('searchKb navigates to all-articles route', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'test query'
    state.searchKb()
    expect(mockPush).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'all-articles',
        state: { keyword: 'test query' },
      })
    )
  })

  it('renders content sections', () => {
    const wrapper = mountComp()
    expect(wrapper.text()).toContain('Start a conversation')
    expect(wrapper.text()).toContain('Find your answer now')
  })
})
