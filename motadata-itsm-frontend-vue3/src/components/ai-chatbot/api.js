/**
 * AI Chatbot API
 * All API calls for AI Chat sessions
 * Uses standard @api client - nginx proxies /api/ai/v1/* to AI service
 * @module ai-chatbot/api
 */

import api from '@api'
import { isPortalLogin } from '@utils/auth'

/**
 * Get API prefix based on current portal context
 * Support portal uses 'ai/v1/cportal', technician portal uses 'ai/v1'
 * @returns {string} API prefix
 */
const getApiPrefix = () => {
  return isPortalLogin() ? 'ai/v1/cportal' : 'ai/v1'
}

/**
 * API Endpoints - dynamic based on portal context
 * WebSocket endpoints are static (no cportal prefix)
 */
export const ENDPOINTS = {
  // Sessions (dynamic - uses cportal for support portal)
  SESSIONS: () => `${getApiPrefix()}/sessions`,
  SESSION_BY_ID: (sessionId) => `${getApiPrefix()}/sessions/${sessionId}`,
  SESSION_RUNS: (sessionId) => `${getApiPrefix()}/sessions/${sessionId}/runs`,
  SESSION_RENAME: (sessionId) => `${getApiPrefix()}/sessions/${sessionId}/rename`,
  // Agent/Team runs (dynamic - uses cportal for support portal)
  AGENT_RUN: (agentId) => `${getApiPrefix()}/agents/${agentId}/runs`,
  AGENT_CANCEL: (agentId, runId) => `${getApiPrefix()}/agents/${agentId}/runs/${runId}/cancel`,
  AGENT_CONTINUE: (agentId, runId) => `${getApiPrefix()}/agents/${agentId}/runs/${runId}/continue`,
  TEAM_RUN: (teamId) => `${getApiPrefix()}/teams/${teamId}/runs`,
  TEAM_CANCEL: (teamId, runId) => `${getApiPrefix()}/teams/${teamId}/runs/${runId}/cancel`,
  TEAM_CONTINUE: (teamId, runId) => `${getApiPrefix()}/teams/${teamId}/runs/${runId}/continue`,
  // WebSocket (static - no cportal prefix, stays same for both portals)
  WS_HANDSHAKE_TOKEN: 'ai/v1/ws/socket/handshake-token',
  WS_AI_SERVICE: 'ai/v1/ws',
}

// =============================================================================
// Session APIs
// =============================================================================

/**
 * Fetch list of sessions. Omit `type` to retrieve unified history across all agents and teams.
 */
export function getSessionsApi(params = {}) {
  const { type, componentId, limit = 20, page = 1 } = params

  return api.get(ENDPOINTS.SESSIONS(), {
    params: {
      ...(type ? { type } : {}),
      limit,
      page,
      ...(componentId ? { component_id: componentId } : {}),
    },
    notify: false,
  })
}

/**
 * Fetch session by ID
 */
export function getSessionApi(sessionId, params = {}) {
  const { type = 'agent' } = params

  return api.get(ENDPOINTS.SESSION_BY_ID(sessionId), {
    params: { type },
    notify: false,
  })
}

/**
 * Fetch session runs
 */
export function getSessionRunsApi(sessionId, params = {}) {
  const { type = 'agent' } = params

  return api.get(ENDPOINTS.SESSION_RUNS(sessionId), {
    params: { type },
    notify: false,
  })
}

/**
 * Delete session
 */
export function deleteSessionApi(sessionId) {
  return api.delete(ENDPOINTS.SESSION_BY_ID(sessionId), {
    notify: false,
  })
}

/**
 * Rename session
 */
export function renameSessionApi(sessionId, sessionName, params = {}) {
  const { type = 'agent' } = params

  return api.post(
    ENDPOINTS.SESSION_RENAME(sessionId),
    { session_name: sessionName },
    {
      params: { type },
      notify: false,
    }
  )
}

// =============================================================================
// Agent/Team Run APIs
// =============================================================================

/**
 * Get agent run URL for SSE streaming
 * Note: SSE uses raw fetch(), not @api client, so needs full /api prefix
 */
export function getAgentRunUrl(agentId) {
  return `/api/${ENDPOINTS.AGENT_RUN(agentId)}`
}

/**
 * Get team run URL for SSE streaming
 * Note: SSE uses raw fetch(), not @api client, so needs full /api prefix
 */
export function getTeamRunUrl(teamId) {
  return `/api/${ENDPOINTS.TEAM_RUN(teamId)}`
}

/**
 * Get the URL that continues a run paused for the user's confirmation (SSE)
 */
export function getRunContinueUrl(type, id, runId) {
  const endpoint =
    type === 'team' ? ENDPOINTS.TEAM_CONTINUE(id, runId) : ENDPOINTS.AGENT_CONTINUE(id, runId)
  return `/api/${endpoint}`
}

/**
 * Cancel agent run
 */
export function cancelAgentRunApi(agentId, runId) {
  return api.post(ENDPOINTS.AGENT_CANCEL(agentId, runId), {}, { notify: false })
}

/**
 * Cancel team run
 */
export function cancelTeamRunApi(teamId, runId) {
  return api.post(ENDPOINTS.TEAM_CANCEL(teamId, runId), {}, { notify: false })
}

// =============================================================================
// WebSocket APIs
// =============================================================================

/**
 * Get WebSocket handshake token
 * @returns {Promise<{token: string}>} Token response
 */
export function getWsHandshakeTokenApi() {
  return api.get(ENDPOINTS.WS_HANDSHAKE_TOKEN, {
    params: { _t: Date.now() }, // Prevent caching
    notify: false,
  })
}

/**
 * Get WebSocket connection URL (uses current origin)
 * Note: WebSocket uses raw connection, not @api client, so needs full /api prefix
 * @param {string} handshakeToken - Token from getWsHandshakeTokenApi
 * @returns {string} Full WebSocket URL
 */
export function getWsConnectionUrl(handshakeToken) {
  // Use current origin, convert http(s) to ws(s)
  const wsBase = window.location.origin.replace(/^http/, 'ws')
  return `${wsBase}/api/${ENDPOINTS.WS_AI_SERVICE}?mtdt=${handshakeToken}`
}
