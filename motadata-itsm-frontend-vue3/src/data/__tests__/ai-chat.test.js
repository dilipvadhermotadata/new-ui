import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/components/ai-chatbot/types', () => ({
  MessageRole: { USER: 'user', ASSISTANT: 'assistant', SYSTEM: 'system', TOOL: 'tool' },
  MessageType: { TEXT: 'text', TOOL_CALL: 'tool_call', TOOL_RESULT: 'tool_result', ERROR: 'error' },
  ToolCallStatus: {
    PENDING: 'pending',
    RUNNING: 'running',
    COMPLETED: 'completed',
    FAILED: 'failed',
  },
  AgnoEventType: {
    RUN_STARTED: 'RunStarted',
    RUN_CONTENT: 'RunContent',
    RUN_CONTENT_COMPLETED: 'RunContentCompleted',
    RUN_INTERMEDIATE_CONTENT: 'RunIntermediateContent',
    RUN_COMPLETED: 'RunCompleted',
    RUN_ERROR: 'RunError',
    RUN_CANCELLED: 'RunCancelled',
    RUN_PAUSED: 'RunPaused',
    RUN_CONTINUED: 'RunContinued',
    TOOL_CALL_STARTED: 'ToolCallStarted',
    TOOL_CALL_COMPLETED: 'ToolCallCompleted',
    REASONING_STARTED: 'ReasoningStarted',
    REASONING_STEP: 'ReasoningStep',
    REASONING_COMPLETED: 'ReasoningCompleted',
    MEMORY_UPDATE_STARTED: 'MemoryUpdateStarted',
    MEMORY_UPDATE_COMPLETED: 'MemoryUpdateCompleted',
    SESSION_SUMMARY_STARTED: 'SessionSummaryStarted',
    SESSION_SUMMARY_COMPLETED: 'SessionSummaryCompleted',
    CUSTOM: 'CustomEvent',
    TEAM_RUN_STARTED: 'TeamRunStarted',
    TEAM_RUN_CONTENT: 'TeamRunContent',
    TEAM_RUN_INTERMEDIATE_CONTENT: 'TeamRunIntermediateContent',
    TEAM_RUN_COMPLETED: 'TeamRunCompleted',
    TEAM_RUN_ERROR: 'TeamRunError',
    TEAM_RUN_CANCELLED: 'TeamRunCancelled',
    TEAM_TOOL_CALL_STARTED: 'TeamToolCallStarted',
    TEAM_TOOL_CALL_COMPLETED: 'TeamToolCallCompleted',
    TEAM_REASONING_STARTED: 'TeamReasoningStarted',
    TEAM_REASONING_STEP: 'TeamReasoningStep',
    TEAM_REASONING_COMPLETED: 'TeamReasoningCompleted',
    TEAM_MEMORY_UPDATE_STARTED: 'TeamMemoryUpdateStarted',
    TEAM_MEMORY_UPDATE_COMPLETED: 'TeamMemoryUpdateCompleted',
    TEAM_PARSER_MODEL_RESPONSE_STARTED: 'TeamParserModelResponseStarted',
    TEAM_PARSER_MODEL_RESPONSE_COMPLETED: 'TeamParserModelResponseCompleted',
    TEAM_OUTPUT_MODEL_RESPONSE_STARTED: 'TeamOutputModelResponseStarted',
    TEAM_OUTPUT_MODEL_RESPONSE_COMPLETED: 'TeamOutputModelResponseCompleted',
  },
  detectToolType: vi.fn(() => 'generic'),
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
}))

import {
  transformSession,
  transformSessionList,
  transformChatHistory,
  transformSessionRuns,
  parseSSEEvent,
  extractTextContent,
  extractRunMetadata,
  isInternalTeamTool,
  extractToolCallInfo,
  extractReasoningInfo,
  isContentEvent,
  isToolEvent,
  isRunEndEvent,
  getSessionIdFromRuns,
  toolQuestion,
  requirementKind,
} from '@data/ai-chat'

describe('ai-chat.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // =========================================================================
  // Session Transformers
  // =========================================================================
  describe('transformSession', () => {
    it('returns null for null input', () => {
      expect(transformSession(null)).toBeNull()
    })

    it('returns null for undefined input', () => {
      expect(transformSession(undefined)).toBeNull()
    })

    it('transforms session data with all fields', () => {
      const result = transformSession({
        session_id: 'sid-1',
        session_name: 'Test Chat',
        session_state: 'active',
        type: 'agent',
        ref_id: 'ref-1',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
        message_count: 5,
        chat_history: [{ role: 'user', content: 'hi' }],
      })
      expect(result.id).toBe('sid-1')
      expect(result.session_id).toBe('sid-1')
      expect(result.name).toBe('Test Chat')
      expect(result.session_name).toBe('Test Chat')
      expect(result.session_state).toBe('active')
      expect(result.type).toBe('agent')
      expect(result.ref_id).toBe('ref-1')
      expect(result.message_count).toBe(5)
      expect(result.createdAt).toBeTypeOf('number')
      expect(result.updatedAt).toBeTypeOf('number')
      expect(result.chat_history).toHaveLength(1)
    })

    it('maps ref_id (renamed from component_id) and no longer exposes component_id', () => {
      const result = transformSession({ session_id: 'sid-1', ref_id: 'agent-uuid-9' })
      expect(result.ref_id).toBe('agent-uuid-9')
      expect(result.component_id).toBeUndefined()
    })

    it('defaults ref_id to null when not provided', () => {
      const result = transformSession({ session_id: 'sid-1' })
      expect(result.ref_id).toBeNull()
    })

    it('defaults session_name when not provided', () => {
      const result = transformSession({ session_id: 'sid-1' })
      expect(result.name).toBe('untitled_chat')
      expect(result.session_name).toBe('untitled_chat')
    })

    it('defaults type to agent when not provided', () => {
      const result = transformSession({ session_id: 'sid-1' })
      expect(result.type).toBe('agent')
    })

    it('defaults message_count to 0 when not provided', () => {
      const result = transformSession({ session_id: 'sid-1' })
      expect(result.message_count).toBe(0)
    })

    it('handles numeric timestamps (seconds)', () => {
      const result = transformSession({
        session_id: 'sid-1',
        created_at: 1704067200,
      })
      expect(result.createdAt).toBe(1704067200000)
    })

    it('handles numeric timestamps (milliseconds)', () => {
      const result = transformSession({
        session_id: 'sid-1',
        created_at: 1704067200000,
      })
      expect(result.createdAt).toBe(1704067200000)
    })

    it('handles null timestamps', () => {
      const result = transformSession({ session_id: 'sid-1', created_at: null })
      expect(result.createdAt).toBeNull()
    })
  })

  describe('transformSessionList', () => {
    it('transforms session list with meta', () => {
      const result = transformSessionList({
        data: [
          { session_id: 'sid-1', session_name: 'Chat 1' },
          { session_id: 'sid-2', session_name: 'Chat 2' },
        ],
        meta: { total_count: 10, page: 1, limit: 20, total_pages: 3 },
      })
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(10)
      expect(result.page).toBe(1)
      expect(result.limit).toBe(20)
      expect(result.totalPages).toBe(3)
    })

    it('handles empty response', () => {
      const result = transformSessionList({})
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
      expect(result.page).toBe(1)
      expect(result.limit).toBe(20)
      expect(result.totalPages).toBe(1)
    })

    it('handles items key instead of data', () => {
      const result = transformSessionList({
        items: [{ session_id: 's1' }],
        total: 5,
        page: 2,
        limit: 10,
      })
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(5)
      expect(result.page).toBe(2)
      expect(result.limit).toBe(10)
    })

    it('falls back total to data.length when no meta', () => {
      const result = transformSessionList({
        data: [{ session_id: 's1' }, { session_id: 's2' }],
      })
      expect(result.total).toBe(2)
    })
  })

  // =========================================================================
  // Chat History Transformers
  // =========================================================================
  describe('transformChatHistory', () => {
    it('returns empty array for null input', () => {
      expect(transformChatHistory(null)).toEqual([])
    })

    it('returns empty array for undefined input', () => {
      expect(transformChatHistory(undefined)).toEqual([])
    })

    it('returns empty array for non-array input', () => {
      expect(transformChatHistory('invalid')).toEqual([])
      expect(transformChatHistory(123)).toEqual([])
      expect(transformChatHistory({})).toEqual([])
    })

    it('transforms chat history skipping system messages', () => {
      const result = transformChatHistory([
        { role: 'system', content: 'System prompt', created_at: '2024-01-01T00:00:00Z' },
        { role: 'user', content: 'Hello', created_at: '2024-01-01T00:00:01Z' },
        { role: 'assistant', content: 'Hi!', created_at: '2024-01-01T00:00:02Z' },
      ])
      expect(result).toHaveLength(2)
      expect(result[0].content).toBe('Hello')
      expect(result[0].role).toBe('user')
      expect(result[1].content).toBe('Hi!')
      expect(result[1].role).toBe('assistant')
    })

    it('sorts messages by timestamp', () => {
      const result = transformChatHistory([
        { role: 'user', content: 'Second', created_at: '2024-01-01T00:00:02Z' },
        { role: 'user', content: 'First', created_at: '2024-01-01T00:00:01Z' },
      ])
      expect(result[0].content).toBe('First')
      expect(result[1].content).toBe('Second')
    })

    it('sets fromHistory metadata on each message', () => {
      const result = transformChatHistory([
        { role: 'user', content: 'Hi', created_at: '2024-01-01T00:00:00Z' },
      ])
      expect(result[0].metadata.fromHistory).toBe(true)
    })

    it('preserves metrics in metadata', () => {
      const result = transformChatHistory([
        {
          role: 'assistant',
          content: 'Response',
          created_at: '2024-01-01T00:00:00Z',
          metrics: { tokens: 100 },
        },
      ])
      expect(result[0].metadata.metrics).toEqual({ tokens: 100 })
    })

    it('defaults content to empty string', () => {
      const result = transformChatHistory([{ role: 'user', created_at: '2024-01-01T00:00:00Z' }])
      expect(result[0].content).toBe('')
    })

    it('maps tool role correctly', () => {
      const result = transformChatHistory([
        { role: 'tool', content: 'result', created_at: '2024-01-01T00:00:00Z' },
      ])
      expect(result[0].role).toBe('tool')
    })

    it('returns empty array for empty array input', () => {
      expect(transformChatHistory([])).toEqual([])
    })
  })

  // =========================================================================
  // Session Runs Transformer
  // =========================================================================
  describe('transformSessionRuns', () => {
    it('returns empty array for null/undefined', () => {
      expect(transformSessionRuns(null)).toEqual([])
      expect(transformSessionRuns(undefined)).toEqual([])
    })

    it('returns empty array for non-array input', () => {
      expect(transformSessionRuns('bad')).toEqual([])
      expect(transformSessionRuns({})).toEqual([])
    })

    it('returns empty array for empty array', () => {
      expect(transformSessionRuns([])).toEqual([])
    })

    it('creates user message from run_input', () => {
      const runs = [
        {
          run_id: 'r1',
          run_input: 'Hello AI',
          created_at: '2024-01-01T00:00:00Z',
        },
      ]
      const result = transformSessionRuns(runs)
      const userMsg = result.find((m) => m.role === 'user')
      expect(userMsg).toBeDefined()
      expect(userMsg.content).toBe('Hello AI')
      expect(userMsg.id).toBe('user_r1')
    })

    it('creates assistant message from content', () => {
      const runs = [
        {
          run_id: 'r1',
          content: 'Hello human',
          created_at: '2024-01-01T00:00:00Z',
        },
      ]
      const result = transformSessionRuns(runs)
      const assistantMsg = result.find((m) => m.role === 'assistant')
      expect(assistantMsg).toBeDefined()
      expect(assistantMsg.content).toBe('Hello human')
      expect(assistantMsg.id).toBe('assistant_r1')
    })

    it('stringifies non-string content', () => {
      const runs = [
        {
          run_id: 'r1',
          content: { key: 'value' },
          created_at: '2024-01-01T00:00:00Z',
        },
      ]
      const result = transformSessionRuns(runs)
      const assistantMsg = result.find((m) => m.role === 'assistant')
      expect(assistantMsg.content).toBe(JSON.stringify({ key: 'value' }))
    })

    it('creates tool call and tool result messages', () => {
      const runs = [
        {
          run_id: 'r1',
          created_at: '2024-01-01T00:00:00Z',
          tools: [
            {
              tool_call_id: 'tc1',
              tool_name: 'search_docs',
              tool_args: { query: 'test' },
              result: 'Found 5 results',
            },
          ],
        },
      ]
      const result = transformSessionRuns(runs)
      const toolCall = result.find((m) => m.type === 'tool_call')
      const toolResult = result.find((m) => m.type === 'tool_result')
      expect(toolCall).toBeDefined()
      expect(toolCall.metadata.toolName).toBe('search_docs')
      expect(toolResult).toBeDefined()
      expect(toolResult.content).toBe('Found 5 results')
    })

    it('shows no result for a call the user rejected or left unanswered', () => {
      const note = 'The user did not approve this call, so it was not made.'
      const agentRun = {
        run_id: 'r1',
        created_at: '2024-01-01T00:00:00Z',
        tools: [
          {
            tool_call_id: 'tc1',
            tool_name: 'create_incident',
            tool_args: {},
            result: note,
            confirmed: false,
          },
        ],
      }
      const teamRuns = [
        {
          run_id: 'team',
          team_id: 't',
          created_at: '2024-01-01T00:00:00Z',
          tools: [
            {
              tool_call_id: 'd1',
              tool_name: 'delegate_task_to_member',
              tool_args: { member_id: 'a' },
              result: 'done',
            },
          ],
        },
        {
          run_id: 'member',
          parent_run_id: 'team',
          agent_id: 'a',
          created_at: '2024-01-01T00:00:01Z',
          tools: [{ tool_call_id: 'tc2', tool_name: 'create_incident', confirmed: false }],
          messages: [
            {
              role: 'assistant',
              created_at: 1704067201,
              tool_calls: [{ id: 'tc2', function: { name: 'create_incident', arguments: '{}' } }],
            },
            { role: 'tool', tool_call_id: 'tc2', content: note, created_at: 1704067202 },
          ],
        },
      ]

      for (const runs of [[agentRun], teamRuns]) {
        const shown = transformSessionRuns(runs)
        expect(shown.filter((m) => m.type === 'tool_result')).toEqual([])
      }
    })

    it('restores how the user answered a call from the stored tool, on a team run whose requirements are empty', () => {
      const runs = (confirmed, confirmation_note = null) => [
        {
          run_id: 'team',
          team_id: 't',
          created_at: '2024-01-01T00:00:00Z',
          requirements: [],
          tools: [
            {
              tool_call_id: 'd1',
              tool_name: 'delegate_task_to_member',
              tool_args: { member_id: 'a' },
              result: 'done',
            },
          ],
        },
        {
          run_id: 'member',
          parent_run_id: 'team',
          agent_id: 'a',
          created_at: '2024-01-01T00:00:01Z',
          tools: [
            {
              tool_call_id: 'tc1',
              tool_name: 'create_incident',
              requires_confirmation: false,
              confirmed,
              confirmation_note,
              result: '',
            },
          ],
          messages: [
            {
              role: 'assistant',
              created_at: 1704067201,
              tool_calls: [{ id: 'tc1', function: { name: 'create_incident', arguments: '{}' } }],
            },
          ],
        },
      ]
      const step = (shown) => shown.find((m) => m.type === 'tool_call').metadata
      expect(step(transformSessionRuns(runs(true)))).toMatchObject({
        confirmed: true,
        confirmationNote: null,
      })
      expect(step(transformSessionRuns(runs(false, 'test only')))).toMatchObject({
        confirmed: false,
        confirmationNote: 'test only',
      })
      expect(step(transformSessionRuns(runs(null)))).toMatchObject({
        confirmed: null,
        confirmationNote: null,
      })
    })

    it('draws no step for a call still waiting for the user, only its card, as a live run does', () => {
      const waiting = {
        id: 'req1',
        member_run_id: 'member',
        tool_execution: {
          tool_call_id: 'tc1',
          tool_name: 'create_incident',
          tool_args: {},
          requires_confirmation: true,
        },
      }
      const teamRuns = [
        {
          run_id: 'team',
          team_id: 't',
          status: 'PAUSED',
          created_at: '2024-01-01T00:00:00Z',
          requirements: [waiting],
          tools: [
            {
              tool_call_id: 'd1',
              tool_name: 'delegate_task_to_member',
              tool_args: { member_id: 'a' },
            },
          ],
        },
        {
          run_id: 'member',
          parent_run_id: 'team',
          agent_id: 'a',
          status: 'PAUSED',
          created_at: '2024-01-01T00:00:01Z',
          requirements: [waiting],
          tools: [
            { tool_call_id: 'tc0', tool_name: 'general__get_values', result: 'found' },
            { tool_call_id: 'tc1', tool_name: 'create_incident', requires_confirmation: true },
          ],
          messages: [
            {
              role: 'assistant',
              created_at: 1704067201,
              tool_calls: [
                { id: 'tc0', function: { name: 'general__get_values', arguments: '{}' } },
              ],
            },
            { role: 'tool', tool_call_id: 'tc0', content: 'found', created_at: 1704067202 },
            {
              role: 'assistant',
              created_at: 1704067203,
              tool_calls: [{ id: 'tc1', function: { name: 'create_incident', arguments: '{}' } }],
            },
          ],
        },
      ]
      const agentRun = {
        run_id: 'r1',
        agent_id: 'a',
        status: 'PAUSED',
        created_at: '2024-01-01T00:00:00Z',
        requirements: [waiting],
        tools: [
          { tool_call_id: 'tc0', tool_name: 'general__get_values', result: 'found' },
          { tool_call_id: 'tc1', tool_name: 'create_incident', requires_confirmation: true },
        ],
      }

      for (const runs of [teamRuns, [agentRun]]) {
        const shown = transformSessionRuns(runs)
        expect(
          shown.filter((m) => m.type === 'tool_call').map((m) => m.metadata.toolCallId)
        ).toEqual(['tc0'])
        expect(
          shown.filter((m) => m.metadata?.requirements).map((m) => m.metadata.requirements[0].id)
        ).toEqual(['req1'])
      }
    })

    // PR 246 review: a pause the user typed past must not come back as a live Accept / Decline card on reload.
    it('rebuilds only the last run pause as waiting; an earlier one shows as skipped', () => {
      const paused = (id, at) => ({
        run_id: id,
        run_input: `ask ${id}`,
        status: 'PAUSED',
        created_at: at,
        requirements: [
          {
            id: `req-${id}`,
            tool_execution: { tool_name: 'create_incident', requires_confirmation: true },
          },
        ],
      })
      const later = {
        run_id: 'later',
        run_input: 'never mind',
        created_at: '2024-01-01T00:01:00Z',
        content: 'ok',
      }

      const superseded = transformSessionRuns([paused('old', '2024-01-01T00:00:00Z'), later])
      expect(superseded.find((m) => m.id === 'confirmation_old').metadata).toMatchObject({
        decisions: [],
        skipped: true,
      })

      const waiting = transformSessionRuns([later, paused('new', '2024-01-01T00:02:00Z')])
      const card = waiting.find((m) => m.id === 'confirmation_new').metadata
      expect(card.decisions).toBeNull()
      expect(card).not.toHaveProperty('skipped')
    })

    it('skips child runs (parent_run_id set)', () => {
      const runs = [
        {
          run_id: 'parent',
          run_input: 'Parent query',
          created_at: '2024-01-01T00:00:00Z',
          content: 'Parent response',
        },
        {
          run_id: 'child',
          parent_run_id: 'parent',
          run_input: 'Child query',
          created_at: '2024-01-01T00:00:01Z',
          content: 'Child response',
        },
      ]
      const result = transformSessionRuns(runs)
      expect(result.find((m) => m.id === 'user_child')).toBeUndefined()
      expect(result.find((m) => m.id === 'assistant_child')).toBeUndefined()
    })

    it('skips internal team tools like delegate_task_to_member', () => {
      const runs = [
        {
          run_id: 'r1',
          created_at: '2024-01-01T00:00:00Z',
          tools: [
            {
              tool_call_id: 'tc1',
              tool_name: 'delegate_task_to_member',
              tool_args: '{"member_id": "agent1"}',
            },
          ],
        },
      ]
      const result = transformSessionRuns(runs)
      const toolCall = result.find((m) => m.type === 'tool_call')
      expect(toolCall).toBeUndefined()
    })

    it('processes error events as system messages', () => {
      const runs = [
        {
          run_id: 'r1',
          created_at: '2024-01-01T00:00:00Z',
          events: [
            {
              event: 'RunError',
              content: 'Something went wrong',
              created_at: '2024-01-01T00:00:01Z',
            },
          ],
        },
      ]
      const result = transformSessionRuns(runs)
      const errorMsg = result.find((m) => m.metadata?.isError)
      expect(errorMsg).toBeDefined()
      expect(errorMsg.content).toBe('Something went wrong')
      expect(errorMsg.role).toBe('system')
    })

    it('skips assistant content when RunError event present', () => {
      const runs = [
        {
          run_id: 'r1',
          created_at: '2024-01-01T00:00:00Z',
          content: 'Should not appear',
          events: [
            {
              event: 'RunError',
              content: 'Error occurred',
              created_at: '2024-01-01T00:00:01Z',
            },
          ],
        },
      ]
      const result = transformSessionRuns(runs)
      expect(result.find((m) => m.id === 'assistant_r1')).toBeUndefined()
    })

    it('extracts references from RunCompleted event', () => {
      const runs = [
        {
          run_id: 'r1',
          content: 'Response with refs',
          created_at: '2024-01-01T00:00:00Z',
          events: [
            {
              event: 'RunCompleted',
              references: [{ url: 'http://example.com' }],
            },
          ],
        },
      ]
      const result = transformSessionRuns(runs)
      const assistantMsg = result.find((m) => m.role === 'assistant')
      expect(assistantMsg.references).toEqual([{ url: 'http://example.com' }])
    })

    it('extracts citations from TeamRunCompleted event', () => {
      const runs = [
        {
          run_id: 'r1',
          content: 'Team response',
          created_at: '2024-01-01T00:00:00Z',
          events: [
            {
              event: 'TeamRunCompleted',
              citations: [{ source: 'doc1' }],
            },
          ],
        },
      ]
      const result = transformSessionRuns(runs)
      const assistantMsg = result.find((m) => m.role === 'assistant')
      expect(assistantMsg.references).toEqual([{ source: 'doc1' }])
    })

    it('preserves reasoning_content in metadata', () => {
      const runs = [
        {
          run_id: 'r1',
          content: 'Response',
          created_at: '2024-01-01T00:00:00Z',
          reasoning_content: 'My reasoning',
        },
      ]
      const result = transformSessionRuns(runs)
      const assistantMsg = result.find((m) => m.role === 'assistant')
      expect(assistantMsg.metadata.reasoningContent).toBe('My reasoning')
    })

    it('handles tool_call_error flag', () => {
      const runs = [
        {
          run_id: 'r1',
          created_at: '2024-01-01T00:00:00Z',
          tools: [
            {
              tool_call_id: 'tc1',
              tool_name: 'some_tool',
              tool_call_error: true,
              result: 'error msg',
            },
          ],
        },
      ]
      const result = transformSessionRuns(runs)
      const toolCall = result.find((m) => m.type === 'tool_call')
      expect(toolCall.metadata.status).toBe('failed')
    })

    it('detects error in result string containing Error from MCP tool', () => {
      const runs = [
        {
          run_id: 'r1',
          created_at: '2024-01-01T00:00:00Z',
          tools: [
            {
              tool_call_id: 'tc1',
              tool_name: 'some_tool',
              result: 'Error from MCP tool: connection refused',
            },
          ],
        },
      ]
      const result = transformSessionRuns(runs)
      const toolCall = result.find((m) => m.type === 'tool_call')
      expect(toolCall.metadata.status).toBe('failed')
    })

    it('handles run_error snake_case event', () => {
      const runs = [
        {
          run_id: 'r1',
          created_at: '2024-01-01T00:00:00Z',
          events: [
            {
              event: 'run_error',
              data: { message: 'snake_case error' },
              created_at: '2024-01-01T00:00:01Z',
            },
          ],
        },
      ]
      const result = transformSessionRuns(runs)
      const errorMsg = result.find((m) => m.metadata?.isError)
      expect(errorMsg).toBeDefined()
      expect(errorMsg.content).toBe('snake_case error')
    })

    it('handles error event with data.error field', () => {
      const runs = [
        {
          run_id: 'r1',
          created_at: '2024-01-01T00:00:00Z',
          events: [
            {
              event: 'RunError',
              data: { error: 'error detail' },
              created_at: '2024-01-01T00:00:01Z',
            },
          ],
        },
      ]
      const result = transformSessionRuns(runs)
      const errorMsg = result.find((m) => m.metadata?.isError)
      expect(errorMsg.content).toBe('error detail')
    })

    it('defaults error message to Unknown error', () => {
      const runs = [
        {
          run_id: 'r1',
          created_at: '2024-01-01T00:00:00Z',
          events: [
            {
              event: 'RunError',
              created_at: '2024-01-01T00:00:01Z',
            },
          ],
        },
      ]
      const result = transformSessionRuns(runs)
      const errorMsg = result.find((m) => m.metadata?.isError)
      expect(errorMsg.content).toBe('Unknown error')
    })

    it('handles TeamRunError event to skip content', () => {
      const runs = [
        {
          run_id: 'r1',
          content: 'Should not appear',
          created_at: '2024-01-01T00:00:00Z',
          events: [{ event: 'TeamRunError', content: 'Team error' }],
        },
      ]
      const result = transformSessionRuns(runs)
      expect(result.find((m) => m.id === 'assistant_r1')).toBeUndefined()
    })

    it('handles team_run_error snake_case event to skip content', () => {
      const runs = [
        {
          run_id: 'r1',
          content: 'Should not appear',
          created_at: '2024-01-01T00:00:00Z',
          events: [{ event: 'team_run_error', content: 'Team error' }],
        },
      ]
      const result = transformSessionRuns(runs)
      expect(result.find((m) => m.id === 'assistant_r1')).toBeUndefined()
    })

    it('includes session_id in user message metadata from session_state', () => {
      const runs = [
        {
          run_id: 'r1',
          run_input: 'Hi',
          created_at: '2024-01-01T00:00:00Z',
          session_state: { current_session_id: 'sess-42' },
        },
      ]
      const result = transformSessionRuns(runs)
      const userMsg = result.find((m) => m.role === 'user')
      expect(userMsg.metadata.sessionId).toBe('sess-42')
    })

    it('reorders tool calls before text messages in assistant turn', () => {
      const runs = [
        {
          run_id: 'r1',
          run_input: 'Query',
          content: 'Final response',
          created_at: '2024-01-01T00:00:00Z',
          tools: [
            {
              tool_call_id: 'tc1',
              tool_name: 'search',
              result: 'result',
            },
          ],
        },
      ]
      const result = transformSessionRuns(runs)
      // User message should be first
      expect(result[0].role).toBe('user')
      // After the user message, tool messages should come before text
      const afterUser = result.slice(1)
      const textIdx = afterUser.findIndex((m) => m.type === 'text')
      const toolIdx = afterUser.findIndex((m) => m.type === 'tool_call' || m.type === 'tool_result')
      if (textIdx >= 0 && toolIdx >= 0) {
        expect(toolIdx).toBeLessThan(textIdx)
      }
    })

    it('handles empty parent_run_id string as root run', () => {
      const runs = [
        {
          run_id: 'r1',
          parent_run_id: '',
          run_input: 'Query',
          created_at: '2024-01-01T00:00:00Z',
        },
      ]
      const result = transformSessionRuns(runs)
      expect(result.find((m) => m.role === 'user')).toBeDefined()
    })

    it('handles OpenAI format tool calls with function.name', () => {
      const runs = [
        {
          run_id: 'r1',
          created_at: '2024-01-01T00:00:00Z',
          tools: [
            {
              id: 'tc-openai-1',
              function: { name: 'openai_tool', arguments: { x: 1 } },
              result: 'done',
            },
          ],
        },
      ]
      const result = transformSessionRuns(runs)
      const toolCall = result.find((m) => m.type === 'tool_call')
      expect(toolCall.metadata.toolName).toBe('openai_tool')
      expect(toolCall.metadata.toolArgs).toEqual({ x: 1 })
    })
  })

  // =========================================================================
  // SSE Event Parsing
  // =========================================================================
  describe('parseSSEEvent', () => {
    it('parses JSON string event', () => {
      const result = parseSSEEvent(
        JSON.stringify({
          event: 'RunStarted',
          data: { run_id: 'r1' },
        })
      )
      expect(result).not.toBeNull()
      expect(result.type).toBe('RunStarted')
    })

    it('handles already-parsed object', () => {
      const result = parseSSEEvent({
        event: 'RunCompleted',
        data: { run_id: 'r1' },
      })
      expect(result.type).toBe('RunCompleted')
    })

    it('returns null for invalid JSON', () => {
      const result = parseSSEEvent('not valid json{{{')
      expect(result).toBeNull()
    })

    it('maps snake_case event types to PascalCase', () => {
      const result = parseSSEEvent({ event: 'run_started' })
      expect(result.type).toBe('RunStarted')
    })

    it('maps team snake_case event types', () => {
      const result = parseSSEEvent({ event: 'team_run_completed' })
      expect(result.type).toBe('TeamRunCompleted')
    })

    it('returns CustomEvent for unknown event types', () => {
      const result = parseSSEEvent({ event: 'some_unknown_event' })
      expect(result.type).toBe('CustomEvent')
    })

    it('preserves timestamp from event', () => {
      const result = parseSSEEvent({ event: 'RunStarted', timestamp: 12345 })
      expect(result.timestamp).toBe(12345)
    })

    it('falls back to created_at for timestamp', () => {
      const result = parseSSEEvent({ event: 'RunStarted', created_at: 67890 })
      expect(result.timestamp).toBe(67890)
    })

    it('uses data field from event when present', () => {
      const result = parseSSEEvent({
        event: 'RunContent',
        data: { content: 'streamed text' },
      })
      expect(result.data.content).toBe('streamed text')
    })

    it('uses content as data fallback', () => {
      const result = parseSSEEvent({ event: 'run_content', content: 'text' })
      expect(result.data).toBe('text')
    })

    it('uses event itself as data fallback when no data/content', () => {
      const raw = { event: 'run_started' }
      const result = parseSSEEvent(raw)
      expect(result.data).toBeDefined()
    })

    it('maps tool_call_started correctly', () => {
      const result = parseSSEEvent({ event: 'tool_call_started' })
      expect(result.type).toBe('ToolCallStarted')
    })

    it('maps tool_call_completed correctly', () => {
      const result = parseSSEEvent({ event: 'tool_call_completed' })
      expect(result.type).toBe('ToolCallCompleted')
    })

    it('maps reasoning events correctly', () => {
      expect(parseSSEEvent({ event: 'reasoning_started' }).type).toBe('ReasoningStarted')
      expect(parseSSEEvent({ event: 'reasoning_step' }).type).toBe('ReasoningStep')
      expect(parseSSEEvent({ event: 'reasoning_completed' }).type).toBe('ReasoningCompleted')
    })

    it('maps memory events correctly', () => {
      expect(parseSSEEvent({ event: 'memory_update_started' }).type).toBe('MemoryUpdateStarted')
      expect(parseSSEEvent({ event: 'memory_update_completed' }).type).toBe('MemoryUpdateCompleted')
    })

    it('maps session summary events correctly', () => {
      expect(parseSSEEvent({ event: 'session_summary_started' }).type).toBe('SessionSummaryStarted')
      expect(parseSSEEvent({ event: 'session_summary_completed' }).type).toBe(
        'SessionSummaryCompleted'
      )
    })

    it('maps team tool events correctly', () => {
      expect(parseSSEEvent({ event: 'team_tool_call_started' }).type).toBe('TeamToolCallStarted')
      expect(parseSSEEvent({ event: 'team_tool_call_completed' }).type).toBe(
        'TeamToolCallCompleted'
      )
    })

    it('preserves rawEvent', () => {
      const raw = { event: 'RunStarted', data: {} }
      const result = parseSSEEvent(raw)
      expect(result.rawEvent).toBe(raw)
    })
  })

  // =========================================================================
  // Extract Functions
  // =========================================================================
  describe('extractTextContent', () => {
    it('returns empty string for null/undefined event', () => {
      expect(extractTextContent(null)).toBe('')
      expect(extractTextContent(undefined)).toBe('')
    })

    it('returns empty string when no data', () => {
      expect(extractTextContent({})).toBe('')
      expect(extractTextContent({ data: null })).toBe('')
    })

    it('returns string data directly', () => {
      expect(extractTextContent({ data: 'hello' })).toBe('hello')
    })

    it('extracts content from data object', () => {
      expect(extractTextContent({ data: { content: 'text' } })).toBe('text')
    })

    it('extracts delta from data object', () => {
      expect(extractTextContent({ data: { delta: 'chunk' } })).toBe('chunk')
    })

    it('extracts text from data object', () => {
      expect(extractTextContent({ data: { text: 'word' } })).toBe('word')
    })

    it('extracts chunk from data object', () => {
      expect(extractTextContent({ data: { chunk: 'piece' } })).toBe('piece')
    })

    it('returns empty string when no matching fields', () => {
      expect(extractTextContent({ data: { other: 'val' } })).toBe('')
    })

    it('prefers content over delta/text/chunk', () => {
      expect(extractTextContent({ data: { content: 'a', delta: 'b', text: 'c' } })).toBe('a')
    })
  })

  describe('extractRunMetadata', () => {
    it('returns empty object for null/undefined event', () => {
      expect(extractRunMetadata(null)).toEqual({})
      expect(extractRunMetadata(undefined)).toEqual({})
    })

    it('returns empty object when no data', () => {
      expect(extractRunMetadata({})).toEqual({})
    })

    it('extracts agent run metadata', () => {
      const result = extractRunMetadata({
        type: 'RunStarted',
        data: {
          run_id: 'r1',
          session_id: 's1',
          agent_id: 'a1',
          agent_name: 'Agent1',
          model: 'gpt-4',
          model_provider: 'openai',
          created_at: '2024-01-01',
        },
      })
      expect(result.runId).toBe('r1')
      expect(result.sessionId).toBe('s1')
      expect(result.agentId).toBe('a1')
      expect(result.agentName).toBe('Agent1')
      expect(result.model).toBe('gpt-4')
      expect(result.modelProvider).toBe('openai')
      expect(result.isTeamEvent).toBe(false)
    })

    it('extracts team run metadata', () => {
      const result = extractRunMetadata({
        type: 'TeamRunStarted',
        data: {
          team_id: 't1',
          team_name: 'TeamAlpha',
        },
      })
      expect(result.teamId).toBe('t1')
      expect(result.teamName).toBe('TeamAlpha')
      expect(result.isTeamEvent).toBe(true)
    })

    it('detects team event from type string', () => {
      const result = extractRunMetadata({
        type: 'TeamRunCompleted',
        data: {},
      })
      expect(result.isTeamEvent).toBe(true)
    })

    it('defaults missing fields to null', () => {
      const result = extractRunMetadata({ data: {} })
      expect(result.runId).toBeNull()
      expect(result.sessionId).toBeNull()
      expect(result.agentId).toBeNull()
      expect(result.teamId).toBeNull()
      expect(result.model).toBeNull()
    })
  })

  // =========================================================================
  // isInternalTeamTool
  // =========================================================================
  describe('isInternalTeamTool', () => {
    it('returns false for null/undefined', () => {
      expect(isInternalTeamTool(null)).toBe(false)
      expect(isInternalTeamTool(undefined)).toBe(false)
      expect(isInternalTeamTool('')).toBe(false)
    })

    it('returns true for delegate_task_to_member', () => {
      expect(isInternalTeamTool('delegate_task_to_member')).toBe(true)
    })

    it('returns true for transfer_task_to_member', () => {
      expect(isInternalTeamTool('transfer_task_to_member')).toBe(true)
    })

    it('returns true for get_member_information', () => {
      expect(isInternalTeamTool('get_member_information')).toBe(true)
    })

    it('is case-insensitive', () => {
      expect(isInternalTeamTool('DELEGATE_TASK_TO_MEMBER')).toBe(true)
      expect(isInternalTeamTool('Delegate_Task_To_Member')).toBe(true)
    })

    it('returns false for regular tools', () => {
      expect(isInternalTeamTool('search_docs')).toBe(false)
      expect(isInternalTeamTool('get_weather')).toBe(false)
    })
  })

  // =========================================================================
  // extractToolCallInfo
  // =========================================================================
  describe('extractToolCallInfo', () => {
    it('returns null for null/undefined event', () => {
      expect(extractToolCallInfo(null)).toBeNull()
      expect(extractToolCallInfo(undefined)).toBeNull()
    })

    it('returns null when no data', () => {
      expect(extractToolCallInfo({})).toBeNull()
    })

    it('extracts tool call info from tool field', () => {
      const result = extractToolCallInfo({
        data: {
          tool: {
            tool_call_id: 'tc1',
            tool_name: 'search',
            tool_args: { q: 'test' },
            tool_result: 'found 5',
          },
        },
      })
      expect(result.toolCallId).toBe('tc1')
      expect(result.name).toBe('search')
      expect(result.args).toEqual({ q: 'test' })
      expect(result.result).toBe('found 5')
      expect(result.isTeamInternal).toBe(false)
    })

    it('extracts tool call info from flat data', () => {
      const result = extractToolCallInfo({
        data: {
          id: 'tc2',
          name: 'calculate',
          arguments: { x: 1 },
          output: 'result',
        },
      })
      expect(result.toolCallId).toBe('tc2')
      expect(result.name).toBe('calculate')
      expect(result.args).toEqual({ x: 1 })
      expect(result.result).toBe('result')
    })

    it('flags internal team tools', () => {
      const result = extractToolCallInfo({
        data: {
          tool: { tool_name: 'delegate_task_to_member' },
        },
      })
      expect(result.isTeamInternal).toBe(true)
    })

    it('includes member info when present', () => {
      const result = extractToolCallInfo({
        data: {
          agent_id: 'a1',
          agent_name: 'Agent1',
          name: 'some_tool',
        },
      })
      expect(result.memberId).toBe('a1')
      expect(result.memberName).toBe('Agent1')
    })
  })

  // =========================================================================
  // extractReasoningInfo
  // =========================================================================
  describe('extractReasoningInfo', () => {
    it('returns null for null event', () => {
      expect(extractReasoningInfo(null)).toBeNull()
      expect(extractReasoningInfo(undefined)).toBeNull()
    })

    it('returns null when no data', () => {
      expect(extractReasoningInfo({})).toBeNull()
    })

    it('extracts step info', () => {
      const result = extractReasoningInfo({
        type: 'ReasoningStep',
        data: { step: 'Think about X', step_number: 2 },
      })
      expect(result.step).toBe('Think about X')
      expect(result.stepNumber).toBe(2)
      expect(result.isComplete).toBe(false)
    })

    it('uses content as fallback for step', () => {
      const result = extractReasoningInfo({
        type: 'ReasoningStep',
        data: { content: 'Reasoning content' },
      })
      expect(result.step).toBe('Reasoning content')
    })

    it('uses index as fallback for stepNumber', () => {
      const result = extractReasoningInfo({
        type: 'ReasoningStep',
        data: { index: 3 },
      })
      expect(result.stepNumber).toBe(3)
    })

    it('marks isComplete for ReasoningCompleted', () => {
      const result = extractReasoningInfo({
        type: 'ReasoningCompleted',
        data: { step: 'Done' },
      })
      expect(result.isComplete).toBe(true)
    })

    it('returns empty step when no step/content', () => {
      const result = extractReasoningInfo({
        type: 'ReasoningStep',
        data: {},
      })
      expect(result.step).toBe('')
    })
  })

  // =========================================================================
  // Event type checkers
  // =========================================================================
  describe('isContentEvent', () => {
    it('returns true for RunContent', () => {
      expect(isContentEvent({ type: 'RunContent' })).toBe(true)
    })

    it('returns true for RunIntermediateContent', () => {
      expect(isContentEvent({ type: 'RunIntermediateContent' })).toBe(true)
    })

    it('returns true for TeamRunContent', () => {
      expect(isContentEvent({ type: 'TeamRunContent' })).toBe(true)
    })

    it('returns true for TeamRunIntermediateContent', () => {
      expect(isContentEvent({ type: 'TeamRunIntermediateContent' })).toBe(true)
    })

    it('returns false for non-content events', () => {
      expect(isContentEvent({ type: 'RunCompleted' })).toBe(false)
      expect(isContentEvent({ type: 'ToolCallStarted' })).toBe(false)
    })
  })

  describe('isToolEvent', () => {
    it('returns true for ToolCallStarted', () => {
      expect(isToolEvent({ type: 'ToolCallStarted' })).toBe(true)
    })

    it('returns true for ToolCallCompleted', () => {
      expect(isToolEvent({ type: 'ToolCallCompleted' })).toBe(true)
    })

    it('returns true for TeamToolCallStarted', () => {
      expect(isToolEvent({ type: 'TeamToolCallStarted' })).toBe(true)
    })

    it('returns true for TeamToolCallCompleted', () => {
      expect(isToolEvent({ type: 'TeamToolCallCompleted' })).toBe(true)
    })

    it('returns false for non-tool events', () => {
      expect(isToolEvent({ type: 'RunContent' })).toBe(false)
    })
  })

  describe('isRunEndEvent', () => {
    it('returns true for RunCompleted', () => {
      expect(isRunEndEvent({ type: 'RunCompleted' })).toBe(true)
    })

    it('returns true for RunError', () => {
      expect(isRunEndEvent({ type: 'RunError' })).toBe(true)
    })

    it('returns true for RunCancelled', () => {
      expect(isRunEndEvent({ type: 'RunCancelled' })).toBe(true)
    })

    it('returns true for TeamRunCompleted', () => {
      expect(isRunEndEvent({ type: 'TeamRunCompleted' })).toBe(true)
    })

    it('returns true for TeamRunError', () => {
      expect(isRunEndEvent({ type: 'TeamRunError' })).toBe(true)
    })

    it('returns true for TeamRunCancelled', () => {
      expect(isRunEndEvent({ type: 'TeamRunCancelled' })).toBe(true)
    })

    it('returns false for non-end events', () => {
      expect(isRunEndEvent({ type: 'RunStarted' })).toBe(false)
      expect(isRunEndEvent({ type: 'RunContent' })).toBe(false)
    })
  })

  // =========================================================================
  // getSessionIdFromRuns
  // =========================================================================
  describe('getSessionIdFromRuns', () => {
    it('returns null for null/undefined/empty', () => {
      expect(getSessionIdFromRuns(null)).toBeNull()
      expect(getSessionIdFromRuns(undefined)).toBeNull()
      expect(getSessionIdFromRuns([])).toBeNull()
    })

    it('extracts session_id from session_state', () => {
      const runs = [{ session_state: { current_session_id: 'sess-1' } }]
      expect(getSessionIdFromRuns(runs)).toBe('sess-1')
    })

    it('extracts session_id from RunStarted event', () => {
      const runs = [
        {
          events: [{ event: 'RunStarted', session_id: 'sess-2' }],
        },
      ]
      expect(getSessionIdFromRuns(runs)).toBe('sess-2')
    })

    it('extracts session_id from TeamRunStarted event', () => {
      const runs = [
        {
          events: [{ event: 'TeamRunStarted', session_id: 'sess-3' }],
        },
      ]
      expect(getSessionIdFromRuns(runs)).toBe('sess-3')
    })

    it('returns null when no session_id found', () => {
      const runs = [{ run_id: 'r1', events: [] }]
      expect(getSessionIdFromRuns(runs)).toBeNull()
    })

    it('prefers session_state over events', () => {
      const runs = [
        {
          session_state: { current_session_id: 'from-state' },
          events: [{ event: 'RunStarted', session_id: 'from-event' }],
        },
      ]
      expect(getSessionIdFromRuns(runs)).toBe('from-state')
    })
  })

  describe('toolQuestion', () => {
    // PR 246 review: every message list and session load asks this, so a bad description must not throw.
    it('treats an _mcp_answer description that is not JSON as no tool question', () => {
      const requirement = {
        tool_execution: {
          requires_user_input: true,
          user_input_schema: [{ name: '_mcp_answer', description: 'not json' }],
        },
      }
      expect(toolQuestion(requirement)).toBeNull()
      expect(requirementKind(requirement)).toBe('input')
    })
  })
})
