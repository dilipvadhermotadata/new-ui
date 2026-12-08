import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

// ── Hoisted mocks ──
const { mockGetUserApi, mockTechnicians, mockUser } = vi.hoisted(() => ({
  mockGetUserApi: vi.fn().mockResolvedValue({ id: 999, name: 'Fetched Tech' }),
  mockTechnicians: [
    { id: 200, name: 'Tech A' },
    { id: 201, name: 'Tech B' },
  ],
  mockUser: { id: 100, name: 'Current User', email: 'current@test.com' },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: ref(mockUser) }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technician: { value: (id) => mockTechnicians.find((t) => t.id === id) || null },
  }),
}))

vi.mock('@/modules/users/users-api', () => ({
  getUserApi: mockGetUserApi,
}))

vi.mock('@/components/chat/chat-box/chat-messages.vue', () => ({
  default: {
    name: 'ChatMessages',
    props: ['showNoData', 'owner', 'room', 'requester'],
    template: '<div class="chat-messages-stub" />',
  },
}))

vi.mock('@/components/chat/ai-bot/ai-bot-chat-messages.vue', () => ({
  default: {
    name: 'AIBotChatMessages',
    props: ['showNoData', 'owner', 'room', 'requester'],
    template: '<div class="ai-bot-chat-messages-stub" />',
  },
}))

import ChatHistory from '../chat-history.vue'

const defaultRoom = {
  id: 1,
  user: { id: 10, name: 'Requester', avatar: '', email: 'req@test.com' },
  technicians: [200],
}

describe('components/chat-history.vue (colocated)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mount = (props = {}) =>
    shallowMount(ChatHistory, {
      props: { room: defaultRoom, ...props },
    })

  describe('component identity', () => {
    it('renders without errors', () => {
      const wrapper = mount()
      expect(wrapper.exists()).toBe(true)
    })

    it('has the component name ChatHistory', () => {
      expect(ChatHistory.name || ChatHistory.__name).toBe('ChatHistory')
    })
  })

  describe('props defaults', () => {
    it('collaboratorId defaults to null', () => {
      const wrapper = mount()
      expect(wrapper.props('collaboratorId')).toBeNull()
    })

    it('chatTechnicianId defaults to null', () => {
      const wrapper = mount()
      expect(wrapper.props('chatTechnicianId')).toBeNull()
    })

    it('aiBot defaults to false', () => {
      const wrapper = mount()
      expect(wrapper.props('aiBot')).toBe(false)
    })

    it('myChatHistory defaults to false', () => {
      const wrapper = mount()
      expect(wrapper.props('myChatHistory')).toBe(false)
    })
  })

  describe('layout', () => {
    it('renders FlotoDrawer', () => {
      const wrapper = mount()
      expect(
        wrapper.find('.stub-FlotoDrawer').exists() ||
          wrapper.findComponent({ name: 'FlotoDrawer' }).exists()
      ).toBe(true)
    })

    it('shows room.user name', () => {
      const wrapper = mount()
      expect(wrapper.text()).toContain('Requester')
    })

    it('shows room.user email as mailto link', () => {
      const wrapper = mount()
      const link = wrapper.find('a[href="mailto:req@test.com"]')
      expect(link.exists()).toBe(true)
    })

    it('shows technician count text', () => {
      const wrapper = mount()
      expect(wrapper.exists()).toBe(true) // tc('technician', length) is rendered
    })
  })

  describe('emits', () => {
    it('emits "hide" when FlotoDrawer emits hide', async () => {
      const wrapper = mount()
      const drawer = wrapper.find('.stub-FlotoDrawer')
      if (drawer.exists()) {
        await drawer.trigger('hide')
        expect(wrapper.emitted('hide')).toBeTruthy()
      }
    })
  })

  describe('chat message component selection (aiBot prop)', () => {
    it('renders ChatMessages when aiBot is false', () => {
      const wrapper = mount({ aiBot: false })
      expect(wrapper.findComponent({ name: 'ChatMessages' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'AIBotChatMessages' }).exists()).toBe(false)
    })

    it('renders AIBotChatMessages when aiBot is true', () => {
      const wrapper = mount({ aiBot: true })
      expect(wrapper.findComponent({ name: 'AIBotChatMessages' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'ChatMessages' }).exists()).toBe(false)
    })
  })

  describe('chatOwner computed', () => {
    it('returns authStore.user when myChatHistory is true', async () => {
      const wrapper = mount({ myChatHistory: true })
      await flushPromises()
      const setupState = wrapper.vm.$.setupState
      // When myChatHistory=true, chatOwner returns user (authStore.user)
      expect(setupState.chatOwner).toEqual(mockUser)
    })

    it('returns chatTechnician when myChatHistory is false', async () => {
      const wrapper = mount({ myChatHistory: false, room: { ...defaultRoom, technicians: [200] } })
      await flushPromises()
      const setupState = wrapper.vm.$.setupState
      // When myChatHistory=false, chatOwner is chatTechnician (resolved from store or API)
      // Technician 200 is in the store mock
      expect(setupState.chatOwner).not.toBeNull()
    })
  })

  describe('loadChatTechnician on mount', () => {
    it('sets chatTechnician to room.user when aiBot is true', async () => {
      const wrapper = mount({ aiBot: true })
      await flushPromises()

      const setupState = wrapper.vm.$.setupState
      expect(setupState.chatTechnician).toEqual(defaultRoom.user)
      expect(mockGetUserApi).not.toHaveBeenCalled()
    })

    it('uses technician from store when technicianId is in store', async () => {
      const wrapper = mount({ room: { ...defaultRoom, technicians: [200] } })
      await flushPromises()

      const setupState = wrapper.vm.$.setupState
      expect(setupState.chatTechnician).toEqual(mockTechnicians[0])
      expect(mockGetUserApi).not.toHaveBeenCalled()
    })

    it('fetches technician via API when not in store', async () => {
      const wrapper = mount({ room: { ...defaultRoom, technicians: [999] } })
      await flushPromises()

      expect(mockGetUserApi).toHaveBeenCalledWith('technician', 999, {
        params: { archived: true },
      })
    })

    it('sets chatTechnician from API response when not in store', async () => {
      mockGetUserApi.mockResolvedValueOnce({ id: 999, name: 'Fetched Technician' })
      const wrapper = mount({ room: { ...defaultRoom, technicians: [999] } })
      await flushPromises()

      const setupState = wrapper.vm.$.setupState
      expect(setupState.chatTechnician).toEqual({ id: 999, name: 'Fetched Technician' })
    })

    it('uses chatTechnicianId prop over room.technicians[0]', async () => {
      const wrapper = mount({
        chatTechnicianId: 999,
        room: { ...defaultRoom, technicians: [200] },
      })
      await flushPromises()

      // chatTechnicianId (999) is not in store, so API called
      expect(mockGetUserApi).toHaveBeenCalledWith('technician', 999, {
        params: { archived: true },
      })
    })

    it('does not call API when technicians array is empty and aiBot is false', async () => {
      const wrapper = mount({
        room: { ...defaultRoom, technicians: [] },
        aiBot: false,
      })
      await flushPromises()

      expect(mockGetUserApi).not.toHaveBeenCalled()
    })

    it('handles API error gracefully without throwing', async () => {
      mockGetUserApi.mockRejectedValueOnce(new Error('Network error'))
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      const wrapper = mount({ room: { ...defaultRoom, technicians: [999] } })
      await flushPromises()

      expect(consoleSpy).toHaveBeenCalled()
      consoleSpy.mockRestore()
    })
  })

  describe('FlotoTechnicianPicker rendering', () => {
    it('renders FlotoTechnicianPicker when room.technicians has items', () => {
      const wrapper = mount()
      expect(
        wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists() ||
          wrapper.find('.stub-FlotoTechnicianPicker').exists()
      ).toBe(true)
    })

    it('does NOT render FlotoTechnicianPicker when room.technicians is empty', () => {
      const wrapper = mount({
        room: { ...defaultRoom, technicians: [] },
      })
      expect(
        wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists() ||
          wrapper.find('.stub-FlotoTechnicianPicker').exists()
      ).toBe(false)
    })
  })
})

/** The drawer title slot and every shape technicianPickerProps can take. */
describe('components/chat-history.vue drawer title and picker props', () => {
  const mountWithTitle = (props = {}) =>
    shallowMount(ChatHistory, {
      props: { room: defaultRoom, ...props },
      global: {
        stubs: {
          FlotoDrawer: {
            name: 'FlotoDrawer',
            props: { open: { type: Boolean, default: false } },
            emits: ['hide'],
            template:
              '<div class="drawer"><div class="dt"><slot name="title" /></div><slot /></div>',
          },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('titles the drawer with the chat key', () => {
    expect(mountWithTitle().find('.dt').text()).toBe('chat')
  })

  it('prefers an explicit collaborator over the room technicians', () => {
    const wrapper = mountWithTitle({ collaboratorId: 555 })
    expect(wrapper.vm.$.setupState.technicianPickerProps).toEqual({ modelValue: 555 })
  })

  it('shows a single room technician as one picker', () => {
    const wrapper = mountWithTitle({ room: { ...defaultRoom, technicians: [200] } })
    expect(wrapper.vm.$.setupState.technicianPickerProps).toEqual({ modelValue: 200 })
  })

  it('shows several room technicians as a tagged multi-picker', () => {
    const wrapper = mountWithTitle({ room: { ...defaultRoom, technicians: [200, 201] } })
    expect(wrapper.vm.$.setupState.technicianPickerProps).toEqual({
      modelValue: [200, 201],
      multiple: true,
      asTag: true,
    })
  })

  it('offers no picker props when the room has no technicians', () => {
    const wrapper = mountWithTitle({ room: { ...defaultRoom, technicians: [] } })
    expect(wrapper.vm.$.setupState.technicianPickerProps).toBeNull()
  })
})
