import { describe, it, expect, vi } from 'vitest'

vi.mock('moment', () => ({
  default: () => ({
    valueOf: () => 1234567890,
  }),
}))

import {
  AgnoEventType,
  EventType,
  MessageRole,
  MessageType,
  ToolCallStatus,
  StreamingState,
  ToolType,
  detectToolType,
  createMessage,
  createToolCall,
  isResultError,
} from '../types/index'

describe('types/index', () => {
  describe('AgnoEventType', () => {
    it('has core event types', () => {
      expect(AgnoEventType.RUN_STARTED).toBe('RunStarted')
      expect(AgnoEventType.RUN_COMPLETED).toBe('RunCompleted')
      expect(AgnoEventType.RUN_ERROR).toBe('RunError')
      expect(AgnoEventType.TOOL_CALL_STARTED).toBe('ToolCallStarted')
      expect(AgnoEventType.TOOL_CALL_COMPLETED).toBe('ToolCallCompleted')
    })

    it('has team event types', () => {
      expect(AgnoEventType.TEAM_RUN_STARTED).toBe('TeamRunStarted')
      expect(AgnoEventType.TEAM_RUN_COMPLETED).toBe('TeamRunCompleted')
    })
  })

  it('EventType is alias for AgnoEventType', () => {
    expect(EventType).toBe(AgnoEventType)
  })

  describe('MessageRole', () => {
    it('has expected roles', () => {
      expect(MessageRole.USER).toBe('user')
      expect(MessageRole.ASSISTANT).toBe('assistant')
      expect(MessageRole.SYSTEM).toBe('system')
      expect(MessageRole.TOOL).toBe('tool')
    })
  })

  describe('MessageType', () => {
    it('has expected types', () => {
      expect(MessageType.TEXT).toBe('text')
      expect(MessageType.TOOL_CALL).toBe('tool_call')
      expect(MessageType.TOOL_RESULT).toBe('tool_result')
      expect(MessageType.STREAMING).toBe('streaming')
    })
  })

  describe('ToolCallStatus', () => {
    it('has expected statuses', () => {
      expect(ToolCallStatus.PENDING).toBe('pending')
      expect(ToolCallStatus.RUNNING).toBe('running')
      expect(ToolCallStatus.COMPLETED).toBe('completed')
      expect(ToolCallStatus.FAILED).toBe('failed')
    })
  })

  describe('StreamingState', () => {
    it('has expected states', () => {
      expect(StreamingState.IDLE).toBe('idle')
      expect(StreamingState.STREAMING).toBe('streaming')
      expect(StreamingState.COMPLETED).toBe('completed')
      expect(StreamingState.ERROR).toBe('error')
    })
  })

  describe('ToolType', () => {
    it('has expected types', () => {
      expect(ToolType.SEARCH).toBe('search')
      expect(ToolType.CREATE_TICKET).toBe('create_ticket')
      expect(ToolType.GENERIC).toBe('generic')
    })
  })

  describe('detectToolType', () => {
    it('returns GENERIC for null', () => {
      expect(detectToolType(null)).toBe(ToolType.GENERIC)
    })

    it('detects create_incident', () => {
      expect(detectToolType('create_incident')).toBe(ToolType.CREATE_INCIDENT)
    })

    it('detects update_incident', () => {
      expect(detectToolType('update_incident')).toBe(ToolType.UPDATE_INCIDENT)
    })

    it('detects create_service_request', () => {
      expect(detectToolType('create_service_request')).toBe(ToolType.CREATE_SERVICE_REQUEST)
    })

    it('detects update_service_request', () => {
      expect(detectToolType('update_service_request')).toBe(ToolType.UPDATE_SERVICE_REQUEST)
    })

    it('detects create_request as CREATE_TICKET', () => {
      expect(detectToolType('create_request')).toBe(ToolType.CREATE_TICKET)
    })

    it('detects search operations', () => {
      expect(detectToolType('search_tickets')).toBe(ToolType.SEARCH)
      expect(detectToolType('find_users')).toBe(ToolType.SEARCH)
      expect(detectToolType('query_assets')).toBe(ToolType.SEARCH)
    })

    it('detects knowledge operations', () => {
      expect(detectToolType('knowledge_lookup')).toBe(ToolType.KNOWLEDGE_LOOKUP)
      // kb_search contains "search" so it matches SEARCH before KNOWLEDGE_LOOKUP
      expect(detectToolType('kb_search')).toBe(ToolType.SEARCH)
    })

    it('detects asset operations', () => {
      // asset_query contains "query" so it matches SEARCH before ASSET_QUERY
      expect(detectToolType('asset_query')).toBe(ToolType.SEARCH)
      // Pure asset name without query/search/find matches ASSET_QUERY
      expect(detectToolType('get_asset')).toBe(ToolType.ASSET_QUERY)
    })

    it('detects task operations', () => {
      expect(detectToolType('create_task')).toBe(ToolType.CREATE_TASK)
      expect(detectToolType('update_task')).toBe(ToolType.UPDATE_TASK)
    })

    it('detects approval operations', () => {
      expect(detectToolType('approval_request')).toBe(ToolType.APPROVAL_REQUEST)
    })

    it('returns GENERIC for unknown', () => {
      expect(detectToolType('some_random_tool')).toBe(ToolType.GENERIC)
    })
  })

  describe('createMessage', () => {
    it('creates a message with required fields', () => {
      const msg = createMessage('user', 'hello')
      expect(msg.role).toBe('user')
      expect(msg.content).toBe('hello')
      expect(msg.type).toBe('text')
      expect(msg.id).toBeDefined()
      expect(msg.timestamp).toBeDefined()
      expect(msg.metadata).toEqual({})
    })

    it('accepts custom type', () => {
      const msg = createMessage('assistant', 'hi', 'tool_call')
      expect(msg.type).toBe('tool_call')
    })
  })

  describe('createToolCall', () => {
    it('creates a tool call with defaults', () => {
      const tc = createToolCall('tc-1', 'search')
      expect(tc.id).toBe('tc-1')
      expect(tc.name).toBe('search')
      expect(tc.status).toBe('pending')
      expect(tc.args).toEqual({})
      expect(tc.result).toBeNull()
    })

    it('accepts custom status', () => {
      const tc = createToolCall('tc-2', 'test', ToolCallStatus.RUNNING)
      expect(tc.status).toBe('running')
    })
  })

  describe('isResultError', () => {
    it('returns false for null', () => {
      expect(isResultError(null)).toBe(false)
    })

    it('detects MCP tool error string', () => {
      expect(isResultError('Error from MCP tool test')).toBe(true)
    })

    it('detects Error: prefix', () => {
      expect(isResultError('Error: something went wrong')).toBe(true)
    })

    it('detects validation error', () => {
      expect(isResultError('validation error in field')).toBe(true)
    })

    it('detects Timed out', () => {
      expect(isResultError('Timed out waiting')).toBe(true)
    })

    it('detects Tool execution failed', () => {
      expect(isResultError('Tool execution failed')).toBe(true)
    })

    it('detects object with error field', () => {
      expect(isResultError({ error: 'fail' })).toBe(true)
    })

    it('detects object with status error', () => {
      expect(isResultError({ status: 'error' })).toBe(true)
    })

    it('detects object with code and userMessage', () => {
      expect(isResultError({ code: 500, userMessage: 'fail' })).toBe(true)
    })

    it('returns false for normal string', () => {
      expect(isResultError('all good')).toBe(false)
    })

    it('returns false for normal object', () => {
      expect(isResultError({ id: 1, name: 'test' })).toBe(false)
    })

    it('detects error in JSON string', () => {
      expect(isResultError(JSON.stringify({ status: 'error' }))).toBe(true)
    })
  })
})
