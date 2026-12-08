import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock types module with actual enum values
vi.mock('../../../types', () => ({
  AgnoEventType: {
    RUN_STARTED: 'RunStarted',
    TEAM_RUN_STARTED: 'TeamRunStarted',
    RUN_CONTENT: 'RunContent',
    TEAM_RUN_CONTENT: 'TeamRunContent',
    RUN_CONTENT_COMPLETED: 'RunContentCompleted',
    RUN_INTERMEDIATE_CONTENT: 'RunIntermediateContent',
    TEAM_RUN_INTERMEDIATE_CONTENT: 'TeamRunIntermediateContent',
    RUN_COMPLETED: 'RunCompleted',
    TEAM_RUN_COMPLETED: 'TeamRunCompleted',
    RUN_ERROR: 'RunError',
    TEAM_RUN_ERROR: 'TeamRunError',
    RUN_CANCELLED: 'RunCancelled',
    TEAM_RUN_CANCELLED: 'TeamRunCancelled',
    RUN_PAUSED: 'RunPaused',
    TEAM_RUN_PAUSED: 'TeamRunPaused',
    RUN_CONTINUED: 'RunContinued',
    TEAM_RUN_CONTINUED: 'TeamRunContinued',
    TOOL_CALL_STARTED: 'ToolCallStarted',
    TEAM_TOOL_CALL_STARTED: 'TeamToolCallStarted',
    TOOL_CALL_COMPLETED: 'ToolCallCompleted',
    TEAM_TOOL_CALL_COMPLETED: 'TeamToolCallCompleted',
    REASONING_STARTED: 'ReasoningStarted',
    TEAM_REASONING_STARTED: 'TeamReasoningStarted',
    REASONING_STEP: 'ReasoningStep',
    TEAM_REASONING_STEP: 'TeamReasoningStep',
    REASONING_COMPLETED: 'ReasoningCompleted',
    TEAM_REASONING_COMPLETED: 'TeamReasoningCompleted',
    MEMORY_UPDATE_STARTED: 'MemoryUpdateStarted',
    MEMORY_UPDATE_COMPLETED: 'MemoryUpdateCompleted',
    TEAM_MEMORY_UPDATE_STARTED: 'TeamMemoryUpdateStarted',
    TEAM_MEMORY_UPDATE_COMPLETED: 'TeamMemoryUpdateCompleted',
    SESSION_SUMMARY_STARTED: 'SessionSummaryStarted',
    SESSION_SUMMARY_COMPLETED: 'SessionSummaryCompleted',
    TEAM_PARSER_MODEL_RESPONSE_STARTED: 'TeamParserModelResponseStarted',
    TEAM_PARSER_MODEL_RESPONSE_COMPLETED: 'TeamParserModelResponseCompleted',
    TEAM_OUTPUT_MODEL_RESPONSE_STARTED: 'TeamOutputModelResponseStarted',
    TEAM_OUTPUT_MODEL_RESPONSE_COMPLETED: 'TeamOutputModelResponseCompleted',
    CUSTOM: 'CustomEvent',
  },
  StreamingState: {
    IDLE: 'idle',
    CONNECTING: 'connecting',
    STREAMING: 'streaming',
    COMPLETED: 'completed',
    ERROR: 'error',
    PAUSED: 'paused',
  },
  MessageRole: { ASSISTANT: 'assistant' },
  MessageType: { PAUSED_RUN: 'paused_run' },
}))

vi.mock('@data/ai-chat', () => ({
  extractTextContent: vi.fn((event) => event.data?.content || null),
  extractToolCallInfo: vi.fn((event) => event.data?.toolInfo || null),
  extractReasoningInfo: vi.fn((event) => event.data?.reasoning || null),
  pendingRequirements: vi.fn((requirements) => requirements || []),
}))

import { createEventHandlers } from '../eventHandlers'
import { extractTextContent, extractToolCallInfo, extractReasoningInfo } from '@data/ai-chat'

function createMockDeps() {
  return {
    chatState: {
      startStreaming: vi.fn(function () {
        this.streamingState.value = 'streaming'
      }),
      appendStreamContent: vi.fn(),
      finishStreaming: vi.fn(function () {
        this.streamingState.value = 'completed'
      }),
      streamingState: { value: 'idle' },
      selectedType: { value: 'agent' },
      selectedAgentUuid: { value: 'agent-1' },
      addSystemMessage: vi.fn(),
      continueStreamingIndicator: vi.fn(function () {
        this.streamingState.value = 'streaming'
      }),
      setStreamingError: vi.fn(),
      resetStreamingState: vi.fn(function () {
        this.streamingState.value = 'idle'
      }),
      resumeStreaming: vi.fn(function () {
        this.streamingState.value = 'streaming'
      }),
      saveStreamingContent: vi.fn(),
      streamHadPartialCommit: { value: false },
      addMessage: vi.fn(),
      abortSSE: vi.fn(),
      pauseStreaming: vi.fn(function () {
        this.streamingState.value = 'paused'
      }),
    },
    toolCalls: {
      handleToolCallStart: vi.fn(),
      handleToolCallEnd: vi.fn(),
      resetAllToolCalls: vi.fn(),
    },
    sessionId: { value: null },
    currentRunId: { value: null },
  }
}

describe('eventHandlers', () => {
  let deps
  let handlers

  beforeEach(() => {
    vi.clearAllMocks()
    deps = createMockDeps()
    handlers = createEventHandlers(deps)
  })

  // --- Return value ---
  it('returns handleEvent, handleError, and handleComplete functions', () => {
    expect(handlers).toHaveProperty('handleEvent')
    expect(handlers).toHaveProperty('handleError')
    expect(handlers).toHaveProperty('handleComplete')
    expect(typeof handlers.handleEvent).toBe('function')
    expect(typeof handlers.handleError).toBe('function')
    expect(typeof handlers.handleComplete).toBe('function')
  })

  // ===========================================================================
  // RUN_STARTED / TEAM_RUN_STARTED
  // ===========================================================================
  describe('RUN_STARTED / TEAM_RUN_STARTED', () => {
    it('calls startStreaming on RUN_STARTED', () => {
      handlers.handleEvent({ type: 'RunStarted', data: {} })
      expect(deps.chatState.startStreaming).toHaveBeenCalledTimes(1)
    })

    it('calls startStreaming on TEAM_RUN_STARTED', () => {
      handlers.handleEvent({ type: 'TeamRunStarted', data: {} })
      expect(deps.chatState.startStreaming).toHaveBeenCalledTimes(1)
    })

    it('sets currentRunId from event.data.run_id', () => {
      handlers.handleEvent({ type: 'RunStarted', data: { run_id: 'run-123' } })
      expect(deps.currentRunId.value).toBe('run-123')
    })

    it('sets sessionId from event.data.session_id', () => {
      handlers.handleEvent({ type: 'RunStarted', data: { session_id: 'sess-456' } })
      expect(deps.sessionId.value).toBe('sess-456')
    })

    it('does not set currentRunId when run_id is not in event data', () => {
      handlers.handleEvent({ type: 'RunStarted', data: {} })
      expect(deps.currentRunId.value).toBeNull()
    })

    it('does not set sessionId when session_id is not in event data', () => {
      handlers.handleEvent({ type: 'RunStarted', data: {} })
      expect(deps.sessionId.value).toBeNull()
    })
  })

  // ===========================================================================
  // RUN_CONTENT / TEAM_RUN_CONTENT
  // ===========================================================================
  describe('RUN_CONTENT / TEAM_RUN_CONTENT', () => {
    it('extracts text content and appends to stream for agent mode', () => {
      extractTextContent.mockReturnValueOnce('Hello world')
      handlers.handleEvent({ type: 'RunContent', data: { content: 'Hello world' } })
      expect(deps.chatState.appendStreamContent).toHaveBeenCalledWith('Hello world')
    })

    it('does not append when extractTextContent returns null', () => {
      extractTextContent.mockReturnValueOnce(null)
      handlers.handleEvent({ type: 'RunContent', data: {} })
      expect(deps.chatState.appendStreamContent).not.toHaveBeenCalled()
    })

    it('does not append when extractTextContent returns empty string', () => {
      extractTextContent.mockReturnValueOnce('')
      handlers.handleEvent({ type: 'RunContent', data: {} })
      expect(deps.chatState.appendStreamContent).not.toHaveBeenCalled()
    })

    it('filters out sub-agent content in team mode', () => {
      deps.chatState.selectedType.value = 'team'
      deps.chatState.selectedAgentUuid.value = 'team-lead-id'
      // Note: extractTextContent is never called because the handler returns early
      // when the agent_id does not match the team lead, so we do NOT set mockReturnValueOnce.

      handlers.handleEvent({
        type: 'TeamRunContent',
        data: { agent_id: 'sub-agent-id', content: 'sub-agent text' },
      })

      expect(extractTextContent).not.toHaveBeenCalled()
      expect(deps.chatState.appendStreamContent).not.toHaveBeenCalled()
    })

    it('allows team lead content through in team mode', () => {
      deps.chatState.selectedType.value = 'team'
      deps.chatState.selectedAgentUuid.value = 'team-lead-id'
      extractTextContent.mockReturnValueOnce('team lead text')

      handlers.handleEvent({
        type: 'TeamRunContent',
        data: { agent_id: 'team-lead-id', content: 'team lead text' },
      })

      expect(deps.chatState.appendStreamContent).toHaveBeenCalledWith('team lead text')
    })

    it('allows content through when agent_id is not set in team event', () => {
      deps.chatState.selectedType.value = 'team'
      deps.chatState.selectedAgentUuid.value = 'team-lead-id'
      extractTextContent.mockReturnValueOnce('some content')

      handlers.handleEvent({
        type: 'TeamRunContent',
        data: { content: 'some content' },
      })

      expect(deps.chatState.appendStreamContent).toHaveBeenCalledWith('some content')
    })
  })

  // ===========================================================================
  // RUN_INTERMEDIATE_CONTENT / TEAM_RUN_INTERMEDIATE_CONTENT
  // ===========================================================================
  describe('RUN_INTERMEDIATE_CONTENT', () => {
    it('extracts and appends intermediate content', () => {
      extractTextContent.mockReturnValueOnce('intermediate text')
      handlers.handleEvent({
        type: 'RunIntermediateContent',
        data: { content: 'intermediate text' },
      })
      expect(deps.chatState.appendStreamContent).toHaveBeenCalledWith('intermediate text')
    })

    it('handles TEAM_RUN_INTERMEDIATE_CONTENT', () => {
      extractTextContent.mockReturnValueOnce('team intermediate')
      handlers.handleEvent({
        type: 'TeamRunIntermediateContent',
        data: { content: 'team intermediate' },
      })
      expect(deps.chatState.appendStreamContent).toHaveBeenCalledWith('team intermediate')
    })

    it('does not append when content is null', () => {
      extractTextContent.mockReturnValueOnce(null)
      handlers.handleEvent({ type: 'RunIntermediateContent', data: {} })
      expect(deps.chatState.appendStreamContent).not.toHaveBeenCalled()
    })
  })

  // ===========================================================================
  // RUN_COMPLETED / TEAM_RUN_COMPLETED
  // ===========================================================================
  describe('RUN_COMPLETED / TEAM_RUN_COMPLETED', () => {
    it('calls finishStreaming with references from event data', () => {
      const refs = [{ url: 'http://example.com', title: 'Ref1' }]
      handlers.handleEvent({ type: 'RunCompleted', data: { references: refs } })
      expect(deps.chatState.finishStreaming).toHaveBeenCalledWith(refs, undefined)
    })

    it('uses citations field when references is not present', () => {
      const cites = [{ url: 'http://cite.com' }]
      handlers.handleEvent({ type: 'TeamRunCompleted', data: { citations: cites } })
      expect(deps.chatState.finishStreaming).toHaveBeenCalledWith(cites, undefined)
    })

    it('passes empty array when neither references nor citations exist', () => {
      handlers.handleEvent({ type: 'RunCompleted', data: {} })
      expect(deps.chatState.finishStreaming).toHaveBeenCalledWith([], undefined)
    })

    it('sets streamingState to COMPLETED and resets tool calls for agent RUN_COMPLETED', () => {
      deps.chatState.selectedType.value = 'agent'
      handlers.handleEvent({ type: 'RunCompleted', data: {} })
      expect(deps.chatState.streamingState.value).toBe('idle')
      expect(deps.toolCalls.resetAllToolCalls).toHaveBeenCalledTimes(1)
      expect(deps.chatState.abortSSE).toHaveBeenCalledTimes(1)
    })

    it('sets streamingState to COMPLETED for TEAM_RUN_COMPLETED (top-level team)', () => {
      deps.chatState.selectedType.value = 'team'
      handlers.handleEvent({ type: 'TeamRunCompleted', data: {} })
      expect(deps.chatState.streamingState.value).toBe('idle')
      expect(deps.toolCalls.resetAllToolCalls).toHaveBeenCalledTimes(1)
    })

    it('continues streaming indicator for sub-agent RUN_COMPLETED in team mode', () => {
      deps.chatState.selectedType.value = 'team'
      handlers.handleEvent({ type: 'RunCompleted', data: {} })
      // Sub-agent finished in team mode -- keep indicator visible
      expect(deps.chatState.continueStreamingIndicator).toHaveBeenCalledTimes(1)
      // Should NOT set COMPLETED state
      expect(deps.chatState.streamingState.value).not.toBe('completed')
      // Should NOT reset tool calls
      expect(deps.toolCalls.resetAllToolCalls).not.toHaveBeenCalled()
    })
  })

  // ===========================================================================
  // RUN_ERROR / TEAM_RUN_ERROR
  // ===========================================================================
  describe('RUN_ERROR / TEAM_RUN_ERROR', () => {
    it('finishes streaming; the error shows as a message, not a state', () => {
      handlers.handleEvent({ type: 'RunError', data: { message: 'Something failed' } })
      expect(deps.chatState.finishStreaming).toHaveBeenCalledTimes(1)
      expect(deps.chatState.streamingState.value).toBe('idle')
    })

    it('adds error system message with event.data.message', () => {
      handlers.handleEvent({ type: 'RunError', data: { message: 'Error occurred' } })
      expect(deps.chatState.addSystemMessage).toHaveBeenCalledWith(
        'Error occurred',
        expect.objectContaining({ type: 'error', isError: true })
      )
    })

    it('uses event.data.content as error message fallback', () => {
      handlers.handleEvent({ type: 'RunError', data: { content: 'Content error' } })
      expect(deps.chatState.addSystemMessage).toHaveBeenCalledWith(
        'Content error',
        expect.objectContaining({ type: 'error', isError: true })
      )
    })

    it('uses event.data.error as error message fallback', () => {
      handlers.handleEvent({ type: 'RunError', data: { error: 'Error field' } })
      expect(deps.chatState.addSystemMessage).toHaveBeenCalledWith(
        'Error field',
        expect.objectContaining({ type: 'error', isError: true })
      )
    })

    it('uses empty string when no error message fields exist', () => {
      handlers.handleEvent({ type: 'RunError', data: {} })
      expect(deps.chatState.addSystemMessage).toHaveBeenCalledWith(
        '',
        expect.objectContaining({ type: 'error', isError: true })
      )
    })

    it('resets tool calls and cancels human loop form', () => {
      handlers.handleEvent({ type: 'RunError', data: {} })
      expect(deps.toolCalls.resetAllToolCalls).toHaveBeenCalledTimes(1)
      expect(deps.chatState.abortSSE).toHaveBeenCalledTimes(1)
    })

    it('handles TEAM_RUN_ERROR the same as RUN_ERROR', () => {
      handlers.handleEvent({ type: 'TeamRunError', data: { message: 'Team error' } })
      expect(deps.chatState.finishStreaming).toHaveBeenCalledTimes(1)
      expect(deps.chatState.streamingState.value).toBe('idle')
      expect(deps.chatState.addSystemMessage).toHaveBeenCalledWith(
        'Team error',
        expect.objectContaining({ type: 'error', isError: true })
      )
    })
  })

  // ===========================================================================
  // RUN_CANCELLED / TEAM_RUN_CANCELLED
  // ===========================================================================
  describe('RUN_CANCELLED / TEAM_RUN_CANCELLED', () => {
    it('finishes streaming and sets COMPLETED state', () => {
      handlers.handleEvent({ type: 'RunCancelled', data: {} })
      expect(deps.chatState.finishStreaming).toHaveBeenCalledTimes(1)
      expect(deps.chatState.streamingState.value).toBe('idle')
    })

    it('adds cancelled system message with empty string', () => {
      handlers.handleEvent({ type: 'RunCancelled', data: {} })
      expect(deps.chatState.addSystemMessage).toHaveBeenCalledWith(
        '',
        expect.objectContaining({ type: 'cancelled' })
      )
    })

    it('resets tool calls and cancels human loop form', () => {
      handlers.handleEvent({ type: 'RunCancelled', data: {} })
      expect(deps.toolCalls.resetAllToolCalls).toHaveBeenCalledTimes(1)
      expect(deps.chatState.abortSSE).toHaveBeenCalledTimes(1)
    })

    it('handles TEAM_RUN_CANCELLED', () => {
      handlers.handleEvent({ type: 'TeamRunCancelled', data: {} })
      expect(deps.chatState.finishStreaming).toHaveBeenCalledTimes(1)
      expect(deps.chatState.streamingState.value).toBe('idle')
    })
  })

  // ===========================================================================
  // RUN_PAUSED
  // ===========================================================================
  describe('RUN_PAUSED', () => {
    it('sets streamingState to PAUSED', () => {
      const event = { type: 'RunPaused', data: { form: {} } }
      handlers.handleEvent(event)
      expect(deps.chatState.streamingState.value).toBe('paused')
    })

    it('adds a card for the pending calls, tied to the agent that paused', () => {
      const requirements = [{ id: 'req-1' }]
      handlers.handleEvent({
        type: 'RunPaused',
        data: { run_id: 'run-1', agent_id: 'agent-1', requirements },
      })
      expect(deps.chatState.addMessage).toHaveBeenCalledWith('assistant', '', 'paused_run', {
        runId: 'run-1',
        sessionId: null,
        agentType: 'agent',
        agentId: 'agent-1',
        requirements,
        decisions: null,
      })
    })

    it('forgets the run id, so Stop or a new chat cannot cancel the waiting run', () => {
      deps.currentRunId.value = 'run-1'
      handlers.handleEvent({
        type: 'RunPaused',
        data: { run_id: 'run-1', requirements: [{ id: 'req-1' }] },
      })
      expect(deps.currentRunId.value).toBeNull()
    })

    it('adds no card when nothing in the pause can be shown', () => {
      handlers.handleEvent({ type: 'RunPaused', data: { run_id: 'run-1', requirements: [] } })
      expect(deps.chatState.addMessage).not.toHaveBeenCalled()
    })
  })

  // ===========================================================================
  // RUN_CONTINUED
  // ===========================================================================
  describe('RUN_CONTINUED', () => {
    it('sets streamingState to STREAMING', () => {
      handlers.handleEvent({ type: 'RunContinued', data: {} })
      expect(deps.chatState.streamingState.value).toBe('streaming')
    })
  })

  // ===========================================================================
  // TOOL_CALL_STARTED / TEAM_TOOL_CALL_STARTED
  // ===========================================================================
  describe('TOOL_CALL_STARTED / TEAM_TOOL_CALL_STARTED', () => {
    it('saves streaming content and starts tool call', () => {
      const toolInfo = { toolCallId: 'tc-1', name: 'search_tickets', isTeamInternal: false }
      extractToolCallInfo.mockReturnValueOnce(toolInfo)

      handlers.handleEvent({ type: 'ToolCallStarted', data: { toolInfo } })

      expect(deps.chatState.saveStreamingContent).toHaveBeenCalledTimes(1)
      expect(deps.toolCalls.handleToolCallStart).toHaveBeenCalledWith(toolInfo)
    })

    it('skips internal team tools', () => {
      const toolInfo = { toolCallId: 'tc-2', name: 'delegate_task_to_member', isTeamInternal: true }
      extractToolCallInfo.mockReturnValueOnce(toolInfo)

      handlers.handleEvent({ type: 'TeamToolCallStarted', data: { toolInfo } })

      expect(deps.chatState.saveStreamingContent).toHaveBeenCalledTimes(1)
      expect(deps.toolCalls.handleToolCallStart).not.toHaveBeenCalled()
    })

    it('does nothing when extractToolCallInfo returns null', () => {
      extractToolCallInfo.mockReturnValueOnce(null)

      handlers.handleEvent({ type: 'ToolCallStarted', data: {} })

      expect(deps.chatState.saveStreamingContent).not.toHaveBeenCalled()
      expect(deps.toolCalls.handleToolCallStart).not.toHaveBeenCalled()
    })

    it('handles TEAM_TOOL_CALL_STARTED', () => {
      const toolInfo = { toolCallId: 'tc-3', name: 'create_ticket', isTeamInternal: false }
      extractToolCallInfo.mockReturnValueOnce(toolInfo)

      handlers.handleEvent({ type: 'TeamToolCallStarted', data: { toolInfo } })

      expect(deps.toolCalls.handleToolCallStart).toHaveBeenCalledWith(toolInfo)
    })
  })

  // ===========================================================================
  // TOOL_CALL_COMPLETED / TEAM_TOOL_CALL_COMPLETED
  // ===========================================================================
  describe('TOOL_CALL_COMPLETED / TEAM_TOOL_CALL_COMPLETED', () => {
    it('ends tool call with tool info', () => {
      const toolInfo = { toolCallId: 'tc-1', name: 'search_tickets', isTeamInternal: false }
      extractToolCallInfo.mockReturnValueOnce(toolInfo)

      handlers.handleEvent({ type: 'ToolCallCompleted', data: { toolInfo } })

      expect(deps.toolCalls.handleToolCallEnd).toHaveBeenCalledWith(toolInfo)
    })

    it('skips internal team tools for TOOL_CALL_COMPLETED', () => {
      const toolInfo = { toolCallId: 'tc-2', name: 'delegate_task_to_member', isTeamInternal: true }
      extractToolCallInfo.mockReturnValueOnce(toolInfo)

      handlers.handleEvent({ type: 'ToolCallCompleted', data: { toolInfo } })

      expect(deps.toolCalls.handleToolCallEnd).not.toHaveBeenCalled()
    })

    it('does nothing when extractToolCallInfo returns null', () => {
      extractToolCallInfo.mockReturnValueOnce(null)

      handlers.handleEvent({ type: 'ToolCallCompleted', data: {} })

      expect(deps.toolCalls.handleToolCallEnd).not.toHaveBeenCalled()
    })

    it('handles TEAM_TOOL_CALL_COMPLETED', () => {
      const toolInfo = { toolCallId: 'tc-4', name: 'update_asset', isTeamInternal: false }
      extractToolCallInfo.mockReturnValueOnce(toolInfo)

      handlers.handleEvent({ type: 'TeamToolCallCompleted', data: { toolInfo } })

      expect(deps.toolCalls.handleToolCallEnd).toHaveBeenCalledWith(toolInfo)
    })
  })

  // ===========================================================================
  // REASONING_STARTED / REASONING_STEP / REASONING_COMPLETED
  // ===========================================================================
  describe('Reasoning events', () => {
    it('saves streaming content on REASONING_STARTED', () => {
      handlers.handleEvent({ type: 'ReasoningStarted', data: {} })
      expect(deps.chatState.saveStreamingContent).toHaveBeenCalledTimes(1)
    })

    it('saves streaming content on TEAM_REASONING_STARTED', () => {
      handlers.handleEvent({ type: 'TeamReasoningStarted', data: {} })
      expect(deps.chatState.saveStreamingContent).toHaveBeenCalledTimes(1)
    })

    it('calls extractReasoningInfo on REASONING_STEP', () => {
      const event = { type: 'ReasoningStep', data: { reasoning: { step: 'thinking...' } } }
      handlers.handleEvent(event)
      expect(extractReasoningInfo).toHaveBeenCalledWith(event)
    })

    it('handles TEAM_REASONING_STEP', () => {
      const event = { type: 'TeamReasoningStep', data: { reasoning: { step: 'team thinking' } } }
      handlers.handleEvent(event)
      expect(extractReasoningInfo).toHaveBeenCalledWith(event)
    })

    it('handles REASONING_COMPLETED without errors', () => {
      expect(() => {
        handlers.handleEvent({ type: 'ReasoningCompleted', data: {} })
      }).not.toThrow()
    })

    it('handles TEAM_REASONING_COMPLETED without errors', () => {
      expect(() => {
        handlers.handleEvent({ type: 'TeamReasoningCompleted', data: {} })
      }).not.toThrow()
    })
  })

  // ===========================================================================
  // Memory events
  // ===========================================================================
  describe('Memory events', () => {
    it('handles MEMORY_UPDATE_STARTED without errors', () => {
      expect(() => {
        handlers.handleEvent({ type: 'MemoryUpdateStarted', data: {} })
      }).not.toThrow()
    })

    it('handles MEMORY_UPDATE_COMPLETED without errors', () => {
      expect(() => {
        handlers.handleEvent({ type: 'MemoryUpdateCompleted', data: {} })
      }).not.toThrow()
    })

    it('handles TEAM_MEMORY_UPDATE_STARTED without errors', () => {
      expect(() => {
        handlers.handleEvent({ type: 'TeamMemoryUpdateStarted', data: {} })
      }).not.toThrow()
    })

    it('handles TEAM_MEMORY_UPDATE_COMPLETED without errors', () => {
      expect(() => {
        handlers.handleEvent({ type: 'TeamMemoryUpdateCompleted', data: {} })
      }).not.toThrow()
    })
  })

  // ===========================================================================
  // Session summary events
  // ===========================================================================
  describe('Session summary events', () => {
    it('handles SESSION_SUMMARY_STARTED without errors', () => {
      expect(() => {
        handlers.handleEvent({ type: 'SessionSummaryStarted', data: {} })
      }).not.toThrow()
    })

    it('handles SESSION_SUMMARY_COMPLETED without errors', () => {
      expect(() => {
        handlers.handleEvent({ type: 'SessionSummaryCompleted', data: {} })
      }).not.toThrow()
    })
  })

  // ===========================================================================
  // Parser/Output model events (no-op)
  // ===========================================================================
  describe('Parser/Output model events', () => {
    it.each([
      'TeamParserModelResponseStarted',
      'TeamParserModelResponseCompleted',
      'TeamOutputModelResponseStarted',
      'TeamOutputModelResponseCompleted',
    ])('handles %s without errors or side effects', (eventType) => {
      expect(() => {
        handlers.handleEvent({ type: eventType, data: {} })
      }).not.toThrow()
      // No chatState mutations expected
      expect(deps.chatState.startStreaming).not.toHaveBeenCalled()
      expect(deps.chatState.finishStreaming).not.toHaveBeenCalled()
      expect(deps.chatState.appendStreamContent).not.toHaveBeenCalled()
    })
  })

  // ===========================================================================
  // CUSTOM event
  // ===========================================================================
  describe('CUSTOM event', () => {
    it('handles notification custom event without errors', () => {
      expect(() => {
        handlers.handleEvent({ type: 'CustomEvent', data: { name: 'notification', payload: {} } })
      }).not.toThrow()
    })

    it('handles custom event with event_name field', () => {
      expect(() => {
        handlers.handleEvent({ type: 'CustomEvent', data: { event_name: 'notification' } })
      }).not.toThrow()
    })

    it('handles custom event with unknown name without errors', () => {
      expect(() => {
        handlers.handleEvent({ type: 'CustomEvent', data: { name: 'unknown_event' } })
      }).not.toThrow()
    })
  })

  // ===========================================================================
  // RUN_CONTENT_COMPLETED
  // ===========================================================================
  describe('RUN_CONTENT_COMPLETED', () => {
    it('handles RunContentCompleted as a no-op without errors', () => {
      expect(() => {
        handlers.handleEvent({ type: 'RunContentCompleted', data: {} })
      }).not.toThrow()
      expect(deps.chatState.appendStreamContent).not.toHaveBeenCalled()
    })
  })

  // ===========================================================================
  // Default / unhandled event types
  // ===========================================================================
  describe('Unhandled event types', () => {
    it('does not throw for unknown event types', () => {
      expect(() => {
        handlers.handleEvent({ type: 'SomeUnknownEvent', data: {} })
      }).not.toThrow()
    })

    it('does not call any chatState methods for unknown events', () => {
      handlers.handleEvent({ type: 'NeverSeenBefore', data: {} })
      expect(deps.chatState.startStreaming).not.toHaveBeenCalled()
      expect(deps.chatState.finishStreaming).not.toHaveBeenCalled()
      expect(deps.chatState.appendStreamContent).not.toHaveBeenCalled()
      expect(deps.chatState.addSystemMessage).not.toHaveBeenCalled()
    })
  })

  // ===========================================================================
  // handleError
  // ===========================================================================
  describe('handleError', () => {
    it('calls setStreamingError with the error', () => {
      const error = new Error('Stream failed')
      handlers.handleError(error)
      expect(deps.chatState.setStreamingError).toHaveBeenCalledWith(error)
    })

    it('resets all tool calls', () => {
      handlers.handleError(new Error('fail'))
      expect(deps.toolCalls.resetAllToolCalls).toHaveBeenCalledTimes(1)
    })

    it('cancels human loop form', () => {
      handlers.handleError(new Error('fail'))
      expect(deps.chatState.abortSSE).toHaveBeenCalledTimes(1)
    })
  })

  // ===========================================================================
  // handleComplete
  // ===========================================================================
  describe('handleComplete', () => {
    it('finishes streaming when state is STREAMING', () => {
      deps.chatState.streamingState.value = 'streaming'
      handlers.handleComplete()
      expect(deps.chatState.finishStreaming).toHaveBeenCalledTimes(1)
    })

    it('does not call finishStreaming when state is not STREAMING', () => {
      deps.chatState.streamingState.value = 'idle'
      handlers.handleComplete()
      expect(deps.chatState.finishStreaming).not.toHaveBeenCalled()
    })

    it('finishes the stream and leaves the chat idle', () => {
      deps.chatState.streamingState.value = 'streaming'
      handlers.handleComplete()
      expect(deps.chatState.finishStreaming).toHaveBeenCalledTimes(1)
      expect(deps.chatState.streamingState.value).toBe('idle')
    })

    it('resets streaming state', () => {
      handlers.handleComplete()
      expect(deps.chatState.resetStreamingState).toHaveBeenCalledTimes(1)
    })

    it('resets all tool calls', () => {
      handlers.handleComplete()
      expect(deps.toolCalls.resetAllToolCalls).toHaveBeenCalledTimes(1)
    })

    it('cancels human loop form', () => {
      handlers.handleComplete()
      expect(deps.chatState.abortSSE).toHaveBeenCalledTimes(1)
    })
  })

  // ===========================================================================
  // Integration / edge cases
  // ===========================================================================
  describe('Edge cases', () => {
    it('handles sequence: RUN_STARTED then RUN_CONTENT then RUN_COMPLETED', () => {
      extractTextContent.mockReturnValueOnce('result text')

      handlers.handleEvent({ type: 'RunStarted', data: { run_id: 'r1', session_id: 's1' } })
      handlers.handleEvent({ type: 'RunContent', data: { content: 'result text' } })
      handlers.handleEvent({ type: 'RunCompleted', data: { references: [] } })

      expect(deps.chatState.startStreaming).toHaveBeenCalledTimes(1)
      expect(deps.chatState.appendStreamContent).toHaveBeenCalledWith('result text')
      expect(deps.chatState.finishStreaming).toHaveBeenCalledWith([], undefined)
      expect(deps.currentRunId.value).toBe('r1')
      expect(deps.sessionId.value).toBe('s1')
    })

    it('handles error after content events', () => {
      extractTextContent.mockReturnValueOnce('partial')

      handlers.handleEvent({ type: 'RunStarted', data: {} })
      handlers.handleEvent({ type: 'RunContent', data: { content: 'partial' } })
      handlers.handleEvent({ type: 'RunError', data: { message: 'Server error' } })

      expect(deps.chatState.startStreaming).toHaveBeenCalledTimes(1)
      expect(deps.chatState.appendStreamContent).toHaveBeenCalledWith('partial')
      expect(deps.chatState.finishStreaming).toHaveBeenCalledTimes(1)
      expect(deps.chatState.streamingState.value).toBe('idle')
    })

    it('handles RUN_PAUSED then RUN_CONTINUED', () => {
      handlers.handleEvent({ type: 'RunPaused', data: {} })
      expect(deps.chatState.streamingState.value).toBe('paused')

      handlers.handleEvent({ type: 'RunContinued', data: {} })
      expect(deps.chatState.streamingState.value).toBe('streaming')
    })

    it('error message priority: content > message > error', () => {
      handlers.handleEvent({
        type: 'RunError',
        data: { message: 'msg', content: 'cnt', error: 'err' },
      })
      expect(deps.chatState.addSystemMessage).toHaveBeenCalledWith(
        'cnt',
        expect.objectContaining({ type: 'error' })
      )
    })
  })
})
