import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', ASSET: 'asset' },
}))

const mockGetRequestsForUserApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
vi.mock('@/modules/ticket/ticket-api', () => ({
  getRequestsForUserApi: (...args) => mockGetRequestsForUserApi(...args),
}))

vi.mock('@/components/item-selection-list/ticket-list.vue', () => ({
  default: {
    name: 'TicketList',
    props: ['fetchFn', 'moduleName', 'scrollable', 'noHeight', 'skipInit'],
    template: '<div class="ticket-list" />',
  },
}))

import RecentRequests from '../recent-requests.vue'

describe('RecentRequests', () => {
  it('renders without errors', () => {
    const wrapper = mount(RecentRequests, {
      props: { user: { id: 5 } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('getRequests calls getRequestsForUserApi with user id', async () => {
    const wrapper = mount(RecentRequests, {
      props: { user: { id: 5 } },
    })
    const state = wrapper.vm.$.setupState
    await state.getRequests('request', {}, 10, 0)
    expect(mockGetRequestsForUserApi).toHaveBeenCalledWith(5, 10, 0)
  })

  it('getRequests returns the api response', async () => {
    mockGetRequestsForUserApi.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
    const wrapper = mount(RecentRequests, {
      props: { user: { id: 3 } },
    })
    const state = wrapper.vm.$.setupState
    const result = await state.getRequests('request', {}, 10, 0)
    expect(result).toMatchObject({ items: [{ id: 1 }], total: 1 })
  })
})
