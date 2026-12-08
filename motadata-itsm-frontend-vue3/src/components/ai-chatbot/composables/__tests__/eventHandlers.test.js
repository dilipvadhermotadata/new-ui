import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('moment', () => ({
  default: () => ({ valueOf: () => 1000 }),
}))

vi.mock('../useAiPanelMode', () => ({
  useAiPanelMode: () => ({
    isPanelMode: { value: false },
    isOpen: { value: false },
    setIsPanelMode: vi.fn(),
    setIsOpen: vi.fn(),
  }),
}))

vi.mock('@data/ai-chat', () => ({
  extractTextContent: vi.fn((event) => event.data?.content || ''),
  extractToolCallInfo: vi.fn((event) => event.data?.toolInfo || null),
  extractReasoningInfo: vi.fn((event) => event.data?.reasoning || null),
  pendingRequirements: vi.fn((requirements) => requirements || []),
}))

import { createEventHandlers } from '../actions/eventHandlers'
import { createAiChatState } from '../useAiChatState'
import { useToolCalls } from '../useToolCalls'
import { AgnoEventType, MessageType, StreamingState } from '../../types'
import { ref } from 'vue'

describe('eventHandlers', () => {
  let chatState, toolCalls, sessionId, currentRunId, handlers

  beforeEach(() => {
    vi.clearAllMocks()
    chatState = createAiChatState()
    toolCalls = useToolCalls(chatState)
    sessionId = ref(null)
    currentRunId = ref(null)
    handlers = createEventHandlers({ chatState, toolCalls, sessionId, currentRunId })
  })

  it('returns handleEvent, handleError, handleComplete', () => {
    expect(typeof handlers.handleEvent).toBe('function')
    expect(typeof handlers.handleError).toBe('function')
    expect(typeof handlers.handleComplete).toBe('function')
  })

  describe('handleEvent - RunStarted', () => {
    it('starts streaming on RunStarted', () => {
      handlers.handleEvent({
        type: AgnoEventType.RUN_STARTED,
        data: { run_id: 'r1', session_id: 's1' },
      })
      expect(currentRunId.value).toBe('r1')
      expect(sessionId.value).toBe('s1')
    })

    it('starts streaming on TeamRunStarted', () => {
      handlers.handleEvent({ type: AgnoEventType.TEAM_RUN_STARTED, data: { run_id: 'r2' } })
      expect(currentRunId.value).toBe('r2')
    })
  })

  describe('handleEvent - RunContent', () => {
    it('appends content on RunContent', () => {
      handlers.handleEvent({ type: AgnoEventType.RUN_STARTED, data: {} })
      handlers.handleEvent({ type: AgnoEventType.RUN_CONTENT, data: { content: 'hello' } })
      expect(chatState.currentStreamingMessage.value.content).toContain('hello')
    })

    it('appends content on RunIntermediateContent', () => {
      handlers.handleEvent({ type: AgnoEventType.RUN_STARTED, data: {} })
      handlers.handleEvent({
        type: AgnoEventType.RUN_INTERMEDIATE_CONTENT,
        data: { content: 'inter' },
      })
      expect(chatState.currentStreamingMessage.value.content).toContain('inter')
    })
  })

  describe('handleEvent - RunCompleted', () => {
    it('finishes streaming and commits message on RunCompleted', () => {
      handlers.handleEvent({ type: AgnoEventType.RUN_STARTED, data: {} })
      handlers.handleEvent({ type: AgnoEventType.RUN_CONTENT, data: { content: 'response' } })
      handlers.handleEvent({
        type: AgnoEventType.RUN_COMPLETED,
        data: { references: [{ url: 'http://test.com' }] },
      })
      // Verify the response was committed as a message
      const msgs = chatState.messages.value.filter((m) => m.content === 'response')
      expect(msgs.length).toBe(1)
    })

    it('finishes streaming on TeamRunCompleted', () => {
      handlers.handleEvent({ type: AgnoEventType.TEAM_RUN_STARTED, data: {} })
      handlers.handleEvent({
        type: AgnoEventType.TEAM_RUN_CONTENT,
        data: { content: 'team response' },
      })
      handlers.handleEvent({ type: AgnoEventType.TEAM_RUN_COMPLETED, data: {} })
      // After completion, messages should contain the team response
      const msgs = chatState.messages.value.filter((m) => m.content === 'team response')
      expect(msgs.length).toBe(1)
    })
  })

  describe('handleEvent - RunError', () => {
    it('handles RunError and resets tool calls', () => {
      const spy = vi.spyOn(toolCalls, 'resetAllToolCalls')
      handlers.handleEvent({ type: AgnoEventType.RUN_STARTED, data: {} })
      handlers.handleEvent({
        type: AgnoEventType.RUN_ERROR,
        data: { message: 'Something went wrong' },
      })
      expect(spy).toHaveBeenCalled()
      // cancelForm resets streaming state to IDLE after setting ERROR
      expect(chatState.streamingState.value).toBe(StreamingState.IDLE)
    })

    it('handles TeamRunError', () => {
      handlers.handleEvent({ type: AgnoEventType.RUN_STARTED, data: {} })
      handlers.handleEvent({ type: AgnoEventType.TEAM_RUN_ERROR, data: { error: 'fail' } })
      // cancelForm resets streaming state to IDLE
      expect(chatState.streamingState.value).toBe(StreamingState.IDLE)
    })
  })

  describe('handleEvent - RunCancelled', () => {
    it('handles RunCancelled and resets', () => {
      const spy = vi.spyOn(toolCalls, 'resetAllToolCalls')
      handlers.handleEvent({ type: AgnoEventType.RUN_STARTED, data: {} })
      handlers.handleEvent({ type: AgnoEventType.RUN_CANCELLED, data: {} })
      expect(spy).toHaveBeenCalled()
      // cancelForm resets streaming state to IDLE
      expect(chatState.streamingState.value).toBe(StreamingState.IDLE)
    })
  })

  describe('handleEvent - RunPaused/RunContinued', () => {
    it('sets paused state on RunPaused', () => {
      handlers.handleEvent({ type: AgnoEventType.RUN_STARTED, data: {} })
      handlers.handleEvent({ type: AgnoEventType.RUN_PAUSED, data: { reason: 'Need input' } })
      expect(chatState.streamingState.value).toBe(StreamingState.PAUSED)
    })

    it('handles RunContinued event without error', () => {
      handlers.handleEvent({ type: AgnoEventType.RUN_STARTED, data: {} })
      handlers.handleEvent({ type: AgnoEventType.RUN_PAUSED, data: {} })
      // RunContinued event is handled without throwing
      expect(() =>
        handlers.handleEvent({ type: AgnoEventType.RUN_CONTINUED, data: {} })
      ).not.toThrow()
    })

    it('adds a confirmation card with the calls a TeamRunPaused waits on', () => {
      const requirement = {
        id: 'req-1',
        tool_execution: { tool_name: 'request__reply_to_requester' },
      }
      handlers.handleEvent({
        type: AgnoEventType.TEAM_RUN_PAUSED,
        data: { run_id: 'run-1', session_id: 'session-1', requirements: [requirement] },
      })
      const card = chatState.messages.value.at(-1)
      expect(card.type).toBe(MessageType.PAUSED_RUN)
      expect(card.metadata).toMatchObject({
        runId: 'run-1',
        sessionId: 'session-1',
        requirements: [requirement],
      })
    })
  })

  describe('handleEvent - ToolCallStarted/Completed', () => {
    it('handles ToolCallStarted', () => {
      const toolInfo = { toolCallId: 'tc1', name: 'search_tickets' }
      handlers.handleEvent({ type: AgnoEventType.TOOL_CALL_STARTED, data: { toolInfo } })
      // extractToolCallInfo is mocked to return event.data.toolInfo
    })

    it('handles ToolCallCompleted', () => {
      const toolInfo = { toolCallId: 'tc1', name: 'search_tickets', result: [] }
      handlers.handleEvent({ type: AgnoEventType.TOOL_CALL_COMPLETED, data: { toolInfo } })
    })

    it('skips internal team tools', () => {
      const toolInfo = { toolCallId: 'tc1', name: 'delegate_task_to_member', isTeamInternal: true }
      handlers.handleEvent({ type: AgnoEventType.TOOL_CALL_STARTED, data: { toolInfo } })
      expect(toolCalls.hasActiveToolCalls.value).toBe(false)
    })
  })

  describe('handleEvent - Reasoning events', () => {
    it('handles ReasoningStarted', () => {
      handlers.handleEvent({ type: AgnoEventType.REASONING_STARTED, data: {} })
      // Should not throw
    })

    it('handles ReasoningStep', () => {
      handlers.handleEvent({
        type: AgnoEventType.REASONING_STEP,
        data: { reasoning: 'thinking...' },
      })
    })

    it('handles ReasoningCompleted', () => {
      handlers.handleEvent({ type: AgnoEventType.REASONING_COMPLETED, data: {} })
    })
  })

  describe('handleEvent - Memory events', () => {
    it('handles MemoryUpdateStarted', () => {
      handlers.handleEvent({ type: AgnoEventType.MEMORY_UPDATE_STARTED, data: {} })
    })

    it('handles MemoryUpdateCompleted', () => {
      handlers.handleEvent({ type: AgnoEventType.MEMORY_UPDATE_COMPLETED, data: {} })
    })
  })

  describe('handleEvent - Session summary events', () => {
    it('handles SessionSummaryStarted', () => {
      handlers.handleEvent({ type: AgnoEventType.SESSION_SUMMARY_STARTED, data: {} })
    })

    it('handles SessionSummaryCompleted', () => {
      handlers.handleEvent({ type: AgnoEventType.SESSION_SUMMARY_COMPLETED, data: {} })
    })
  })

  describe('handleEvent - Custom events', () => {
    it('handles custom notification event', () => {
      handlers.handleEvent({ type: AgnoEventType.CUSTOM, data: { name: 'notification' } })
    })

    it('handles unknown custom event', () => {
      handlers.handleEvent({ type: AgnoEventType.CUSTOM, data: { name: 'unknown' } })
    })
  })

  describe('handleEvent - Team-specific events', () => {
    it('handles TeamToolCallStarted', () => {
      handlers.handleEvent({
        type: AgnoEventType.TEAM_TOOL_CALL_STARTED,
        data: { toolInfo: { toolCallId: 'ttc1', name: 'tool' } },
      })
    })

    it('handles TeamToolCallCompleted', () => {
      handlers.handleEvent({
        type: AgnoEventType.TEAM_TOOL_CALL_COMPLETED,
        data: { toolInfo: { toolCallId: 'ttc1', name: 'tool', result: {} } },
      })
    })

    it('handles TeamReasoningStarted', () => {
      handlers.handleEvent({ type: AgnoEventType.TEAM_REASONING_STARTED, data: {} })
    })

    it('handles TeamReasoningStep', () => {
      handlers.handleEvent({ type: AgnoEventType.TEAM_REASONING_STEP, data: {} })
    })

    it('handles TeamReasoningCompleted', () => {
      handlers.handleEvent({ type: AgnoEventType.TEAM_REASONING_COMPLETED, data: {} })
    })

    it('handles parser model response events (no-op)', () => {
      handlers.handleEvent({ type: AgnoEventType.TEAM_PARSER_MODEL_RESPONSE_STARTED, data: {} })
      handlers.handleEvent({ type: AgnoEventType.TEAM_PARSER_MODEL_RESPONSE_COMPLETED, data: {} })
      handlers.handleEvent({ type: AgnoEventType.TEAM_OUTPUT_MODEL_RESPONSE_STARTED, data: {} })
      handlers.handleEvent({ type: AgnoEventType.TEAM_OUTPUT_MODEL_RESPONSE_COMPLETED, data: {} })
    })
  })

  describe('handleEvent - unhandled event type', () => {
    it('does not throw on unknown event type', () => {
      expect(() => handlers.handleEvent({ type: 'UnknownEvent', data: {} })).not.toThrow()
    })
  })

  describe('handleEvent - RunContentCompleted', () => {
    it('handles RunContentCompleted (no-op)', () => {
      handlers.handleEvent({ type: AgnoEventType.RUN_CONTENT_COMPLETED, data: {} })
    })
  })

  describe('handleError', () => {
    it('calls setStreamingError and resets tool calls', () => {
      const spy = vi.spyOn(toolCalls, 'resetAllToolCalls')
      handlers.handleError(new Error('test error'))
      expect(spy).toHaveBeenCalled()
      // Note: the stream is ended with resetStreamingState, so final state is IDLE
      expect(chatState.streamingState.value).toBe(StreamingState.IDLE)
    })
  })

  describe('handleComplete', () => {
    it('finishes streaming and resets state', () => {
      handlers.handleEvent({ type: AgnoEventType.RUN_STARTED, data: {} })
      handlers.handleComplete()
      // handleComplete calls resetStreamingState which sets to IDLE
      expect(chatState.streamingState.value).toBe(StreamingState.IDLE)
    })

    it('resets state even when not streaming', () => {
      handlers.handleComplete()
      // resetStreamingState sets to IDLE
      expect(chatState.streamingState.value).toBe(StreamingState.IDLE)
    })
  })
})
