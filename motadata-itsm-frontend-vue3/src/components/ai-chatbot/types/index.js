/**
 * AI Chatbot Type Definitions
 * Based on Agno Framework Event Types
 * @see https://docs.agno.com/basics/agents/running-agents#event-types
 * @module ai-chatbot/types
 */

import moment from 'moment'

// ============================================================================
// Agno Event Types (from Agno Framework)
// ============================================================================

export const AgnoEventType = {
  // Core Events
  RUN_STARTED: 'RunStarted',
  RUN_CONTENT: 'RunContent',
  RUN_CONTENT_COMPLETED: 'RunContentCompleted',
  RUN_INTERMEDIATE_CONTENT: 'RunIntermediateContent',
  RUN_COMPLETED: 'RunCompleted',
  RUN_ERROR: 'RunError',
  RUN_CANCELLED: 'RunCancelled',

  // Control Flow Events
  RUN_PAUSED: 'RunPaused',
  RUN_CONTINUED: 'RunContinued',

  // Tool Events
  TOOL_CALL_STARTED: 'ToolCallStarted',
  TOOL_CALL_COMPLETED: 'ToolCallCompleted',

  // Reasoning Events
  REASONING_STARTED: 'ReasoningStarted',
  REASONING_STEP: 'ReasoningStep',
  REASONING_COMPLETED: 'ReasoningCompleted',

  // Memory Events
  MEMORY_UPDATE_STARTED: 'MemoryUpdateStarted',
  MEMORY_UPDATE_COMPLETED: 'MemoryUpdateCompleted',

  // Session Summary Events
  SESSION_SUMMARY_STARTED: 'SessionSummaryStarted',
  SESSION_SUMMARY_COMPLETED: 'SessionSummaryCompleted',

  // Pre-Hook Events
  PRE_HOOK_STARTED: 'PreHookStarted',
  PRE_HOOK_COMPLETED: 'PreHookCompleted',

  // Post-Hook Events
  POST_HOOK_STARTED: 'PostHookStarted',
  POST_HOOK_COMPLETED: 'PostHookCompleted',

  // Parser Model Events
  PARSER_MODEL_RESPONSE_STARTED: 'ParserModelResponseStarted',
  PARSER_MODEL_RESPONSE_COMPLETED: 'ParserModelResponseCompleted',

  // Output Model Events
  OUTPUT_MODEL_RESPONSE_STARTED: 'OutputModelResponseStarted',
  OUTPUT_MODEL_RESPONSE_COMPLETED: 'OutputModelResponseCompleted',

  // Custom Events (user-defined)
  CUSTOM: 'CustomEvent',

  // ==========================================================================
  // Team Events (from Agno TeamRunEvent enum)
  // ==========================================================================

  // Team Core Events
  TEAM_RUN_STARTED: 'TeamRunStarted',
  TEAM_RUN_CONTENT: 'TeamRunContent',
  TEAM_RUN_INTERMEDIATE_CONTENT: 'TeamRunIntermediateContent',
  TEAM_RUN_COMPLETED: 'TeamRunCompleted',
  TEAM_RUN_ERROR: 'TeamRunError',
  TEAM_RUN_CANCELLED: 'TeamRunCancelled',
  TEAM_RUN_PAUSED: 'TeamRunPaused',
  TEAM_RUN_CONTINUED: 'TeamRunContinued',

  // Team Tool Events
  TEAM_TOOL_CALL_STARTED: 'TeamToolCallStarted',
  TEAM_TOOL_CALL_COMPLETED: 'TeamToolCallCompleted',

  // Team Reasoning Events
  TEAM_REASONING_STARTED: 'TeamReasoningStarted',
  TEAM_REASONING_STEP: 'TeamReasoningStep',
  TEAM_REASONING_COMPLETED: 'TeamReasoningCompleted',

  // Team Memory Events
  TEAM_MEMORY_UPDATE_STARTED: 'TeamMemoryUpdateStarted',
  TEAM_MEMORY_UPDATE_COMPLETED: 'TeamMemoryUpdateCompleted',

  // Team Parser Model Events
  TEAM_PARSER_MODEL_RESPONSE_STARTED: 'TeamParserModelResponseStarted',
  TEAM_PARSER_MODEL_RESPONSE_COMPLETED: 'TeamParserModelResponseCompleted',

  // Team Output Model Events
  TEAM_OUTPUT_MODEL_RESPONSE_STARTED: 'TeamOutputModelResponseStarted',
  TEAM_OUTPUT_MODEL_RESPONSE_COMPLETED: 'TeamOutputModelResponseCompleted',
}

// Alias for backward compatibility
export const EventType = AgnoEventType

// ============================================================================
// Message Types
// ============================================================================

export const MessageRole = {
  USER: 'user',
  ASSISTANT: 'assistant',
  SYSTEM: 'system',
  TOOL: 'tool',
}

export const MessageType = {
  TEXT: 'text',
  TOOL_CALL: 'tool_call',
  TOOL_RESULT: 'tool_result',
  STREAMING: 'streaming',
  PAUSED_RUN: 'paused_run',
}

// ============================================================================
// Tool Call Status
// ============================================================================

export const ToolCallStatus = {
  PENDING: 'pending',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed',
}

// ============================================================================
// Streaming State
// ============================================================================

export const StreamingState = {
  IDLE: 'idle',
  CONNECTING: 'connecting',
  STREAMING: 'streaming',
  PAUSED: 'paused', // For human-in-loop
  ERROR: 'error',
  COMPLETED: 'completed',
}

// ============================================================================
// Tool Types (for rendering different UI)
// ============================================================================

export const ToolType = {
  SEARCH: 'search',
  CREATE_TICKET: 'create_ticket',
  UPDATE_TICKET: 'update_ticket',
  CREATE_INCIDENT: 'create_incident',
  UPDATE_INCIDENT: 'update_incident',
  CREATE_SERVICE_REQUEST: 'create_service_request',
  UPDATE_SERVICE_REQUEST: 'update_service_request',
  CREATE_TASK: 'create_task',
  UPDATE_TASK: 'update_task',
  KNOWLEDGE_LOOKUP: 'knowledge_lookup',
  ASSET_QUERY: 'asset_query',
  APPROVAL_REQUEST: 'approval_request',
  SEARCH_KNOWLEDGE_BASE: 'search_knowledge_base',
  GENERIC: 'generic',
}

/**
 * Detect tool type from tool name
 * Returns ToolType value for renderer selection
 * @param {string} toolName - Name of the tool (e.g., 'create_incident', 'search_tickets')
 * @returns {string} ToolType value
 */
export function detectToolType(toolName) {
  if (!toolName) return ToolType.GENERIC
  const name = toolName.toLowerCase()

  // Incident creation
  if (name.includes('create_incident')) {
    return ToolType.CREATE_INCIDENT
  }
  // Incident update
  if (name.includes('update_incident')) {
    return ToolType.UPDATE_INCIDENT
  }
  // Service Request creation (must be checked BEFORE generic create_request)
  if (name.includes('create_service_request')) {
    return ToolType.CREATE_SERVICE_REQUEST
  }
  // Service Request update (must be checked BEFORE generic update_request)
  if (name.includes('update_service_request')) {
    return ToolType.UPDATE_SERVICE_REQUEST
  }
  // Ticket/Request creation
  if (name.includes('create_request') || name.includes('create_ticket')) {
    return ToolType.CREATE_TICKET
  }
  // Ticket/Request update
  if (name.includes('update_request') || name.includes('update_ticket')) {
    return ToolType.UPDATE_TICKET
  }
  // Search operations
  if (name.includes('search') || name.includes('find') || name.includes('query')) {
    return ToolType.SEARCH
  }
  // Knowledge operations
  if (name.includes('knowledge') || name.includes('kb_')) {
    return ToolType.KNOWLEDGE_LOOKUP
  }
  // Asset operations
  if (name.includes('asset')) {
    return ToolType.ASSET_QUERY
  }
  // Task operations
  if (name.includes('create_task')) {
    return ToolType.CREATE_TASK
  }
  if (name.includes('update_task')) {
    return ToolType.UPDATE_TASK
  }
  // Approval operations
  if (name.includes('approval')) {
    return ToolType.APPROVAL_REQUEST
  }

  return ToolType.GENERIC
}

// The authored display name, straight from the tools API — the same source as the icon.
// Matched on the identifier only: a suffix match lets a short name like `search` bind to
// whichever module sorts first, which labels the step with the wrong module entirely.
// The AI service exposes the web tools under their bare names, while the catalogue publishes
// them with the `builtin_` prefix they are authored under.
export function findTool(tools, name) {
  if (!name) return null
  return (
    (tools || []).find((t) => t.id === name || t.name === name || t.id === `builtin_${name}`) ||
    null
  )
}

export function toolDisplayName(tools, name) {
  if (!name) return ''
  // Fallback parsing. Keep the module: `request__search` and `change__search` are different
  // actions, and dropping the prefix renders both as a bare "Search".
  return (
    findTool(tools, name)?.name ||
    name
      .replace(/__/g, ' ')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
  )
}

export function fieldLabel(name) {
  const words = String(name).replace(/_/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

// ============================================================================
// Factory Functions
// ============================================================================

export function createMessage(role, content, type = MessageType.TEXT) {
  return {
    id: `msg_${moment().valueOf()}_${Math.random().toString(36).substr(2, 9)}`,
    role,
    content,
    type,
    timestamp: moment().valueOf(),
    metadata: {},
  }
}

export function createToolCall(toolCallId, name, status = ToolCallStatus.PENDING) {
  return {
    id: toolCallId,
    name,
    status,
    args: {},
    result: null,
    startTime: moment().valueOf(),
    endTime: null,
  }
}

// ============================================================================
// Error Detection Utilities
// ============================================================================

/**
 * Check if a result contains an error (MCP tool error or API error)
 * Shared utility to avoid duplicate error detection logic
 * @param {*} result - The tool call result
 * @returns {boolean} true if the result contains an error
 */
export function isResultError(result) {
  if (!result) return false

  // Check string result for error patterns
  if (typeof result === 'string') {
    // MCP tool error
    if (result.includes('Error from MCP tool')) return true
    // Generic error prefix (e.g., "Error: Timed out...")
    if (result.startsWith('Error:')) return true
    // Validation errors (common in Pydantic/API errors)
    if (result.includes('validation error')) return true
    // Timeout errors
    if (result.includes('Timed out')) return true
    // Tool execution failures
    if (result.includes('Tool execution failed')) return true

    // Try to parse JSON string
    try {
      const parsed = JSON.parse(result)
      return isResultError(parsed)
    } catch {
      return false
    }
  }

  // Check if result is an object with error indicators
  if (typeof result === 'object' && result !== null) {
    // Check for MCP error key
    if ('Error from MCP tool' in result) return true
    // Check for API error format (code + userMessage)
    if (result.code && (result.userMessage || result.message)) return true
    // Check for status: "error" format
    if (result.status === 'error') return true
    // Check for error field
    if (result.error) return true
  }

  return false
}
