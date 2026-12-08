import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

import api from '@api'
import { isPortalLogin } from '@utils/auth'
import {
  ENDPOINTS,
  getSessionsApi,
  getSessionApi,
  getSessionRunsApi,
  deleteSessionApi,
  renameSessionApi,
  getAgentRunUrl,
  getTeamRunUrl,
  cancelAgentRunApi,
  cancelTeamRunApi,
  getWsHandshakeTokenApi,
  getWsConnectionUrl,
} from '../api'

describe('api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isPortalLogin.mockReturnValue(false)
  })

  describe('ENDPOINTS', () => {
    it('generates technician portal endpoints', () => {
      expect(ENDPOINTS.SESSIONS()).toBe('ai/v1/sessions')
      expect(ENDPOINTS.SESSION_BY_ID('s1')).toBe('ai/v1/sessions/s1')
      expect(ENDPOINTS.SESSION_RUNS('s1')).toBe('ai/v1/sessions/s1/runs')
      expect(ENDPOINTS.SESSION_RENAME('s1')).toBe('ai/v1/sessions/s1/rename')
      expect(ENDPOINTS.AGENT_RUN('a1')).toBe('ai/v1/agents/a1/runs')
      expect(ENDPOINTS.AGENT_CANCEL('a1', 'r1')).toBe('ai/v1/agents/a1/runs/r1/cancel')
      expect(ENDPOINTS.TEAM_RUN('t1')).toBe('ai/v1/teams/t1/runs')
      expect(ENDPOINTS.TEAM_CANCEL('t1', 'r1')).toBe('ai/v1/teams/t1/runs/r1/cancel')
    })

    it('generates customer portal endpoints', () => {
      isPortalLogin.mockReturnValue(true)
      expect(ENDPOINTS.SESSIONS()).toBe('ai/v1/cportal/sessions')
      expect(ENDPOINTS.AGENT_RUN('a1')).toBe('ai/v1/cportal/agents/a1/runs')
    })

    it('has static WebSocket endpoints', () => {
      expect(ENDPOINTS.WS_HANDSHAKE_TOKEN).toBe('ai/v1/ws/socket/handshake-token')
      expect(ENDPOINTS.WS_AI_SERVICE).toBe('ai/v1/ws')
    })
  })

  describe('getSessionsApi', () => {
    it('calls api.get with correct params when type is provided', async () => {
      await getSessionsApi({ type: 'agent', limit: 10 })
      expect(api.get).toHaveBeenCalledWith(
        'ai/v1/sessions',
        expect.objectContaining({
          params: expect.objectContaining({ type: 'agent', limit: 10 }),
          notify: false,
        })
      )
    })

    it('omits type for unified history (no type passed)', async () => {
      await getSessionsApi()
      const [, opts] = api.get.mock.calls[0]
      expect(opts.params).toEqual({ limit: 20, page: 1 })
      expect(opts.params).not.toHaveProperty('type')
      expect(opts.params).not.toHaveProperty('component_id')
      expect(opts.notify).toBe(false)
    })

    it('omits type when explicitly empty/undefined', async () => {
      await getSessionsApi({ type: undefined, page: 3 })
      const [, opts] = api.get.mock.calls[0]
      expect(opts.params).not.toHaveProperty('type')
      expect(opts.params.page).toBe(3)
    })

    it('adds component_id only when componentId is provided', async () => {
      await getSessionsApi({ componentId: 'cmp-1' })
      const [, opts] = api.get.mock.calls[0]
      expect(opts.params.component_id).toBe('cmp-1')
      expect(opts.params).not.toHaveProperty('type')
    })
  })

  describe('getSessionApi', () => {
    it('calls api.get with session ID', async () => {
      await getSessionApi('s1')
      expect(api.get).toHaveBeenCalledWith(
        'ai/v1/sessions/s1',
        expect.objectContaining({ params: { type: 'agent' } })
      )
    })
  })

  describe('getSessionRunsApi', () => {
    it('calls api.get with session ID', async () => {
      await getSessionRunsApi('s1', { type: 'team' })
      expect(api.get).toHaveBeenCalledWith(
        'ai/v1/sessions/s1/runs',
        expect.objectContaining({ params: { type: 'team' } })
      )
    })
  })

  describe('deleteSessionApi', () => {
    it('calls api.delete', async () => {
      await deleteSessionApi('s1')
      expect(api.delete).toHaveBeenCalledWith('ai/v1/sessions/s1', { notify: false })
    })
  })

  describe('renameSessionApi', () => {
    it('calls api.post with new name', async () => {
      await renameSessionApi('s1', 'New Name')
      expect(api.post).toHaveBeenCalledWith(
        'ai/v1/sessions/s1/rename',
        { session_name: 'New Name' },
        expect.objectContaining({ params: { type: 'agent' } })
      )
    })
  })

  describe('getAgentRunUrl', () => {
    it('returns full API path', () => {
      expect(getAgentRunUrl('a1')).toBe('/api/ai/v1/agents/a1/runs')
    })
  })

  describe('getTeamRunUrl', () => {
    it('returns full API path', () => {
      expect(getTeamRunUrl('t1')).toBe('/api/ai/v1/teams/t1/runs')
    })
  })

  describe('cancelAgentRunApi', () => {
    it('calls api.post', async () => {
      await cancelAgentRunApi('a1', 'r1')
      expect(api.post).toHaveBeenCalledWith(
        'ai/v1/agents/a1/runs/r1/cancel',
        {},
        { notify: false }
      )
    })
  })

  describe('cancelTeamRunApi', () => {
    it('calls api.post', async () => {
      await cancelTeamRunApi('t1', 'r1')
      expect(api.post).toHaveBeenCalledWith(
        'ai/v1/teams/t1/runs/r1/cancel',
        {},
        { notify: false }
      )
    })
  })

  describe('getWsHandshakeTokenApi', () => {
    it('calls api.get', async () => {
      await getWsHandshakeTokenApi()
      expect(api.get).toHaveBeenCalledWith(
        'ai/v1/ws/socket/handshake-token',
        expect.objectContaining({ notify: false })
      )
    })
  })

  describe('getWsConnectionUrl', () => {
    it('generates WebSocket URL from current origin', () => {
      const url = getWsConnectionUrl('token123')
      expect(url).toContain('ws')
      expect(url).toContain('/api/ai/v1/ws?mtdt=token123')
    })
  })
})
