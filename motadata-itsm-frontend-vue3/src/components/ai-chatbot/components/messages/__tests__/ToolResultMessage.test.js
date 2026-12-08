import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import ToolResultMessage from '../ToolResultMessage.vue'

describe('ToolResultMessage', () => {
  function mountCmp(props = {}) {
    return mount(ToolResultMessage, {
      props: {
        message: {
          id: 'tr1',
          metadata: {
            toolType: 'generic',
            result: { data: 'test' },
          },
        },
        ...props,
      },
      global: {
        stubs: {
          AiGradientIcon: { template: '<span />' },
          TicketResultRenderer: { template: '<div class="ticket-stub" />' },
          TaskResultRenderer: { template: '<div class="task-stub" />' },
          ErrorResultRenderer: { template: '<div class="error-stub" />' },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('does not render for generic type (no fallback renderer)', () => {
    const wrapper = mountCmp()
    // Generic type has no renderer, so nothing visible
    expect(wrapper.find('.ticket-stub').exists()).toBe(false)
  })

  it('renders ticket renderer for create_incident type', () => {
    const wrapper = mount(ToolResultMessage, {
      props: {
        message: {
          id: 'tr2',
          metadata: {
            toolType: 'create_incident',
            result: { ID: 'INC-1', Subject: 'Test' },
          },
        },
      },
      global: {
        stubs: {
          AiGradientIcon: { template: '<span />' },
          TicketResultRenderer: { template: '<div class="ticket-stub" />' },
          TaskResultRenderer: { template: '<div class="task-stub" />' },
          ErrorResultRenderer: { template: '<div class="error-stub" />' },
        },
      },
    })
    expect(wrapper.find('.ticket-stub').exists()).toBe(true)
  })

  it('does not draw a ticket card for a call that was not made', () => {
    const wrapper = mount(ToolResultMessage, {
      props: {
        message: {
          id: 'tr-declined',
          metadata: {
            toolType: 'update_incident',
            result:
              "The user did not approve this call in the app, so it was not made. The user's note: not now",
          },
        },
      },
      global: {
        stubs: {
          AiGradientIcon: { template: '<span />' },
          TicketResultRenderer: { template: '<div class="ticket-stub" />' },
          TaskResultRenderer: { template: '<div class="task-stub" />' },
          ErrorResultRenderer: { template: '<div class="error-stub" />' },
        },
      },
    })
    expect(wrapper.find('.ticket-stub').exists()).toBe(false)
  })

  it('does not render when result is an error', () => {
    const wrapper = mount(ToolResultMessage, {
      props: {
        message: {
          id: 'tr3',
          metadata: {
            toolType: 'create_incident',
            result: 'Error from MCP tool test',
          },
        },
      },
      global: {
        stubs: {
          AiGradientIcon: { template: '<span />' },
          TicketResultRenderer: { template: '<div class="ticket-stub" />' },
          TaskResultRenderer: { template: '<div class="task-stub" />' },
          ErrorResultRenderer: { template: '<div class="error-stub" />' },
        },
      },
    })
    expect(wrapper.find('.ticket-stub').exists()).toBe(false)
  })
})
