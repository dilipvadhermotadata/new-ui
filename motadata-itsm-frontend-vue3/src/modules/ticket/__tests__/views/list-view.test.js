import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// Mock vue-router
const mockPush = vi.fn()
const mockReplace = vi.fn()
const mockRoute = vi.hoisted(() => ({
  params: { ticketType: 'request', id: '1' },
  query: {},
  meta: {},
  name: 'ticket',
  fullPath: '/t/request',
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn(), currentRoute: { value: mockRoute } }),
  useRoute: () => mockRoute,
  onBeforeRouteLeave: vi.fn(),
  RouterView: { template: '<div />' },
}))

// Mock the child TicketList component
vi.mock('../../views/list.vue', () => ({
  default: {
    name: 'TicketList',
    template: '<div class="ticket-list-stub" />',
    props: ['searchTitle', 'dashboardModuleName', 'defaultQualifications', 'backLink'],
  },
}))

import ListView from '../../views/list-view.vue'

describe('list-view.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ListView)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the TicketList child component', () => {
    const wrapper = shallowMount(ListView)
    const ticketList = wrapper.findComponent({ name: 'TicketList' })
    expect(ticketList.exists()).toBe(true)
  })

  it('passes $attrs through to TicketList via v-bind', () => {
    const wrapper = shallowMount(ListView, {
      attrs: {
        searchTitle: 'My Search',
        dashboardModuleName: 'request',
      },
    })
    const ticketList = wrapper.findComponent({ name: 'TicketList' })
    expect(ticketList.attributes('searchtitle')).toBe('My Search')
    expect(ticketList.attributes('dashboardmodulename')).toBe('request')
  })
})
