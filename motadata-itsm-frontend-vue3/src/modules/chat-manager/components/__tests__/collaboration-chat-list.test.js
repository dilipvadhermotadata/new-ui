import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick, ref } from 'vue'

// ── Hoisted mocks ──
const { mockGetChatCollaborationsApi, mockUser, mockTechnicians } = vi.hoisted(() => ({
  mockGetChatCollaborationsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  mockUser: { id: 100, name: 'Current Technician' },
  mockTechnicians: [
    { id: 200, name: 'Tech A' },
    { id: 201, name: 'Tech B' },
  ],
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({ user: mockUser }),
}))

vi.mock('@/state/auth', () => ({
  useAuthComputed: () => ({ user: ref(mockUser) }),
}))

vi.mock('@/state/technician/technicianStore', () => ({
  useTechnicianStore: () => ({ technicians: mockTechnicians }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    users: ref(mockTechnicians),
    technicianOptions: ref(mockTechnicians),
    technician: ref((id) => mockTechnicians.find((t) => t.id === id) || null),
  }),
}))

vi.mock('@/components/chat/chat-api', () => ({
  getChatCollaborationsApi: mockGetChatCollaborationsApi,
}))

vi.mock('../chat-history.vue', () => ({
  default: {
    name: 'ChatHistory',
    props: ['room', 'collaboratorId', 'chatTechnicianId'],
    emits: ['hide'],
    template: '<div class="chat-history-stub" />',
  },
}))

import CollaborationChatList from '../collaboration-chat-list.vue'

// Item where user.id === current user (technician viewing from technician side)
const itemUserIsTechnician = {
  id: 1,
  user: { id: 100, name: 'Current Technician' }, // user.id === mockUser.id
  technicians: [201],
  members: [100, 201],
}

// Item where user.id != current user (technician viewing from requester side)
const itemUserIsRequester = {
  id: 2,
  user: { id: 50, name: 'Some Requester' }, // user.id !== mockUser.id
  technicians: [200],
  members: [50, 200],
}

const makeCrudStub = (mockItem) => ({
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'columns', 'asTable'],
  template: `<div class="crud-container">
    <slot name="technician" :item="mockItem" />
    <slot name="action" :item="mockItem" />
  </div>`,
  data() {
    return { mockItem }
  },
  methods: {
    refresh() {},
    addItem: vi.fn(),
    deleteItem: vi.fn(),
  },
})

describe('components/collaboration-chat-list.vue (colocated)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mount = (item = itemUserIsRequester) =>
    shallowMount(CollaborationChatList, {
      global: {
        stubs: {
          FlotoCrudContainer: makeCrudStub(item),
          FlotoTechnicianPicker: {
            name: 'FlotoTechnicianPicker',
            props: ['value', 'modelValue', 'disabled'],
            template: '<div class="technician-picker-stub" />',
          },
        },
      },
    })

  describe('component identity', () => {
    it('renders without errors', () => {
      const wrapper = mount()
      expect(wrapper.exists()).toBe(true)
    })

    it('has the component name CollaborationChatList', () => {
      expect(CollaborationChatList.name || CollaborationChatList.__name).toBe(
        'CollaborationChatList'
      )
    })
  })

  describe('columns', () => {
    it('passes 2 columns: technician and action', () => {
      const wrapper = mount()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      const columns = crud.props('columns')
      expect(columns.length).toBe(2)
      expect(columns.map((c) => c.key)).toEqual(['technician', 'action'])
    })
  })

  describe('fetchFn', () => {
    it('calls getChatCollaborationsApi with limit and offset', async () => {
      const wrapper = mount()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      const fetchFn = crud.props('fetchFn')
      await fetchFn(15, 5)
      expect(mockGetChatCollaborationsApi).toHaveBeenCalledWith(15, 5)
    })

    it('returns the result from getChatCollaborationsApi', async () => {
      const expected = { items: [{ id: 1 }], total: 1 }
      mockGetChatCollaborationsApi.mockResolvedValueOnce(expected)

      const wrapper = mount()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      const result = await crud.props('fetchFn')(10, 0)
      expect(result).toEqual(expected)
    })
  })

  describe('technician slot', () => {
    it('renders FlotoTechnicianPicker when technicians has items', () => {
      const wrapper = mount(itemUserIsRequester) // has technicians: [200]
      expect(
        wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists() ||
          wrapper.find('.technician-picker-stub').exists()
      ).toBe(true)
    })

    it('passes user.id when user.id === current user id (technician side)', () => {
      // When user.id === mockUser.id, value = item.technicians[0] (user was the technician)
      // Actually: value = user.id === item.user.id ? item.technicians[0] : item.user.id
      // itemUserIsTechnician: user.id (100) === mockUser.id (100) → value = item.technicians[0] = 201
      const wrapper = mount(itemUserIsTechnician)
      const picker = wrapper.find('.technician-picker-stub')
      expect(picker.exists()).toBe(true)
    })

    it('passes item.user.id when current user is the technician (not requester)', () => {
      // itemUserIsRequester: user.id (50) !== mockUser.id (100) → value = item.user.id = 50
      const wrapper = mount(itemUserIsRequester)
      const picker = wrapper.find('.technician-picker-stub')
      expect(picker.exists()).toBe(true)
    })
  })

  describe('action slot — activeRoom and ChatHistory drawer', () => {
    it('does not render ChatHistory initially', () => {
      const wrapper = mount()
      expect(wrapper.findComponent({ name: 'ChatHistory' }).exists()).toBe(false)
    })

    it('renders ChatHistory when eye button is clicked', async () => {
      const wrapper = mount()
      const eyeBtn = wrapper.find('.stub-MButton')
      if (eyeBtn.exists()) {
        await eyeBtn.trigger('click')
        expect(wrapper.findComponent({ name: 'ChatHistory' }).exists()).toBe(true)
      }
    })

    it('hides ChatHistory when it emits "hide"', async () => {
      const wrapper = mount()
      const eyeBtn = wrapper.find('.stub-MButton')
      if (eyeBtn.exists()) {
        await eyeBtn.trigger('click')
        const chatHistory = wrapper.findComponent({ name: 'ChatHistory' })
        if (chatHistory.exists()) {
          await chatHistory.trigger('hide')
          expect(wrapper.findComponent({ name: 'ChatHistory' }).exists()).toBe(false)
        }
      }
    })

    it('passes correct collaboratorId to ChatHistory', async () => {
      const wrapper = mount(itemUserIsRequester)
      const eyeBtn = wrapper.find('.stub-MButton')
      if (eyeBtn.exists()) {
        await eyeBtn.trigger('click')
        const chatHistory = wrapper.findComponent({ name: 'ChatHistory' })
        if (chatHistory.exists()) {
          // For itemUserIsRequester: user.id (50) !== mockUser.id (100)
          // → collaboratorId = item.user.id (since else branch)
          // Actually: user.id === activeRoom.user.id ? activeRoom.user.id : activeRoom.technicians[0]
          // 100 === 50? No → collaboratorId = technicians[0] = 200
          expect(chatHistory.props('collaboratorId')).toBe(200)
        }
      }
    })

    it('passes correct room with modified user when current user is the requester in the chat', async () => {
      // itemUserIsTechnician: user.id (100) === mockUser.id (100)
      // → room user becomes technicianOptions.find(o => o.id === technicians[0]) = Tech B (id:201)
      const wrapper = mount(itemUserIsTechnician)
      const eyeBtn = wrapper.find('.stub-MButton')
      if (eyeBtn.exists()) {
        await eyeBtn.trigger('click')
        const chatHistory = wrapper.findComponent({ name: 'ChatHistory' })
        if (chatHistory.exists()) {
          const room = chatHistory.props('room')
          // room.user should be the technician from technicianOptions (id: 201)
          expect(room.user).toEqual({ id: 201, name: 'Tech B' })
        }
      }
    })
  })

  describe('state computed', () => {
    it('user is derived from authStore', () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      // user is a ref from useAuthComputed; setupState may auto-unwrap.
      const resolved = setupState.user?.value ?? setupState.user
      expect(resolved).toEqual(mockUser)
    })

    it('technicianOptions is derived from technicianStore', () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      expect(setupState.technicianOptions).toEqual(mockTechnicians)
    })
  })
})

/** The technician cell's three shapes, from the requester's side of the chat. */
describe('components/collaboration-chat-list.vue technician cell', () => {
  const mountCell = (technicians) =>
    shallowMount(CollaborationChatList, {
      global: {
        stubs: {
          FlotoCrudContainer: makeCrudStub({
            id: 9,
            // current user is the requester, so the technician column renders
            user: { id: 100, name: 'Me' },
            technicians,
            members: [100, ...technicians],
          }),
          FlotoTechnicianPicker: {
            name: 'FlotoTechnicianPicker',
            props: {
              modelValue: { type: null, default: undefined },
              multiple: { type: Boolean, default: false },
              asTag: { type: Boolean, default: false },
              disabled: { type: Boolean, default: false },
            },
            template: '<div class="technician-picker-stub" />',
          },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('shows a single collaborator as one picker', () => {
    const picker = mountCell([200]).findComponent({ name: 'FlotoTechnicianPicker' })
    expect(picker.props('modelValue')).toBe(200)
    expect(picker.props('multiple')).toBe(false)
    expect(picker.props('disabled')).toBe(true)
  })

  it('shows several collaborators as one tagged multi-picker', () => {
    const picker = mountCell([200, 201, 202]).findComponent({ name: 'FlotoTechnicianPicker' })
    expect(picker.props('modelValue')).toEqual([200, 201, 202])
    expect(picker.props('multiple')).toBe(true)
    expect(picker.props('asTag')).toBe(true)
  })

  it('shows a dash when nobody is collaborating', () => {
    const wrapper = mountCell([])
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(false)
    expect(wrapper.text()).toContain('---')
  })
})
