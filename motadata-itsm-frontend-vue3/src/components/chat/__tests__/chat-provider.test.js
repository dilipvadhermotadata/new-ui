import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@modules/it-infrastructure/it-infrastructure-api', () => ({
  getChatConfigApi: vi.fn().mockResolvedValue({ enabled: true }),
}))

const { mockBus } = vi.hoisted(() => {
  const mockBus = { on: vi.fn(), off: vi.fn(), emit: vi.fn() }
  return { mockBus }
})
vi.mock('@utils/emitter', () => ({ default: mockBus }))

vi.mock('@/state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ({ fetch: vi.fn() }),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({ loggedIn: true, user: { id: 1 } }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: [] } }),
}))

vi.mock('@/constants', () => ({ default: { REQUEST: 'request', CHAT: 'chat' } }))

import ChatProvider from '../chat-provider.vue'

describe('ChatProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(ChatProvider, {
      slots: { default: '<div>child</div>' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mount(ChatProvider, {
      slots: { default: '<div class="test-child">child</div>' },
    })
    expect(wrapper.find('.test-child').exists()).toBe(true)
  })

  it('provides chatConfig to children', () => {
    const wrapper = mount(ChatProvider)
    const state = wrapper.vm.$.setupState
    expect(state.config).toBeDefined()
  })

  it('registers chat_config_updated listener on mount', () => {
    mount(ChatProvider)
    expect(mockBus.on).toHaveBeenCalledWith('chat_config_updated', expect.any(Function))
  })
})
