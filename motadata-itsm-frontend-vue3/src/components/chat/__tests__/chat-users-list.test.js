import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, n) => k }),
}))

const { mockBus } = vi.hoisted(() => {
  const mockBus = { on: vi.fn(), off: vi.fn(), emit: vi.fn() }
  return { mockBus }
})
vi.mock('@utils/emitter', () => ({ default: mockBus }))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technicianOptions: ref([
      { id: 1, name: 'Tech A' },
      { id: 2, name: 'Tech B' },
      { id: 3, name: 'Tech C' },
    ]),
  }),
  useTechnicianMethods: () => ({ fetchTechnicians: vi.fn().mockResolvedValue([]) }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: ref({ id: 1, name: 'Admin' }),
    loggedIn: ref(true),
  }),
}))

vi.mock('../chat-api', () => ({
  getOngoingChatApi: vi.fn().mockResolvedValue([]),
  transformRoom: vi.fn((r) => r),
}))

vi.mock('../utils', () => ({
  chatUserName: vi.fn((name) => name),
}))

import ChatUsersList from '../chat-users-list.vue'

const defaultProps = {
  disabled: false,
  hasCollaboration: true,
  canSupport: true,
  onlineUsers: [2, 3],
  outgoingOnlineUsers: [2],
  excludeIds: [1],
  chatConfig: {},
}

describe('ChatUsersList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(ChatUsersList, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes isOpen as false', () => {
    const wrapper = mount(ChatUsersList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.isOpen).toBe(false)
  })

  it('sets currentTab to users when hasCollaboration', () => {
    const wrapper = mount(ChatUsersList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.currentTab).toBe('users')
  })

  it('sets currentTab to ongoing when no collaboration', () => {
    const wrapper = mount(ChatUsersList, {
      props: { ...defaultProps, hasCollaboration: false },
    })
    const state = wrapper.vm.$.setupState
    expect(state.currentTab).toBe('ongoing')
  })

  it('filters technicians based on excludeIds and onlineUsers', () => {
    const wrapper = mount(ChatUsersList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    // Exclude id 1, online users are [2,3]. Tech A (id=1) excluded, Tech B (id=2) and Tech C (id=3) online
    expect(state.allowedTechnicians).toHaveLength(2)
    expect(state.allowedTechnicians.map((t) => t.id)).toEqual([2, 3])
  })

  it('currentData returns allowedTechnicians when tab is users', () => {
    const wrapper = mount(ChatUsersList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.currentTab = 'users'
    expect(state.currentData).toEqual(state.allowedTechnicians)
  })

  it('currentData returns ongoingChats when tab is ongoing', () => {
    const wrapper = mount(ChatUsersList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.currentTab = 'ongoing'
    expect(state.currentData).toEqual(state.ongoingChats)
  })

  it('registers chat_channel_updated listener on mount', async () => {
    mount(ChatUsersList, { props: defaultProps })
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(mockBus.on).toHaveBeenCalledWith('chat_channel_updated', expect.any(Function))
  })

  it('cleans up chat_channel_updated listener on unmount', async () => {
    const wrapper = mount(ChatUsersList, { props: defaultProps })
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    wrapper.unmount()
    expect(mockBus.off).toHaveBeenCalledWith('chat_channel_updated', expect.any(Function))
  })

  it('does not emit click when disabled', async () => {
    const wrapper = mount(ChatUsersList, {
      props: { ...defaultProps, disabled: true },
    })
    const state = wrapper.vm.$.setupState
    state.handleUserClicked({ id: 2 })
    expect(wrapper.emitted('click')).toBeFalsy()
  })

  it('emits click with user id on users tab', () => {
    const wrapper = mount(ChatUsersList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.currentTab = 'users'
    state.handleUserClicked({ id: 2, name: 'Tech B' })
    expect(wrapper.emitted('click')).toBeTruthy()
    expect(wrapper.emitted('click')[0]).toEqual([2])
  })

  it('emits room-click for room objects', () => {
    const wrapper = mount(ChatUsersList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const room = { id: 10, user: { id: 5, name: 'Requester' } }
    state.handleUserClicked(room)
    expect(wrapper.emitted('room-click')).toBeTruthy()
    expect(wrapper.emitted('room-click')[0]).toEqual([room])
  })
})
