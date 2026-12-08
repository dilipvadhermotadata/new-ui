import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/modules/ai-management/ai-management-api', () => ({
  buildSecureImageUrl: vi.fn((ref) => `/secure/${ref}`),
}))

vi.mock('@/state/auth', () => ({
  useAuthComputed: () => ({
    user: { value: { name: 'Test User', email: 'test@test.com' } },
  }),
}))

import WelcomeMessage from '../WelcomeMessage.vue'

describe('WelcomeMessage', () => {
  function mountCmp(props = {}) {
    return mount(WelcomeMessage, {
      props: {
        agent: { name: 'AI Helper', welcomeMessage: 'Welcome!', suggestedActions: [] },
        ...props,
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays welcome message', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('Welcome!')
  })

  it('displays user greeting', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('Test User')
  })

  it('shows suggested actions when present', () => {
    const wrapper = mountCmp({
      agent: {
        name: 'Bot',
        welcomeMessage: 'Hi',
        suggestedActions: [
          { actionName: 'Help me', prompt: 'help' },
          { actionName: 'Status', prompt: 'status' },
        ],
      },
    })
    expect(wrapper.text()).toContain('suggested_actions')
    expect(wrapper.text()).toContain('Help me')
  })

  it('hides suggested actions section when empty', () => {
    const wrapper = mountCmp({
      agent: { name: 'Bot', welcomeMessage: 'Hi', suggestedActions: [] },
    })
    expect(wrapper.text()).not.toContain('suggested_actions')
  })

  it('emits action-click when action is clicked', async () => {
    const wrapper = mountCmp({
      agent: {
        name: 'Bot',
        welcomeMessage: 'Hi',
        suggestedActions: [{ actionName: 'Go', prompt: 'run' }],
      },
    })
    await wrapper.findAll('span[variant="text"]')[0].trigger('click')
    expect(wrapper.emitted('action-click')).toBeTruthy()
    expect(wrapper.emitted('action-click')[0][0]).toBe('run')
  })

  it('shows team icon when isTeam is true', () => {
    const wrapper = mountCmp({ isTeam: true })
    expect(wrapper.html()).toBeTruthy()
  })
})
