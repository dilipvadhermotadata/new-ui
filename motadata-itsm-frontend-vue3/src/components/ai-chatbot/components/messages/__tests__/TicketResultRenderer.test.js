import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => ({ name: 'ticket-view' })) }),
}))

vi.mock('@/utils/date', () => ({
  formatRelativeDate: () => 'Today',
}))

vi.mock('@/utils/auth', () => ({
  isPortalLogin: () => false,
}))

vi.mock('moment', () => ({
  default: () => ({ valueOf: () => Date.now() }),
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request' },
}))

vi.mock('../../../utils/badge', () => ({
  getPriorityBadgeStyle: () => ({}),
  getStatusBadgeStyle: () => ({}),
}))

vi.mock('../../../utils/result-parser', () => ({
  parseToolResult: (r) => (typeof r === 'string' ? JSON.parse(r) : r) || {},
  getRecordId: () => '17',
}))

import TicketResultRenderer from '../tool-results/TicketResultRenderer.vue'

describe('TicketResultRenderer', () => {
  function mountCmp(
    result = { ID: 'INC-17', Subject: 'Network down', Priority: 'Critical', Status: 'Open' }
  ) {
    return mount(TicketResultRenderer, {
      props: { result },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays ticket ID and subject', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('INC-17')
    expect(wrapper.text()).toContain('Network down')
  })

  it('shows priority', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('Critical')
  })

  it('shows status', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('Open')
  })

  it('shows notification note', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('email_notifications_ticket_updates')
  })
})
