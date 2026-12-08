import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, params) => (params ? `${k} ${JSON.stringify(params)}` : k) }),
}))

import { AI_CHAT_INJECTION_KEY } from '../../../constants/config'
import ToolCallGroup from '../ToolCallGroup.vue'

describe('ToolCallGroup', () => {
  const defaultTools = [
    { id: 'tc1', type: 'tool_call', metadata: { toolName: 'search', status: 'completed' } },
  ]

  function mountCmp(props = {}) {
    return mount(ToolCallGroup, {
      props: { tools: defaultTools, ...props },
      global: {
        provide: {
          [AI_CHAT_INJECTION_KEY]: { availableTools: { value: [] } },
        },
        stubs: {
          AiGradientIcon: { template: '<span />' },
          ToolCallMessage: {
            props: ['message', 'toolCall'],
            template:
              '<div class="stub-tcm">{{ toolCall && [toolCall.toolName, toolCall.confirmed, toolCall.confirmationNote].join("|") }}</div>',
          },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows header with reasoning process title', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('reasoning_process')
  })

  it('starts closed by default', () => {
    const wrapper = mountCmp()
    expect(wrapper.find('.grid-rows-\\[0fr\\]').exists()).toBe(true)
  })

  it('toggles open on click', async () => {
    const wrapper = mountCmp()
    await wrapper.find('.cursor-pointer').trigger('click')
    expect(wrapper.find('.grid-rows-\\[1fr\\]').exists()).toBe(true)
  })

  it('starts open when defaultOpen is true', () => {
    const wrapper = mountCmp({ defaultOpen: true })
    expect(wrapper.find('.grid-rows-\\[1fr\\]').exists()).toBe(true)
  })

  describe('naming the running tool', () => {
    // The header only names a tool while it is running; completed calls fall back to the
    // generic reasoning title.
    function mountRunning(toolName, availableTools = []) {
      return mount(ToolCallGroup, {
        props: {
          tools: [{ id: 'tc1', type: 'tool_call', metadata: { toolName, status: 'running' } }],
        },
        global: {
          provide: { [AI_CHAT_INJECTION_KEY]: { availableTools: { value: availableTools } } },
          stubs: {
            AiGradientIcon: { template: '<span />' },
            ToolCallMessage: { template: '<div class="stub-tcm"><slot /></div>' },
          },
        },
      })
    }

    const catalogue = [
      { id: 'request__search', name: 'Search Requests' },
      { id: 'asset_hardware__search', name: 'Search Hardware Assets' },
      { id: 'builtin_search_web', name: 'Web Search' },
    ]

    it('uses the display name the tools API published', () => {
      expect(mountRunning('request__search', catalogue).text()).toContain('Search Requests')
    })

    it('does not bind a module tool to a different module', () => {
      // A suffix match would have let this resolve to whichever `*__search` sorts first.
      expect(mountRunning('asset_hardware__search', catalogue).text()).toContain(
        'Search Hardware Assets'
      )
    })

    it('resolves the AI service bare name to the builtin_ tool it was authored as', () => {
      expect(mountRunning('search_web', catalogue).text()).toContain('Web Search')
    })

    it('keeps the module when the tool is not in the catalogue at all', () => {
      // Agno's own tools never appear in the tools API; dropping the prefix rendered every
      // module's search as a bare "Search".
      expect(mountRunning('release__search', []).text()).toContain('Release Search')
    })
  })

  it('adds a step for a call the user refused or left unanswered, and none for an approved one', () => {
    const call = (id) => ({
      id,
      tool_execution: {
        requires_confirmation: true,
        tool_name: 'create_incident',
        tool_args: { subject: id },
      },
    })
    const pause = (id, decisions) => ({
      id,
      type: 'paused_run',
      metadata: { requirements: [call('r1')], decisions },
    })
    const steps = (tools) =>
      mountCmp({ tools: [...defaultTools, ...tools] })
        .findAll('.stub-tcm')
        .map((step) => step.text())

    expect(steps([pause('p1', [{ id: 'r1', confirmed: false, note: 'Not now' }])])).toEqual([
      '',
      'create_incident|false|Not now',
    ])
    expect(steps([pause('p2', [])])).toEqual(['', 'create_incident|false|'])
    expect(steps([pause('p3', [{ id: 'r1', confirmed: true }])])).toEqual([''])
  })
})

describe('ToolCallGroup with a tool question the user rejected', () => {
  it('shows that call once, as rejected with the note, not again as approved from its events', () => {
    const asked = { inputRequests: { 'Which Rahul?': { params: { message: 'Which Rahul?' } } } }
    const requirement = {
      id: 'r1',
      tool_execution: {
        tool_name: 'update_incident',
        tool_call_id: 'call-1',
        tool_args: {},
        requires_user_input: true,
        user_input_schema: [
          { name: '_mcp_answer', description: JSON.stringify(asked), value: null },
        ],
      },
    }
    const tools = [
      {
        id: 'e1',
        type: 'tool_call',
        metadata: {
          toolName: 'update_incident',
          toolCallId: 'call-1',
          status: 'completed',
          confirmed: true,
        },
      },
      {
        id: 'p1',
        type: 'paused_run',
        metadata: {
          requirements: [requirement],
          decisions: [{ id: 'r1', confirmed: false, note: 'not now' }],
        },
      },
      {
        id: 'e2',
        type: 'tool_call',
        metadata: {
          toolName: 'update_incident',
          toolCallId: 'call-1',
          status: 'completed',
          confirmed: true,
        },
      },
    ]
    const wrapper = mount(ToolCallGroup, {
      props: { tools, defaultOpen: true },
      global: {
        provide: { [AI_CHAT_INJECTION_KEY]: { availableTools: { value: [] } } },
        stubs: {
          AiGradientIcon: { template: '<span />' },
          ToolCallMessage: {
            props: ['message', 'toolCall'],
            template:
              '<div class="stub-tcm">{{ toolCall ? [toolCall.toolName, toolCall.confirmed, toolCall.confirmationNote].join("|") : "event" }}</div>',
          },
        },
      },
    })
    expect(wrapper.findAll('.stub-tcm').map((step) => step.text())).toEqual([
      'update_incident|false|not now',
    ])
  })
})
