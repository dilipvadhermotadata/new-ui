import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

/**
 * Integration test: Chat History Flow
 *
 * Tests the chat history page:
 * 1. Renders page with header and fetches channels
 * 2. Status lookup via filterOptions
 * 3. Column definitions
 * 4. Full flow: load page -> fetch channels
 */

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
  useRoute: () => ({
    params: {},
    query: {},
    name: 'support-portal.my-chat-history',
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    user: { id: 100, name: 'Test User' },
  }),
}))

vi.mock('@/components/chat/chat-api', () => ({
  getChatChannelsApi: vi.fn(),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((d) => d),
}))

vi.mock('@/filters/timeago', () => ({
  default: vi.fn(() => '1 hour ago'),
}))

vi.mock('@/modules/chat-manager/components/chat-history.vue', () => ({
  default: { template: '<div />' },
}))

import MyChatHistory from '../../views/my-chat-history.vue'
import { getChatChannelsApi } from '@/components/chat/chat-api'

describe('Integration: Chat History Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const globalStubs = {
    FlotoFixedView: { template: '<div class="fixed-view"><slot /></div>' },
    FlotoPageHeader: {
      template: '<div class="page-header"><slot name="title" /><slot name="title-append" /><slot /></div>',
    },
    FlotoCrudContainer: {
      template: '<div class="crud-container"><slot name="add-controls" :refresh-list="() => {}" /><slot /></div>',
      props: ['fetchFn', 'columns', 'asTable'],
    },
    FlotoDropdownPicker: { template: '<div><slot name="trigger" /><slot /></div>' },
    FlotoForm: { template: '<div><slot /><slot name="submit" /></div>' },
    FlotoFormItem: { template: '<div><slot /></div>' },
    FlotoDatePicker: { template: '<div />' },
    FlotoUserAvatar: { template: '<div />' },
    ChatHistory: { template: '<div />' },
    MCol: { template: '<div><slot /></div>' },
    MRow: { template: '<div><slot /></div>' },
    MDivider: { template: '<hr />' },
    MBadge: {
      template: '<span class="badge">{{ text }}</span>',
      props: ['color', 'text'],
    },
    MButton: { template: '<button><slot /></button>' },
    MIcon: { template: '<i />', props: ['name'] },
  }

  const mountComponent = () => {
    return shallowMount(MyChatHistory, {
      global: {
        stubs: globalStubs,
      },
    })
  }

  describe('Page rendering', () => {
    it('renders the chat history page with page header', () => {
      const wrapper = mountComponent()
      const header = wrapper.find('.page-header')
      expect(header.exists()).toBe(true)
    })

    it('page header contains title text', () => {
      const wrapper = mountComponent()
      expect(wrapper.text()).toContain('my_chat_history')
    })

    it('has the correct component name', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.$options.name || wrapper.vm.$options.__name).toBe('MyChatHistory')
    })

    it('renders FlotoCrudContainer for table display', () => {
      const wrapper = mountComponent()
      const crud = wrapper.find('.crud-container')
      expect(crud.exists()).toBe(true)
    })
  })

  describe('Fetch function', () => {
    it('fetchFn calls getChatChannelsApi with user filter', () => {
      getChatChannelsApi.mockResolvedValue({ items: [], total: 0 })
      const wrapper = mountComponent()

      // Access the fetchFn from the component's setup
      const fetchFn = wrapper.vm.fetchFn || wrapper.vm.$.setupState.fetchFn
      fetchFn(10, 0)

      const callArgs = getChatChannelsApi.mock.calls[0]
      expect(callArgs[1]).toBe(10)
      expect(callArgs[2]).toBe(0)
      const filter = callArgs[0]
      expect(filter.userId).toEqual([100])
      expect(filter.startDate).toBeDefined()
      expect(filter.endDate).toBeDefined()
      expect(filter.status).toEqual(
        expect.arrayContaining(['completed', 'ai_bot_completed', 'slack', 'teams'])
      )
      expect(filter.status).not.toContain('all')
    })
  })

  describe('Status lookup via filterOptions', () => {
    it('filterOptions contains completed key mapped to technician_chat', () => {
      const wrapper = mountComponent()
      const filterOptions = wrapper.vm.$.setupState.filterOptions
      const option = filterOptions.find((f) => f.key === 'completed')
      expect(option).toBeDefined()
      expect(option.text).toBe('technician_chat')
    })

    it('filterOptions contains ai_bot_completed key', () => {
      const wrapper = mountComponent()
      const filterOptions = wrapper.vm.$.setupState.filterOptions
      const option = filterOptions.find((f) => f.key === 'ai_bot_completed')
      expect(option).toBeDefined()
      expect(option.text).toBe('ai_bot')
    })

    it('filterOptions contains all key mapped to all text', () => {
      const wrapper = mountComponent()
      const filterOptions = wrapper.vm.$.setupState.filterOptions
      const option = filterOptions.find((f) => f.key === 'all')
      expect(option).toBeDefined()
      expect(option.text).toBe('all')
    })

    it('filterOptions does not contain unknown keys', () => {
      const wrapper = mountComponent()
      const filterOptions = wrapper.vm.$.setupState.filterOptions
      const option = filterOptions.find((f) => f.key === 'custom_status')
      expect(option).toBeUndefined()
    })

    it('looks up status text via filterOptions find', () => {
      const wrapper = mountComponent()
      const filterOptions = wrapper.vm.$.setupState.filterOptions
      const lookup = (status) => (filterOptions.find((f) => f.key === status) || {}).text
      expect(lookup('completed')).toBe('technician_chat')
      expect(lookup('slack')).toBe('slack')
      expect(lookup('unknown')).toBeUndefined()
    })
  })

  describe('Columns definition', () => {
    it('defines columns for requester, createdAt, status, and action', () => {
      const wrapper = mountComponent()
      const columns = wrapper.vm.columns || wrapper.vm.$.setupState.columns
      const keys = columns.map((c) => c.key)
      expect(keys).toEqual(['requester', 'createdAt', 'status', 'action'])
    })
  })

  describe('Full flow: load page -> fetch channels -> display statuses', () => {
    it('completes the chat history viewing cycle', () => {
      getChatChannelsApi.mockResolvedValue({
        items: [
          { id: 1, status: 'completed', user: { name: 'A' }, createdAt: '2025-01-20' },
          { id: 2, status: 'ai_bot_completed', user: { name: 'B' }, createdAt: '2025-01-21' },
          { id: 3, status: 'slack', user: { name: 'C' }, createdAt: '2025-01-22' },
        ],
        total: 3,
      })

      const wrapper = mountComponent()

      // Verify page header exists
      const header = wrapper.find('.page-header')
      expect(header.exists()).toBe(true)

      // Verify fetchFn is configured
      const fetchFn = wrapper.vm.fetchFn || wrapper.vm.$.setupState.fetchFn
      expect(fetchFn).toBeDefined()

      // Trigger fetch
      fetchFn(10, 0)
      expect(getChatChannelsApi).toHaveBeenCalled()

      // Verify filterOptions can look up status text for all items
      const filterOptions = wrapper.vm.$.setupState.filterOptions
      const lookup = (status) => (filterOptions.find((f) => f.key === status) || {}).text

      expect(lookup('completed')).toBe('technician_chat')
      expect(lookup('ai_bot_completed')).toBe('ai_bot')
      expect(lookup('slack')).toBe('slack')
    })
  })
})
