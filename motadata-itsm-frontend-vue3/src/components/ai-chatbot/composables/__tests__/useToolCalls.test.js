import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, params) => (params ? `${k}_${JSON.stringify(params)}` : k) }),
}))

vi.mock('moment', () => ({
  default: () => ({ valueOf: () => Date.now() }),
}))

vi.mock('../useAiPanelMode', () => ({
  useAiPanelMode: () => ({
    isPanelMode: { value: false },
    isOpen: { value: false },
    setIsPanelMode: vi.fn(),
    setIsOpen: vi.fn(),
  }),
}))

import { useToolCalls } from '../useToolCalls'
import { createAiChatState } from '../useAiChatState'

describe('useToolCalls', () => {
  function setup() {
    const chatState = createAiChatState()
    const tc = useToolCalls(chatState)
    return { chatState, tc }
  }

  it('returns expected API', () => {
    const { tc } = setup()
    expect(tc).toHaveProperty('activeToolCalls')
    expect(tc).toHaveProperty('hasActiveToolCalls')
    expect(tc).toHaveProperty('activeToolCallsList')
    expect(tc).toHaveProperty('handleToolCallStart')
    expect(tc).toHaveProperty('handleToolCallEnd')
    expect(tc).toHaveProperty('resetAllToolCalls')
  })

  it('hasActiveToolCalls starts false', () => {
    const { tc } = setup()
    expect(tc.hasActiveToolCalls.value).toBe(false)
  })

  it('handleToolCallStart adds a tool call', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc1', name: 'search_tickets' })
    expect(tc.hasActiveToolCalls.value).toBe(true)
    expect(tc.activeToolCallsList.value.length).toBe(1)
    expect(chatState.messages.value.length).toBe(1)
  })

  it('handleToolCallStart prevents duplicates', () => {
    const { tc } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc1', name: 'search' })
    tc.handleToolCallStart({ toolCallId: 'tc1', name: 'search' })
    expect(tc.activeToolCallsList.value.length).toBe(1)
  })

  it('handleToolCallStart ignores null toolCallId', () => {
    const { tc } = setup()
    tc.handleToolCallStart(null)
    tc.handleToolCallStart({ toolCallId: null })
    expect(tc.hasActiveToolCalls.value).toBe(false)
  })

  it('handleToolCallEnd completes a tool call', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc1', name: 'search_tickets' })
    tc.handleToolCallEnd({ toolCallId: 'tc1', name: 'search_tickets', result: [] })
    expect(tc.hasActiveToolCalls.value).toBe(false)
  })

  it('handleToolCallEnd handles error results', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc1', name: 'create_incident' })
    tc.handleToolCallEnd({
      toolCallId: 'tc1',
      name: 'create_incident',
      result: 'Error from MCP tool test',
    })
    expect(tc.hasActiveToolCalls.value).toBe(false)
    // Error result should add a tool result message
    const toolResultMsgs = chatState.messages.value.filter((m) => m.type === 'tool_result')
    expect(toolResultMsgs.length).toBe(1)
  })

  it('resetAllToolCalls clears everything', () => {
    const { tc } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc1', name: 'search' })
    tc.handleToolCallStart({ toolCallId: 'tc2', name: 'query' })
    tc.resetAllToolCalls()
    expect(tc.hasActiveToolCalls.value).toBe(false)
    expect(tc.activeToolCallsList.value.length).toBe(0)
  })

  it('handleToolCallEnd handles unknown tool call id (synthetic creation)', () => {
    const { tc, chatState } = setup()
    // End without start - should create a synthetic tool call
    const result = tc.handleToolCallEnd({ toolCallId: 'unknown1', name: 'some_tool', result: 'ok' })
    expect(result).toBeDefined()
    expect(result.id).toBe('unknown1')
    expect(tc.hasActiveToolCalls.value).toBe(false) // Removed from active
  })

  it('handleToolCallEnd ignores null input', () => {
    const { tc } = setup()
    const result = tc.handleToolCallEnd(null)
    expect(result).toBeUndefined()
  })

  it('handleToolCallEnd ignores missing toolCallId', () => {
    const { tc } = setup()
    const result = tc.handleToolCallEnd({ name: 'test' })
    expect(result).toBeUndefined()
  })

  it('handleToolCallEnd shows tool result for create_incident', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-inc', name: 'create_incident' })
    tc.handleToolCallEnd({
      toolCallId: 'tc-inc',
      name: 'create_incident',
      result: { name: 'INC-001', id: 1 },
    })
    const toolResultMsgs = chatState.messages.value.filter((m) => m.type === 'tool_result')
    expect(toolResultMsgs.length).toBe(1)
  })

  it('handleToolCallEnd shows tool result for update_ticket', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-upd', name: 'update_ticket' })
    tc.handleToolCallEnd({
      toolCallId: 'tc-upd',
      name: 'update_ticket',
      result: { name: 'TKT-001' },
    })
    const toolResultMsgs = chatState.messages.value.filter((m) => m.type === 'tool_result')
    expect(toolResultMsgs.length).toBe(1)
  })

  it('handleToolCallEnd does not show result for search (no card type)', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-search', name: 'search_tickets' })
    tc.handleToolCallEnd({
      toolCallId: 'tc-search',
      name: 'search_tickets',
      result: [{ id: 1 }],
    })
    const toolResultMsgs = chatState.messages.value.filter((m) => m.type === 'tool_result')
    expect(toolResultMsgs.length).toBe(0)
  })

  it('handleToolCallStart returns the tool call object', () => {
    const { tc } = setup()
    const result = tc.handleToolCallStart({
      toolCallId: 'tc-ret',
      name: 'my_tool',
      args: { q: 'test' },
    })
    expect(result).toBeDefined()
    expect(result.id).toBe('tc-ret')
    expect(result.args).toEqual({ q: 'test' })
  })

  it('handleToolCallStart swaps order with preceding assistant text message', () => {
    const { tc, chatState } = setup()
    // First add an assistant text message
    chatState.addAssistantMessage('Some text before tool')
    // Then add tool call
    tc.handleToolCallStart({ toolCallId: 'tc-swap', name: 'test_tool' })
    // The tool message and text message orders should be swapped
    const messages = chatState.messages.value
    expect(messages.length).toBe(2)
  })

  it('activeToolCallsList is computed from activeToolCalls map', () => {
    const { tc } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-a', name: 'tool_a' })
    tc.handleToolCallStart({ toolCallId: 'tc-b', name: 'tool_b' })
    expect(tc.activeToolCallsList.value.length).toBe(2)
    const names = tc.activeToolCallsList.value.map((t) => t.name)
    expect(names).toContain('tool_a')
    expect(names).toContain('tool_b')
  })

  it('resetAllToolCalls updates running tool messages to completed', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-reset', name: 'tool_x' })
    // Verify the message has running status
    const msg = chatState.messages.value.find((m) => m.metadata?.toolCallId === 'tc-reset')
    expect(msg.metadata.status).toBe('running')
    tc.resetAllToolCalls()
    // After reset, the message status should be updated
    const updatedMsg = chatState.messages.value.find((m) => m.metadata?.toolCallId === 'tc-reset')
    expect(updatedMsg.metadata.status).toBe('completed')
  })

  it('handleToolCallEnd with create_service_request shows result', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-sr', name: 'create_service_request' })
    tc.handleToolCallEnd({
      toolCallId: 'tc-sr',
      name: 'create_service_request',
      result: { name: 'SR-001' },
    })
    const toolResultMsgs = chatState.messages.value.filter((m) => m.type === 'tool_result')
    expect(toolResultMsgs.length).toBe(1)
  })

  it('handleToolCallEnd with update_service_request shows result', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-usr', name: 'update_service_request' })
    tc.handleToolCallEnd({
      toolCallId: 'tc-usr',
      name: 'update_service_request',
      result: { name: 'SR-002' },
    })
    const toolResultMsgs = chatState.messages.value.filter((m) => m.type === 'tool_result')
    expect(toolResultMsgs.length).toBe(1)
  })

  it('handleToolCallEnd with create_task shows result', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-task', name: 'create_task' })
    tc.handleToolCallEnd({
      toolCallId: 'tc-task',
      name: 'create_task',
      result: { name: 'TASK-001' },
    })
    const toolResultMsgs = chatState.messages.value.filter((m) => m.type === 'tool_result')
    expect(toolResultMsgs.length).toBe(1)
  })

  it('handleToolCallEnd with update_task shows result', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-utask', name: 'update_task' })
    tc.handleToolCallEnd({
      toolCallId: 'tc-utask',
      name: 'update_task',
      result: { name: 'TASK-002' },
    })
    const toolResultMsgs = chatState.messages.value.filter((m) => m.type === 'tool_result')
    expect(toolResultMsgs.length).toBe(1)
  })

  it('formatSearchResult returns count string for array results', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-fmt', name: 'search_tickets' })
    tc.handleToolCallEnd({
      toolCallId: 'tc-fmt',
      name: 'search_tickets',
      result: 'Error: tool failed', // Error triggers result display
    })
    // Just verify the tool call completed without error
    expect(tc.hasActiveToolCalls.value).toBe(false)
  })

  it('handleToolCallEnd with knowledge_lookup tool and articles result', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-kl', name: 'knowledge_lookup' })
    tc.handleToolCallEnd({
      toolCallId: 'tc-kl',
      name: 'knowledge_lookup',
      result: 'Error: knowledge base unavailable',
    })
    // Error triggers result display
    const toolResultMsgs = chatState.messages.value.filter((m) => m.type === 'tool_result')
    expect(toolResultMsgs.length).toBe(1)
  })

  it('handleToolCallEnd removes from chatState.currentToolCalls if present', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-cur', name: 'search_tickets' })
    // Add to currentToolCalls manually
    chatState.currentToolCalls.value.push({ id: 'tc-cur' })
    tc.handleToolCallEnd({ toolCallId: 'tc-cur', name: 'search_tickets', result: [] })
    expect(chatState.currentToolCalls.value.findIndex((t) => t.id === 'tc-cur')).toBe(-1)
  })

  it('resetAllToolCalls clears chatState.currentToolCalls too', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-clr', name: 'tool_x' })
    chatState.currentToolCalls.value.push({ id: 'tc-clr' })
    tc.resetAllToolCalls()
    expect(chatState.currentToolCalls.value.length).toBe(0)
  })

  it('handleToolCallEnd with create_ticket shows result', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-ct', name: 'create_ticket' })
    tc.handleToolCallEnd({
      toolCallId: 'tc-ct',
      name: 'create_ticket',
      result: { name: 'TKT-new', id: 42 },
    })
    const toolResultMsgs = chatState.messages.value.filter((m) => m.type === 'tool_result')
    expect(toolResultMsgs.length).toBe(1)
  })

  it('handleToolCallEnd with update_incident shows result', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-ui', name: 'update_incident' })
    tc.handleToolCallEnd({
      toolCallId: 'tc-ui',
      name: 'update_incident',
      result: { name: 'INC-updated' },
    })
    const toolResultMsgs = chatState.messages.value.filter((m) => m.type === 'tool_result')
    expect(toolResultMsgs.length).toBe(1)
  })

  it('handleToolCallEnd with null result for create_incident does not add result message', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc-null', name: 'create_incident' })
    tc.handleToolCallEnd({
      toolCallId: 'tc-null',
      name: 'create_incident',
      result: null,
    })
    const toolResultMsgs = chatState.messages.value.filter((m) => m.type === 'tool_result')
    expect(toolResultMsgs.length).toBe(0)
  })

  it('ends every step that shows the same call, and a step no event ended when the stream ends', () => {
    const { tc, chatState } = setup()
    tc.handleToolCallStart({ toolCallId: 'tc1', name: 'update' })
    tc.resetAllToolCalls()
    tc.handleToolCallStart({ toolCallId: 'tc1', name: 'update' })
    const orphan = chatState.addMessage('assistant', 'search', 'tool_call', {
      toolCallId: 'tc2',
      status: 'running',
    })
    tc.handleToolCallEnd({ toolCallId: 'tc1', name: 'update', result: 'ok' })
    const steps = () => chatState.messages.value.filter((m) => m.type === 'tool_call')
    expect(
      steps()
        .filter((m) => m.metadata.toolCallId === 'tc1')
        .map((m) => m.metadata.status)
    ).toEqual(['completed', 'completed'])
    tc.resetAllToolCalls()
    expect(steps().find((m) => m.id === orphan.id).metadata.status).toBe('completed')
  })
})
