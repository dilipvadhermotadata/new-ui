import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { AI_CHAT_INJECTION_KEY } from '../../../constants/config'
import ToolCallMessage from '../ToolCallMessage.vue'

describe('ToolCallMessage', () => {
  function mountCmp(props = {}) {
    return mount(ToolCallMessage, {
      props: {
        message: {
          id: 'tc1',
          metadata: {
            toolCallId: 'tc1',
            toolName: 'create_incident',
            status: 'running',
            toolArgs: { subject: 'Test' },
          },
        },
        ...props,
      },
      global: {
        provide: {
          [AI_CHAT_INJECTION_KEY]: { availableTools: { value: [] } },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays formatted tool name', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('Create Incident')
  })

  it('names the step with the display name the confirmation card shows, matched on the exact id', () => {
    const tools = [
      { id: 'change__create_incident_task', name: 'Create Change Task' },
      { id: 'create_incident', name: 'Create Request' },
    ]
    const wrapper = mount(ToolCallMessage, {
      props: { toolCall: { toolName: 'create_incident', status: 'completed', toolArgs: {} } },
      global: { provide: { [AI_CHAT_INJECTION_KEY]: { availableTools: { value: tools } } } },
    })
    expect(wrapper.text()).toContain('Create Request')
    expect(wrapper.text()).not.toContain('Create Incident')
  })

  it('keeps the module in a search step, from the display name or from the id when the tool is not listed', () => {
    const named = (toolName, tools) =>
      mount(ToolCallMessage, {
        props: { toolCall: { toolName, status: 'completed', toolArgs: {} } },
        global: { provide: { [AI_CHAT_INJECTION_KEY]: { availableTools: { value: tools } } } },
      })
        .find('.font-semibold')
        .text()
    const tools = [
      { id: 'change__search', name: 'Search Changes' },
      { id: 'request__search', name: 'Search Requests' },
    ]
    expect(named('request__search', tools)).toBe('Search Requests')
    expect(named('problem__search', tools)).toBe('Problem Search')
  })

  it('shows running indicator for running status', () => {
    const wrapper = mountCmp()
    expect(wrapper.find('.animate-pulse').exists()).toBe(true)
  })

  it('handles toolCall prop', () => {
    const wrapper = mount(ToolCallMessage, {
      props: {
        toolCall: { id: 'tc1', name: 'search_tickets', status: 'completed', args: {} },
      },
      global: {
        provide: {
          [AI_CHAT_INJECTION_KEY]: { availableTools: { value: [] } },
        },
      },
    })
    expect(wrapper.text()).toContain('Search Tickets')
  })

  it('shows reason when available', () => {
    const wrapper = mountCmp({
      message: {
        id: 'tc1',
        metadata: {
          toolCallId: 'tc1',
          toolName: 'generic_tool',
          status: 'running',
          toolArgs: { reason: 'Looking up data' },
        },
      },
    })
    expect(wrapper.text()).toContain('Looking up data')
  })

  it('says how the user answered a confirmed call, with the note, and nothing for an ordinary call', () => {
    const step = (extra) =>
      mountCmp({
        toolCall: { toolName: 'create_incident', status: 'completed', toolArgs: {}, ...extra },
      })
    expect(step({ confirmed: true }).find('[data-test="answer"]').text()).toBe('accepted')
    const refused = step({ confirmed: false, confirmationNote: 'Not now' })
    expect(refused.find('[data-test="answer"]').text()).toBe('declined')
    expect(refused.find('[data-test="answer-note"]').text()).toBe('note: Not now')
    expect(step({}).find('[data-test="answer"]').exists()).toBe(false)
    expect(step({ confirmed: null }).find('[data-test="answer-note"]').exists()).toBe(false)
  })
})
