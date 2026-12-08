import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    user: { id: 1, name: 'Test' },
  }),
}))
vi.mock('@/components/chat/chat-api', () => ({
  getChatChannelsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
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

describe('MyChatHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(MyChatHistory, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoFixedView: { template: '<div><slot /></div>' },
          FlotoPageHeader: {
            template: '<div class="page-header"><slot name="title" /><slot name="title-append" /><slot /></div>',
          },
          FlotoCrudContainer: {
            template:
              '<div><slot name="add-controls" :refresh-list="() => {}" /><slot name="requester" :item="{ user: { avatar: \'\', name: \'Test\' }, status: \'completed\', createdAt: 0 }" /><slot name="status" :item="{ status: \'completed\' }" /><slot name="createdAt" :item="{ createdAt: 0 }" /><slot name="action" :item="{ id: 1 }" /></div>',
          },
          FlotoDropdownPicker: { template: '<div><slot name="trigger" /><slot /></div>' },
          FlotoForm: { template: '<div><slot /><slot name="submit" /></div>' },
          FlotoFormItem: { template: '<div><slot /></div>' },
          FlotoDatePicker: { template: '<div />' },
          FlotoUserAvatar: { template: '<div />' },
          ChatHistory: { template: '<div />' },
          MButton: { template: '<button><slot /></button>' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>', props: ['size'] },
          MIcon: { template: '<i />' },
          MDivider: { template: '<hr />' },
          MBadge: { template: '<span />', props: ['color', 'text'] },
        },
      },
      ...options,
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(MyChatHistory.name || MyChatHistory.__name).toBe('MyChatHistory')
  })

  it('renders page header with title', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('my_chat_history')
  })

  describe('filterOptions', () => {
    it('contains all expected filter keys', () => {
      const wrapper = mountComponent()
      const filterOptions = wrapper.vm.$.setupState.filterOptions
      const keys = filterOptions.map((f) => f.key)
      expect(keys).toContain('all')
      expect(keys).toContain('completed')
      expect(keys).toContain('ai_bot_completed')
      expect(keys).toContain('slack')
      expect(keys).toContain('teams')
    })

    it('maps status text via filterOptions lookup', () => {
      const wrapper = mountComponent()
      const filterOptions = wrapper.vm.$.setupState.filterOptions
      const completedOption = filterOptions.find((f) => f.key === 'completed')
      expect(completedOption).toBeDefined()
      expect(completedOption.text).toBe('technician_chat')
    })

    it('returns undefined text for unknown status key', () => {
      const wrapper = mountComponent()
      const filterOptions = wrapper.vm.$.setupState.filterOptions
      const unknown = filterOptions.find((f) => f.key === 'something_else')
      expect(unknown).toBeUndefined()
    })
  })

  describe('columns', () => {
    it('defines columns for requester, createdAt, status, and action', () => {
      const wrapper = mountComponent()
      const columns = wrapper.vm.$.setupState.columns
      const keys = columns.map((c) => c.key)
      expect(keys).toEqual(['requester', 'createdAt', 'status', 'action'])
    })
  })

  describe('activeRoom', () => {
    it('starts as null', () => {
      const wrapper = mountComponent()
      const activeRoom = wrapper.vm.$.setupState.activeRoom
      expect(activeRoom).toBeNull()
    })

    it('can be set to a room object', () => {
      const wrapper = mountComponent()
      wrapper.vm.$.setupState.activeRoom = { id: 1 }
      expect(wrapper.vm.$.setupState.activeRoom).toEqual({ id: 1 })
    })
  })

  describe('fetchFn', () => {
    it('calls getChatChannelsApi with correct params including dates and statuses', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.fetchFn(10, 0)
      const callArgs = getChatChannelsApi.mock.calls[0]
      expect(callArgs[1]).toBe(10)
      expect(callArgs[2]).toBe(0)
      const filter = callArgs[0]
      expect(filter.userId).toEqual([1])
      expect(filter.startDate).toBeDefined()
      expect(filter.endDate).toBeDefined()
      expect(filter.status).toEqual(
        expect.arrayContaining(['completed', 'ai_bot_completed', 'slack', 'teams'])
      )
    })

    it('does not include "all" in the status filter', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.fetchFn(10, 0)
      const filter = getChatChannelsApi.mock.calls[0][0]
      expect(filter.status).not.toContain('all')
    })
  })
})
