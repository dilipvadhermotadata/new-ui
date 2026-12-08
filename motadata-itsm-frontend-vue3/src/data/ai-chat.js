/**
 * AI Chat Data Transformers
 * Transform API data to/from internal format
 * @module data/ai-chat
 */

import {
  MessageRole,
  MessageType,
  ToolCallStatus,
  AgnoEventType,
  detectToolType,
} from '@/components/ai-chatbot/types'
import { getRootTranslator } from '@/utils/get-module-translator'

const t = getRootTranslator()

// =============================================================================
// Session Transformers
// =============================================================================

/**
 * Transform session from API format
 */
export function transformSession(session) {
  if (!session) return null

  return {
    // Keep original API field names for component compatibility
    session_id: session.session_id,
    session_name: session.session_name || t('untitled_chat'),
    session_state: session.session_state,
    // Also provide normalized fields
    id: session.session_id,
    name: session.session_name || t('untitled_chat'),
    type: session.type || 'agent',
    ref_id: session.ref_id || null,
    created_at: session.created_at,
    updated_at: session.updated_at,
    createdAt: parseTimestamp(session.created_at),
    updatedAt: parseTimestamp(session.updated_at),
    message_count: session.message_count || 0,
    chat_history: session.chat_history,
  }
}

/**
 * Transform session list from API response
 * API returns: { data: [...], meta: { page, limit, total_pages, total_count } }
 */
export function transformSessionList(response) {
  const data = response.data || response.items || []
  const meta = response.meta || {}

  return {
    items: data.map(transformSession),
    total: meta.total_count || response.total || data.length,
    page: meta.page || response.page || 1,
    limit: meta.limit || response.limit || 20,
    totalPages: meta.total_pages || 1,
  }
}

// =============================================================================
// Message Transformers
// =============================================================================

/**
 * Transform chat_history from session API to internal messages
 */
export function transformChatHistory(chatHistory) {
  if (!chatHistory || !Array.isArray(chatHistory)) {
    return []
  }

  const messages = []

  for (let i = 0; i < chatHistory.length; i++) {
    const msg = chatHistory[i]

    // Skip system messages
    if (msg.role === 'system') continue

    const role = mapRole(msg.role)

    messages.push({
      id: `history_${i}_${parseTimestamp(msg.created_at)}`,
      role,
      type: MessageType.TEXT,
      content: msg.content || '',
      timestamp: parseTimestamp(msg.created_at),
      metadata: {
        metrics: msg.metrics,
        fromHistory: true,
      },
    })
  }

  return messages.sort((a, b) => a.timestamp - b.timestamp)
}

/**
 * What an MCP tool asked while it ran: the one input field `_mcp_answer` carries it, without the state
 * the tool sealed for its own retry
 */
export function toolQuestion(requirement) {
  const field = (requirement.tool_execution?.user_input_schema || []).find(
    (item) => item.name === '_mcp_answer'
  )
  if (!field) return null
  // Every message list, tool group and session load asks this; one malformed description must not break them.
  try {
    const { requestState, ...question } = JSON.parse(field.description || '{}')
    return question
  } catch {
    return null
  }
}

/**
 * What a paused run waits on: 'confirmation' of a tool call, an answer to 'question's (ask_user),
 * 'input' values (get_user_input and tools with user input fields), or an answer to what an MCP tool
 * asked while it ran ('tool_question')
 */
export function requirementKind(requirement) {
  const tool = requirement.tool_execution || {}
  if (toolQuestion(requirement)) return 'tool_question'
  if (tool.requires_confirmation) return 'confirmation'
  if (tool.user_feedback_schema?.length) return 'question'
  if (tool.requires_user_input) return 'input'
  return null
}

/**
 * The calls of a paused run that still wait for the user
 */
export function pendingRequirements(requirements) {
  return (requirements || []).filter((requirement) => {
    const tool = requirement.tool_execution || {}
    const kind = requirementKind(requirement)
    if (kind === 'confirmation') return tool.confirmed == null
    return kind !== null && !tool.answered
  })
}

/**
 * The paused-run message still waiting for the user's answer, if any
 */
export function findWaitingRun(messages) {
  return (
    [...(messages || [])]
      .reverse()
      .find((message) => message.type === MessageType.PAUSED_RUN && !message.metadata?.decisions) ||
    null
  )
}

/**
 * Transform session runs to internal messages
 * API RunSchema: { run_id, parent_run_id, agent_id, user_id, run_input, content, tools, events, metrics, session_state, ... }
 *
 * IMPORTANT: Returns messages in insertion order (not sorted by timestamp)
 * The caller (loadSessionMessages) will assign proper order values
 */
export function transformSessionRuns(sessionRuns) {
  if (!sessionRuns || !Array.isArray(sessionRuns)) {
    return []
  }

  const messages = []
  // Index runs by ID for easy lookup
  const runsMap = new Map()
  // Index runs by parent_run_id for matching
  const childrenByParentId = new Map()

  for (const run of sessionRuns) {
    if (run.run_id) {
      runsMap.set(run.run_id, run)
    }
    if (run.parent_run_id) {
      if (!childrenByParentId.has(run.parent_run_id)) {
        childrenByParentId.set(run.parent_run_id, [])
      }
      childrenByParentId.get(run.parent_run_id).push(run)
    }
  }
  // A new message leaves an earlier pause behind (reject_left_behind), so only the last run can still wait.
  const lastRun = sessionRuns.filter((run) => !run.parent_run_id?.trim()).at(-1)

  const waitingCallIds = new Set(
    sessionRuns
      .filter((run) => run.status === 'PAUSED')
      .flatMap((run) => pendingRequirements(run.requirements))
      .filter((requirement) => requirementKind(requirement) !== 'tool_question')
      .map((requirement) => requirement.tool_execution?.tool_call_id)
  )

  for (const run of sessionRuns) {
    // Skip child runs (they will be processed via their parent's tool calls)
    if (run.parent_run_id && run.parent_run_id.trim() !== '') continue

    const runTimestamp = parseTimestamp(run.created_at)

    // User message - always comes first in a run
    if (run.run_input) {
      messages.push({
        id: `user_${run.run_id}`,
        role: MessageRole.USER,
        type: MessageType.TEXT,
        content: run.run_input,
        timestamp: runTimestamp,
        metadata: {
          runId: run.run_id,
          sessionId: run.session_state?.current_session_id || null,
          agentId: run.agent_id,
        },
      })
    }

    // Tool calls - come after user message, before final response
    if (run.tools?.length > 0) {
      const availableChildren = childrenByParentId.get(run.run_id) || []
      const processedChildRuns = new Set()

      for (let i = 0; i < run.tools.length; i++) {
        const tool = run.tools[i]

        // Handle internal team tools (e.g., delegate_task_to_member)
        if (isInternalTeamTool(tool.tool_name)) {
          let childRun = null

          // 1. Try to match using member_id from arguments (most robust)
          let memberId = null
          if (tool.tool_args) {
            try {
              // Handle strictly parsed arguments or raw object
              const args =
                typeof tool.tool_args === 'string' ? JSON.parse(tool.tool_args) : tool.tool_args
              memberId = args.member_id
            } catch (e) {
              // ignore parse error
            }
          }

          if (memberId) {
            childRun = availableChildren.find(
              (c) => c.agent_id === memberId && !processedChildRuns.has(c.run_id)
            )
          }

          // 2. Fallback to child_run_id if no member match found (or member_id missing)
          if (!childRun && tool.child_run_id && runsMap.has(tool.child_run_id)) {
            const candidate = runsMap.get(tool.child_run_id)
            // Verify it hasn't been processed yet to avoid duplicates
            if (!processedChildRuns.has(candidate.run_id)) {
              childRun = candidate
            }
          }

          // If this internal tool has a valid child run, we need to merge the child run's tools
          if (childRun) {
            processedChildRuns.add(childRun.run_id)

            // Process tools from the child run
            // Use messages instead of tools property, as strictly structured in internal API
            const childMessages = (childRun.messages || []).filter(
              (m) => m.role === 'assistant' && m.tool_calls
            )

            if (childMessages.length > 0) {
              for (const childMsg of childMessages) {
                for (const childTc of childMsg.tool_calls || []) {
                  const cToolName = childTc.function?.name || childTc.tool_name
                  const rawToolCallId = childTc.id || childTc.tool_call_id

                  // Skip recursive internal tools generally
                  if (isInternalTeamTool(cToolName) || waitingCallIds.has(rawToolCallId)) {
                    continue
                  }

                  // A team run's requirements are empty once it ends: the answer the user gave
                  // survives only on the member's stored tool.
                  const stored = (childRun.tools || []).find(
                    (t) => t.tool_call_id === rawToolCallId
                  )
                  messages.push(
                    transformToolCall(
                      {
                        ...childTc,
                        confirmed: stored?.confirmed,
                        confirmation_note: stored?.confirmation_note,
                      },
                      parseTimestamp(childMsg.created_at)
                    )
                  )

                  // Find corresponding result in child messages
                  // Use raw tool call ID (not the prefixed message ID from transformToolCall)
                  const toolResultMsg = (childRun.messages || []).find(
                    (m) => m.role === 'tool' && m.tool_call_id === rawToolCallId
                  )

                  if (toolResultMsg && stored?.confirmed !== false) {
                    messages.push(
                      transformToolResult(
                        {
                          tool_call_id: rawToolCallId,
                          tool_name: cToolName,
                          result: toolResultMsg.content,
                        },
                        parseTimestamp(toolResultMsg.created_at)
                      )
                    )
                  }
                }
              }
            }
          }
          // Always skip adding the internal tool itself to the messages
          continue
        }

        if (waitingCallIds.has(tool.tool_call_id)) continue

        // Normal tool call
        messages.push(transformToolCall(tool, runTimestamp + i * 2 + 1))
        if (tool.result && tool.confirmed !== false) {
          messages.push(transformToolResult(tool, runTimestamp + i * 2 + 2))
        }
      }
    }

    // Check if run has error events (agent or team)
    const hasErrorEvent = run.events?.some(
      (e) =>
        e.event === 'RunError' ||
        e.event === 'run_error' ||
        e.event === 'TeamRunError' ||
        e.event === 'team_run_error'
    )

    if (run.status === 'PAUSED' && pendingRequirements(run.requirements).length > 0) {
      messages.push({
        id: `confirmation_${run.run_id}`,
        role: MessageRole.ASSISTANT,
        type: MessageType.PAUSED_RUN,
        content: '',
        timestamp: runTimestamp + 1000,
        metadata: {
          runId: run.run_id,
          sessionId: run.session_id,
          agentType: run.team_id ? 'team' : 'agent',
          agentId: run.team_id || run.agent_id,
          requirements: pendingRequirements(run.requirements),
          // Same shape skipWaitingRuns gives a pause the user typed past in this tab.
          ...(run === lastRun ? { decisions: null } : { decisions: [], skipped: true }),
        },
      })
      continue
    }

    // Assistant response - comes last in a run (skip if there's an error event as error will be shown separately)
    if (run.content && !hasErrorEvent) {
      // Extract references from RunCompleted or TeamRunCompleted event
      // Team events may use 'citations' field instead of 'references'
      const runCompletedEvent = run.events?.find(
        (e) => e.event === 'RunCompleted' || e.event === 'TeamRunCompleted'
      )
      const references = runCompletedEvent?.references || runCompletedEvent?.citations || []

      messages.push({
        id: `assistant_${run.run_id}`,
        role: MessageRole.ASSISTANT,
        type: MessageType.TEXT,
        content: typeof run.content === 'string' ? run.content : JSON.stringify(run.content),
        timestamp: runTimestamp + 1000, // For reference, but order is determined by insertion
        references, // Attach references for citation display
        metadata: {
          runId: run.run_id,
          metrics: run.metrics,
          reasoningContent: run.reasoning_content || null,
        },
      })
    }

    // Process events for error handling
    if (run.events?.length > 0) {
      for (const event of run.events) {
        if (
          event.event === 'RunError' ||
          event.event === 'run_error' ||
          event.event === 'TeamRunError' ||
          event.event === 'team_run_error'
        ) {
          // Add system error message
          const errorMessage =
            event.content ||
            event.data?.message ||
            event.data?.content ||
            event.data?.error ||
            'Unknown error'
          messages.push({
            id: `error_${run.run_id}_${event.created_at}`,
            role: MessageRole.SYSTEM,
            type: MessageType.TEXT,
            content: errorMessage,
            timestamp: parseTimestamp(event.created_at) || runTimestamp + 999,
            metadata: {
              type: 'error',
              isError: true,
              runId: run.run_id,
            },
          })
        }
      }
    }
  }

  // Post-process: Reorder messages to ensure Tool Calls come BEFORE Text within an Assistant turn
  // This satisfies the requirement "move all tool calls to start of the chats"
  const reorderedMessages = reorderToolsFirst(messages)

  // Return in insertion order (modified) - loadSessionMessages will assign proper order values
  return reorderedMessages
}

/**
 * Reorder messages to place tools before text in assistant turns
 * @param {Array} messages
 */
function reorderToolsFirst(messages) {
  if (!messages || messages.length === 0) return []

  const result = []
  let currentBlock = []

  const flushBlock = () => {
    if (currentBlock.length > 0) {
      // Sort blocking: Tools first, then Text. Stable sort for same types.
      // Priority: TOOL_CALL/TOOL_RESULT (0) < TEXT (1) < OTHERS (2)
      currentBlock.sort((a, b) => {
        const getPriority = (m) => {
          if (m.role !== MessageRole.ASSISTANT && m.role !== MessageRole.TOOL) return 2
          if (m.type === MessageType.TOOL_CALL || m.type === MessageType.TOOL_RESULT) return 0
          if (m.type === MessageType.TEXT) return 1
          return 2
        }

        const pA = getPriority(a)
        const pB = getPriority(b)

        if (pA !== pB) return pA - pB
        // Maintain relative order
        return 0
      })
      result.push(...currentBlock)
      currentBlock = []
    }
  }

  for (const msg of messages) {
    // User message breaks the block
    if (msg.role === MessageRole.USER) {
      flushBlock()
      result.push(msg)
    } else {
      // Accumulate Assistant/Tool/System messages
      currentBlock.push(msg)
    }
  }
  flushBlock()

  return result
}

/**
 * Transform tool call to message
 * NOTE: metadata fields MUST match those in useToolCalls.js handleToolCallStart
 * @param {Object} tool - Tool call object from API
 * @param {number} timestamp - Optional timestamp override for ordering
 */
function transformToolCall(tool, timestamp = null) {
  // Handle OpenAI standard format where name is in tool.function.name
  const toolName = tool.tool_name || tool.function?.name || tool.name
  const toolId = tool.tool_call_id || tool.id

  // Parse args if needed
  let toolArgs = tool.tool_args || tool.function?.arguments || tool.args

  // Check for error from both tool_call_error flag AND result content
  const hasError = tool.tool_call_error || isResultError(tool.result)
  const toolType = detectToolType(toolName)

  return {
    id: `tool_${toolId}`,
    role: MessageRole.ASSISTANT,
    type: MessageType.TOOL_CALL,
    content: `🔧 ${toolName}`,
    timestamp: timestamp || parseTimestamp(tool.created_at),
    metadata: {
      toolCallId: toolId,
      toolName: toolName,
      toolType: toolType, // Added to match streaming code
      toolArgs: toolArgs,
      status: hasError ? ToolCallStatus.FAILED : ToolCallStatus.COMPLETED,
      confirmed: tool.confirmed ?? null,
      confirmationNote: tool.confirmation_note || null,
    },
  }
}

/**
 * Transform tool result to message
 * @param {Object} tool - Tool call object with result from API
 * @param {number} timestamp - Optional timestamp override for ordering
 */
function transformToolResult(tool, timestamp = null) {
  const toolType = detectToolType(tool.tool_name)
  return {
    id: `result_${tool.tool_call_id}`,
    role: MessageRole.TOOL,
    type: MessageType.TOOL_RESULT,
    content: tool.result,
    timestamp: timestamp || parseTimestamp(tool.created_at) + 1,
    metadata: {
      toolCallId: tool.tool_call_id,
      toolName: tool.tool_name,
      toolType: toolType,
      result: tool.result,
    },
  }
}

/**
 * Check if result contains an error (MCP tool error or API error)
 * NOTE: This function MUST be kept in sync with isMcpToolError in useToolCalls.js
 * @param {*} result - The tool result
 * @returns {boolean} true if the result contains an error
 */
function isResultError(result) {
  if (!result) return false

  // Check string result for error patterns
  if (typeof result === 'string') {
    // MCP tool error
    if (result.includes('Error from MCP tool')) return true
    // Generic error prefix (e.g., "Error: Timed out...")
    if (result.startsWith('Error:')) return true
    // Timeout errors
    if (result.includes('Timed out')) return true
  }

  // Try to parse if string
  let parsed = result
  if (typeof result === 'string') {
    try {
      parsed = JSON.parse(result)
    } catch {
      return false
    }
  }

  // Check object for error indicators
  if (typeof parsed === 'object' && parsed !== null) {
    // Check for MCP error key (matches isMcpToolError)
    if ('Error from MCP tool' in parsed) return true
    // Check for API error format (code + userMessage)
    if (parsed.code && (parsed.userMessage || parsed.message)) return true
    // Check for status: "error" format
    if (parsed.status === 'error') return true
    // Check for error field
    if (parsed.error) return true
  }

  return false
}

// =============================================================================
// Event Transformers (SSE/WebSocket events)
// =============================================================================

// Snake_case to PascalCase event mapping
const EVENT_TYPE_MAP = {
  // Agent events
  run_started: AgnoEventType.RUN_STARTED,
  run_content: AgnoEventType.RUN_CONTENT,
  run_content_completed: AgnoEventType.RUN_CONTENT_COMPLETED,
  run_intermediate_content: AgnoEventType.RUN_INTERMEDIATE_CONTENT,
  run_completed: AgnoEventType.RUN_COMPLETED,
  run_error: AgnoEventType.RUN_ERROR,
  run_cancelled: AgnoEventType.RUN_CANCELLED,
  run_paused: AgnoEventType.RUN_PAUSED,
  run_continued: AgnoEventType.RUN_CONTINUED,
  tool_call_started: AgnoEventType.TOOL_CALL_STARTED,
  tool_call_completed: AgnoEventType.TOOL_CALL_COMPLETED,
  reasoning_started: AgnoEventType.REASONING_STARTED,
  reasoning_step: AgnoEventType.REASONING_STEP,
  reasoning_completed: AgnoEventType.REASONING_COMPLETED,
  memory_update_started: AgnoEventType.MEMORY_UPDATE_STARTED,
  memory_update_completed: AgnoEventType.MEMORY_UPDATE_COMPLETED,
  session_summary_started: AgnoEventType.SESSION_SUMMARY_STARTED,
  session_summary_completed: AgnoEventType.SESSION_SUMMARY_COMPLETED,

  // Team events
  team_run_started: AgnoEventType.TEAM_RUN_STARTED,
  team_run_content: AgnoEventType.TEAM_RUN_CONTENT,
  team_run_intermediate_content: AgnoEventType.TEAM_RUN_INTERMEDIATE_CONTENT,
  team_run_completed: AgnoEventType.TEAM_RUN_COMPLETED,
  team_run_error: AgnoEventType.TEAM_RUN_ERROR,
  team_run_cancelled: AgnoEventType.TEAM_RUN_CANCELLED,
  team_tool_call_started: AgnoEventType.TEAM_TOOL_CALL_STARTED,
  team_tool_call_completed: AgnoEventType.TEAM_TOOL_CALL_COMPLETED,
  team_reasoning_started: AgnoEventType.TEAM_REASONING_STARTED,
  team_reasoning_step: AgnoEventType.TEAM_REASONING_STEP,
  team_reasoning_completed: AgnoEventType.TEAM_REASONING_COMPLETED,
  team_memory_update_started: AgnoEventType.TEAM_MEMORY_UPDATE_STARTED,
  team_memory_update_completed: AgnoEventType.TEAM_MEMORY_UPDATE_COMPLETED,
  team_parser_model_response_started: AgnoEventType.TEAM_PARSER_MODEL_RESPONSE_STARTED,
  team_parser_model_response_completed: AgnoEventType.TEAM_PARSER_MODEL_RESPONSE_COMPLETED,
  team_output_model_response_started: AgnoEventType.TEAM_OUTPUT_MODEL_RESPONSE_STARTED,
  team_output_model_response_completed: AgnoEventType.TEAM_OUTPUT_MODEL_RESPONSE_COMPLETED,
}

const AGNO_EVENT_VALUES = Object.values(AgnoEventType)

/**
 * Parse SSE event string to structured event
 */
export function parseSSEEvent(eventData) {
  try {
    const parsed = typeof eventData === 'string' ? JSON.parse(eventData) : eventData
    return normalizeEvent(parsed)
  } catch (error) {
    console.warn('[ai-chat] Failed to parse event:', error)
    return null
  }
}

/**
 * Normalize event to standard format
 */
function normalizeEvent(event) {
  const eventType = event.event || event.type

  if (eventType && AGNO_EVENT_VALUES.includes(eventType)) {
    return {
      type: eventType,
      data: event.data || event,
      timestamp: event.timestamp || event.created_at || Date.now(),
      rawEvent: event,
    }
  }

  // Map snake_case to PascalCase
  if (eventType) {
    const mappedType = EVENT_TYPE_MAP[eventType.toLowerCase()]
    if (mappedType) {
      return {
        type: mappedType,
        data: event.data || event.content || event,
        timestamp: event.timestamp || event.created_at || Date.now(),
        rawEvent: event,
      }
    }
  }

  return {
    type: AgnoEventType.CUSTOM,
    data: event,
    timestamp: Date.now(),
    rawEvent: event,
  }
}

/**
 * Converts an array of objects into a markdown table string
 */
function arrayToMarkdownTable(arr) {
  if (!arr.length) return ''
  const headers = Object.keys(arr[0])
  const headerRow = `| ${headers.join(' | ')} |`
  const separatorRow = `| ${headers.map(() => '---').join(' | ')} |`
  const dataRows = arr.map((row) => `| ${headers.map((h) => String(row[h] ?? '')).join(' | ')} |`)
  return [headerRow, separatorRow, ...dataRows].join('\n')
}

/**
 * Ensure a value is a string — converts objects/arrays to readable text
 */
function ensureString(value) {
  if (typeof value === 'string') return value
  if (value == null) return ''
  if (Array.isArray(value) && value.length && typeof value[0] === 'object') {
    return arrayToMarkdownTable(value)
  }
  if (typeof value === 'object') {
    return JSON.stringify(value, null, 2)
  }
  return String(value)
}

/**
 * Extract text content from event
 */
export function extractTextContent(event) {
  if (!event?.data) return ''
  if (typeof event.data === 'string') return event.data
  const raw = event.data.content || event.data.delta || event.data.text || event.data.chunk || ''
  return ensureString(raw)
}

/**
 * Extract run metadata from event
 * Handles payload differences between Agent events (agent_id) and Team events (team_id)
 * @param {Object} event - The SSE event
 * @returns {Object} Run metadata including run_id, session_id, agent_id, team_id, team_name
 */
export function extractRunMetadata(event) {
  if (!event?.data) return {}

  const data = event.data
  return {
    // Common fields
    runId: data.run_id || null,
    sessionId: data.session_id || null,
    createdAt: data.created_at || null,

    // Agent-specific fields (RunEvent)
    agentId: data.agent_id || null,
    agentName: data.agent_name || null,

    // Team-specific fields (TeamRunEvent)
    teamId: data.team_id || null,
    teamName: data.team_name || null,

    // Model info (present in both)
    model: data.model || null,
    modelProvider: data.model_provider || null,

    // Determine if this is a team or agent event
    isTeamEvent: !!(data.team_id || event.type?.includes('Team')),
  }
}

// Internal team tools that should be hidden from user display
const INTERNAL_TEAM_TOOLS = [
  'delegate_task_to_member',
  'transfer_task_to_member',
  'get_member_information',
]

/**
 * Check if a tool is an internal team tool that should be hidden
 * @param {string} toolName - Name of the tool
 * @returns {boolean}
 */
export function isInternalTeamTool(toolName) {
  if (!toolName) return false
  return INTERNAL_TEAM_TOOLS.some((internal) => toolName.toLowerCase() === internal.toLowerCase())
}

/**
 * Extract tool call info from event
 */
export function extractToolCallInfo(event) {
  if (!event?.data) return null
  const tool = event.data.tool || event.data
  const toolName = tool.tool_name || tool.name || event.data.name

  return {
    toolCallId: tool.tool_call_id || tool.id || event.data.id,
    name: toolName,
    args: tool.tool_args || tool.args || tool.arguments || event.data.arguments || {},
    result: tool.tool_result || tool.result || event.data.result || event.data.output,
    confirmed: tool.confirmed ?? null,
    // Flag to identify internal team tools that should be hidden from display
    isTeamInternal: isInternalTeamTool(toolName),
    // Include member/agent info if present (for team scenarios)
    memberId: tool.member_id || tool.agent_id || event.data.agent_id || null,
    memberName: tool.member_name || tool.agent_name || event.data.agent_name || null,
  }
}

/**
 * Extract reasoning info from event
 */
export function extractReasoningInfo(event) {
  if (!event?.data) return null
  return {
    step: event.data.step || event.data.content || '',
    stepNumber: event.data.step_number || event.data.index,
    isComplete: event.type === AgnoEventType.REASONING_COMPLETED,
  }
}

/**
 * Check if event is content streaming event (agent or team)
 */
export function isContentEvent(event) {
  return [
    AgnoEventType.RUN_CONTENT,
    AgnoEventType.RUN_INTERMEDIATE_CONTENT,
    AgnoEventType.TEAM_RUN_CONTENT,
    AgnoEventType.TEAM_RUN_INTERMEDIATE_CONTENT,
  ].includes(event.type)
}

/**
 * Check if event is tool-related (agent or team)
 */
export function isToolEvent(event) {
  return [
    AgnoEventType.TOOL_CALL_STARTED,
    AgnoEventType.TOOL_CALL_COMPLETED,
    AgnoEventType.TEAM_TOOL_CALL_STARTED,
    AgnoEventType.TEAM_TOOL_CALL_COMPLETED,
  ].includes(event.type)
}

/**
 * Check if event indicates run end (agent or team)
 */
export function isRunEndEvent(event) {
  return [
    AgnoEventType.RUN_COMPLETED,
    AgnoEventType.RUN_ERROR,
    AgnoEventType.RUN_CANCELLED,
    AgnoEventType.TEAM_RUN_COMPLETED,
    AgnoEventType.TEAM_RUN_ERROR,
    AgnoEventType.TEAM_RUN_CANCELLED,
  ].includes(event.type)
}

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Parse timestamp to milliseconds
 */
function parseTimestamp(timestamp) {
  if (!timestamp) return null
  if (typeof timestamp === 'number') {
    return timestamp > 1e12 ? timestamp : timestamp * 1000
  }
  const parsed = new Date(timestamp).getTime()
  return isNaN(parsed) ? null : parsed
}

/**
 * Map API role to internal role
 */
function mapRole(role) {
  if (role === 'assistant') return MessageRole.ASSISTANT
  if (role === 'tool') return MessageRole.TOOL
  return MessageRole.USER
}

// detectToolType is now imported from @/components/ai-chatbot/types

/**
 * Get session ID from session runs events
 */
export function getSessionIdFromRuns(sessionRuns) {
  if (!sessionRuns?.length) return null
  for (const run of sessionRuns) {
    if (run.session_state?.current_session_id) {
      return run.session_state.current_session_id
    }
    const startEvent = run.events?.find(
      (e) => e.event?.includes('RunStarted') || e.event?.includes('TeamRunStarted')
    )
    if (startEvent?.session_id) return startEvent.session_id
  }
  return null
}
