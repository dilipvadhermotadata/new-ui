/**
 * @testType Unit
 * @covers src/modules/patch-management/api/agent-nomination-api.js
 * @description Tests CRUD operations for agent nomination, including fetching nominations,
 * listing available agents, and updating nomination assignments via the HTTP API.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/agent-nomination', () => ({
  transformAgentNomination: vi.fn((d) => ({ ...d, transformed: true })),
}))

import {
  getAgentNominationApi,
  getAgentsApi,
  updateAgentNominationApi,
} from '../agent-nomination-api'

describe('agent-nomination-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAgentNominationApi', () => {
    it('calls POST /agent/nomination/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentNominationApi(10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/agent/nomination/search/byqual',
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 10 }),
        })
      )
    })

    it('returns transformed items and total', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getAgentNominationApi(10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0]).toHaveProperty('transformed', true)
      expect(result.total).toBe(1)
    })

    it('defaults limit to 1000 when undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentNominationApi(undefined, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/agent/nomination/search/byqual',
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000 }),
        })
      )
    })

    it('handles empty objectList gracefully', async () => {
      Api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getAgentNominationApi(10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('getAgentsApi', () => {
    it('calls GET /agent/nomination/supported/computer', async () => {
      Api.get.mockResolvedValueOnce({ supportedAgents: {} })
      await getAgentsApi()
      expect(Api.get).toHaveBeenCalledWith(
        '/agent/nomination/supported/computer',
        expect.objectContaining({ params: {} })
      )
    })

    it('passes type param when provided', async () => {
      Api.get.mockResolvedValueOnce({ supportedAgents: {} })
      await getAgentsApi('workstation')
      expect(Api.get).toHaveBeenCalledWith(
        '/agent/nomination/supported/computer',
        expect.objectContaining({
          params: { type: 'workstation' },
        })
      )
    })

    it('transforms supportedAgents to array of {text, key}', async () => {
      Api.get.mockResolvedValueOnce({
        supportedAgents: { '1': 'Agent-1', '2': 'Agent-2' },
      })
      const result = await getAgentsApi()
      expect(result).toEqual([
        { text: 'Agent-1', key: 1 },
        { text: 'Agent-2', key: 2 },
      ])
    })
  })

  describe('updateAgentNominationApi', () => {
    it('calls PATCH /agent/nomination/:id with endpointId payload', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5, endpointId: 10 })
      await updateAgentNominationApi({ id: 5, endpointId: 10 })
      expect(Api.patch).toHaveBeenCalledWith(
        '/agent/nomination/5',
        { endpointId: 10 },
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      const result = await updateAgentNominationApi({ id: 5, endpointId: 10 })
      expect(result).toHaveProperty('transformed', true)
    })
  })
})
