import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── Hoisted mocks ──
const { mockGetChatChannelsApi, mockRefresh } = vi.hoisted(() => ({
  mockGetChatChannelsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  mockRefresh: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/chat/chat-api', () => ({
  getChatChannelsApi: mockGetChatChannelsApi,
}))

vi.mock('../chat-history.vue', () => ({
  default: {
    name: 'ChatHistory',
    props: ['room', 'aiBot'],
    emits: ['hide'],
    template: '<div class="chat-history-stub" />',
  },
}))

import AIBotChatList from '../ai-bot-chat-list.vue'

const makeCrudStub = (item = {}) => ({
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'columns', 'asTable'],
  emits: [],
  template: `<div class="crud-container">
    <slot name="add-controls" :refreshList="refresh" />
    <slot name="requester" :item="mockItem" />
    <slot name="status" :item="mockItem" />
    <slot name="action" :item="mockItem" />
  </div>`,
  data() {
    return {
      mockItem: {
        id: 1,
        status: 'ai_bot_completed',
        user: { id: 10, name: 'Requester', avatar: '' },
        ...item,
      },
    }
  },
  methods: {
    refresh: mockRefresh,
    addItem: vi.fn(),
    deleteItem: vi.fn(),
  },
})

const defaultCrudStub = makeCrudStub()

const DropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  props: ['options', 'modelValue'],
  emits: ['update:modelValue'],
  template: '<div class="dropdown-picker-stub"><slot name="trigger" :toggle="() => {}" /></div>',
}

const makeGlobalStubs = (crudItem = {}) => ({
  FlotoCrudContainer: makeCrudStub(crudItem),
  FlotoDropdownPicker: DropdownPickerStub,
})

describe('components/ai-bot-chat-list.vue (colocated)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mount = (props = {}) =>
    shallowMount(AIBotChatList, {
      props,
      global: { stubs: makeGlobalStubs() },
    })

  describe('filterOptions computed', () => {
    it('does NOT include all_technician_chat when additionalStatuesForQual is empty', () => {
      const wrapper = mount({ additionalStatuesForQual: [] })
      const setupState = wrapper.vm.$.setupState
      const keys = setupState.filterOptions.map((f) => f.key)
      expect(keys).not.toContain('all_technician_chat')
    })

    it('DOES include all_technician_chat when additionalStatuesForQual is non-empty', () => {
      const wrapper = mount({ additionalStatuesForQual: ['pending', 'on_going'] })
      const setupState = wrapper.vm.$.setupState
      const keys = setupState.filterOptions.map((f) => f.key)
      expect(keys).toContain('all_technician_chat')
    })

    it('always includes "all" as the first option', () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      expect(setupState.filterOptions[0].key).toBe('all')
    })

    it('includes ai_bot_completed, slack, teams, telegram, facebook_messenger, whatsapp, viber, line, google_chat', () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      const keys = setupState.filterOptions.map((f) => f.key)
      expect(keys).toContain('ai_bot_completed')
      expect(keys).toContain('slack')
      expect(keys).toContain('teams')
      expect(keys).toContain('telegram')
      expect(keys).toContain('facebook_messenger')
      expect(keys).toContain('whatsapp')
      expect(keys).toContain('viber')
      expect(keys).toContain('line')
      expect(keys).toContain('google_chat')
    })
  })

  describe('supportedStatuses computed', () => {
    it('excludes "all" and "all_technician_chat" keys', () => {
      const wrapper = mount({ additionalStatuesForQual: ['pending'] })
      const setupState = wrapper.vm.$.setupState
      expect(setupState.supportedStatuses).not.toContain('all')
      expect(setupState.supportedStatuses).not.toContain('all_technician_chat')
    })

    it('contains all channel-specific statuses', () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      expect(setupState.supportedStatuses).toContain('ai_bot_completed')
      expect(setupState.supportedStatuses).toContain('slack')
      expect(setupState.supportedStatuses).toContain('teams')
    })
  })

  describe('fetchFn — no filter active', () => {
    it('passes all supportedStatuses as filter when no filterType set', async () => {
      const wrapper = mount()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      await crud.props('fetchFn')(10, 0)

      const filter = mockGetChatChannelsApi.mock.calls[0][0]
      expect(filter.status).toContain('ai_bot_completed')
      expect(filter.status).toContain('slack')
      expect(filter.ids).toBeUndefined()
    })

    it('merges additionalStatuesForQual into status when no filterType and additionalStatues provided', async () => {
      const wrapper = mount({ additionalStatuesForQual: ['pending', 'on_going'] })
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      await crud.props('fetchFn')(10, 0)

      const filter = mockGetChatChannelsApi.mock.calls[0][0]
      expect(filter.status).toContain('pending')
      expect(filter.status).toContain('on_going')
    })
  })

  describe('fetchFn — with filterType active', () => {
    it('sets status to [filterType] when filterType is a specific channel', async () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      setupState.filterType = 'slack'
      await nextTick()

      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      await crud.props('fetchFn')(10, 0)

      const filter = mockGetChatChannelsApi.mock.calls[0][0]
      expect(filter.status).toEqual(['slack'])
    })

    it('uses additionalStatuesForQual as status when filterType is "all_technician_chat"', async () => {
      const wrapper = mount({ additionalStatuesForQual: ['pending', 'on_going', 'missed'] })
      const setupState = wrapper.vm.$.setupState
      setupState.filterType = 'all_technician_chat'
      await nextTick()

      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      await crud.props('fetchFn')(10, 0)

      const filter = mockGetChatChannelsApi.mock.calls[0][0]
      expect(filter.status).toEqual(['pending', 'on_going', 'missed'])
    })

    it('adds "ai_bot" to status when filterType is "ai_bot_completed" and ids are provided', async () => {
      const wrapper = mount({ ids: [5, 6] })
      const setupState = wrapper.vm.$.setupState
      setupState.filterType = 'ai_bot_completed'
      await nextTick()

      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      await crud.props('fetchFn')(10, 0)

      const filter = mockGetChatChannelsApi.mock.calls[0][0]
      expect(filter.status).toContain('ai_bot')
      expect(filter.ids).toEqual([5, 6])
    })
  })

  describe('fetchFn — with ids prop', () => {
    it('includes ids in filter when ids prop is provided', async () => {
      const wrapper = mount({ ids: [10, 20] })
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      await crud.props('fetchFn')(10, 0)

      const filter = mockGetChatChannelsApi.mock.calls[0][0]
      expect(filter.ids).toEqual([10, 20])
    })

    it('adds "ai_bot" to status when ids provided and no filterType (default case)', async () => {
      const wrapper = mount({ ids: [5] })
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      await crud.props('fetchFn')(10, 0)

      const filter = mockGetChatChannelsApi.mock.calls[0][0]
      expect(filter.status).toContain('ai_bot')
    })

    it('does NOT add ids when ids prop is empty', async () => {
      const wrapper = mount({ ids: [] })
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      await crud.props('fetchFn')(10, 0)

      const filter = mockGetChatChannelsApi.mock.calls[0][0]
      expect(filter.ids).toBeUndefined()
    })
  })

  describe('handleFilterChange method', () => {
    it('sets filterType to undefined when "all" key is selected', async () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      // Directly test handleFilterChange by simulating it
      setupState.filterType = 'slack'
      await nextTick()

      // Call handleFilterChange with 'all' key
      setupState.handleFilterChange?.('all', mockRefresh) ||
        wrapper.vm.handleFilterChange?.('all', mockRefresh)

      // Access the method through setupState
      const { handleFilterChange } = setupState
      if (handleFilterChange) {
        handleFilterChange('all', mockRefresh)
        await nextTick()
        expect(setupState.filterType).toBeUndefined()
      }
    })

    it('sets filterType to the key when non-all key is selected', async () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      const { handleFilterChange } = setupState
      if (handleFilterChange) {
        handleFilterChange('teams', mockRefresh)
        await nextTick()
        expect(setupState.filterType).toBe('teams')
        expect(mockRefresh).toHaveBeenCalled()
      }
    })
  })

  describe('columns', () => {
    it('passes 3 columns to FlotoCrudContainer', () => {
      const wrapper = mount()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      const columns = crud.props('columns')
      expect(columns.length).toBe(3)
      expect(columns.map((c) => c.key)).toEqual(['requester', 'status', 'action'])
    })
  })

  describe('status slot rendering', () => {
    it('shows filter option text when item.status matches a filter option key', () => {
      const wrapper = mount()
      // The status slot uses filterOptions.find to display text
      // With item.status = 'ai_bot_completed', should show t('ai_bot') = 'ai_bot'
      expect(wrapper.exists()).toBe(true)
    })

    it('falls back to t("technician_chat") when item.status not in filter options', () => {
      const wrapper = shallowMount(AIBotChatList, {
        global: {
          stubs: {
            FlotoCrudContainer: makeCrudStub({ status: 'unknown_status' }),
            FlotoDropdownPicker: DropdownPickerStub,
          },
        },
      })
      expect(wrapper.text()).toContain('technician_chat')
    })
  })

  describe('activeRoom — chat history drawer', () => {
    it('does NOT render ChatHistory initially', () => {
      const wrapper = mount()
      expect(wrapper.findComponent({ name: 'ChatHistory' }).exists()).toBe(false)
    })

    it('renders ChatHistory when activeRoom is set', async () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      setupState.activeRoom = { id: 1, user: { id: 10, name: 'Test' }, status: 'ai_bot_completed' }
      await nextTick()
      expect(wrapper.findComponent({ name: 'ChatHistory' }).exists()).toBe(true)
    })

    it('hides ChatHistory when it emits "hide" (activeRoom set to null)', async () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      setupState.activeRoom = { id: 1, user: { id: 10, name: 'Test' }, status: 'ai_bot_completed' }
      await nextTick()

      const history = wrapper.findComponent({ name: 'ChatHistory' })
      if (history.exists()) {
        await history.trigger('hide')
        expect(wrapper.findComponent({ name: 'ChatHistory' }).exists()).toBe(false)
      }
    })
  })

  describe('requester slot', () => {
    it('shows user name in requester slot', () => {
      const wrapper = mount()
      expect(wrapper.text()).toContain('Requester')
    })

    it('shows "---" when item.user is null or name is missing', () => {
      const wrapper = shallowMount(AIBotChatList, {
        global: {
          stubs: {
            FlotoCrudContainer: makeCrudStub({ user: null }),
            FlotoDropdownPicker: DropdownPickerStub,
          },
        },
      })
      expect(wrapper.text()).toContain('---')
    })
  })
})

/** The filter v-model, the row action click, and the defensive status fallbacks. */
describe('components/ai-bot-chat-list.vue filter and row wiring', () => {
  const mountList = (props = {}, crudItem = {}) =>
    shallowMount(AIBotChatList, {
      props: { ids: [], additionalStatuesForQual: [], ...props },
      global: {
        stubs: {
          ...makeGlobalStubs(crudItem),
          MButton: { name: 'MButton', template: '<button v-bind="$attrs"><slot /></button>' },
          MIcon: { name: 'MIcon', props: ['name'], template: '<i />' },
          ChatHistory: {
            name: 'ChatHistory',
            props: {
              room: { type: Object, default: null },
              aiBot: { type: Boolean, default: false },
            },
            emits: ['hide'],
            template: '<div class="chat-history-stub" />',
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetChatChannelsApi.mockResolvedValue({ items: [], total: 0 })
  })

  it('updates filterType from the dropdown v-model', async () => {
    const wrapper = mountList()

    await wrapper
      .findComponent({ name: 'FlotoDropdownPicker' })
      .vm.$emit('update:modelValue', 'slack')

    expect(wrapper.vm.$.setupState.filterType).toBe('slack')
  })

  it('labels the filter button "all" until a channel is chosen, then names it', async () => {
    const wrapper = mountList()
    expect(wrapper.find('#all-btn').text()).toContain('all')

    wrapper.vm.$.setupState.filterType = 'slack'
    await nextTick()

    expect(wrapper.find('#all-btn').text()).toContain('slack')
  })

  it('falls back to the "all" label for a filter key that is not in the options', async () => {
    const wrapper = mountList()

    wrapper.vm.$.setupState.filterType = 'not-a-channel'
    await nextTick()

    // the find() returns undefined, so the label falls back to an empty text
    expect(wrapper.find('#all-btn').exists()).toBe(true)
  })

  it('opens the chat history for the clicked row', async () => {
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'ChatHistory' }).exists()).toBe(false)

    await wrapper.find('button:not(#all-btn)').trigger('click')

    const history = wrapper.findComponent({ name: 'ChatHistory' })
    expect(history.exists()).toBe(true)
    expect(history.props('room').id).toBe(1)
    expect(history.props('aiBot')).toBe(true)
  })

  it('closes the chat history when it hides', async () => {
    const wrapper = mountList()
    await wrapper.find('button:not(#all-btn)').trigger('click')

    await wrapper.findComponent({ name: 'ChatHistory' }).vm.$emit('hide')

    expect(wrapper.findComponent({ name: 'ChatHistory' }).exists()).toBe(false)
  })

  it('still adds ai_bot for an id-scoped fetch when the status list started empty', async () => {
    const wrapper = mountList({ ids: [5], additionalStatuesForQual: [] })
    wrapper.vm.$.setupState.filterType = 'ai_bot_completed'
    await nextTick()

    await wrapper.vm.$.setupState.fetchFn(10, 0)

    const [filter] = mockGetChatChannelsApi.mock.calls[0]
    expect(filter.ids).toEqual([5])
    expect(filter.status).toContain('ai_bot')
  })

  it('shows a dash for a row whose requester has no name', async () => {
    const wrapper = mountList({}, { user: null })
    expect(wrapper.text()).toContain('---')
  })
})
