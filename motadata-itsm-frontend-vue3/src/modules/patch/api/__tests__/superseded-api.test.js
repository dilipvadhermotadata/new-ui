import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: { get: vi.fn() },
}))

vi.mock('@api', () => ({ default: mockApi }))

import { transformSuperseded, getSupersededApi, getSupersededByApi } from '../superseded-api'

describe('superseded-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformSuperseded', () => {
    it('maps data fields, including release date/category/severity, and sets isExpanded to false', () => {
      const result = transformSuperseded({
        uuid: 'abc',
        kbId: 'KB001',
        title: 'Test Patch',
        supersedesString: 'KB000',
        releaseDate: 1704067200000,
        category: 'security_updates',
        severity: 'critical',
      })
      expect(result).toEqual({
        uuid: 'abc',
        kbId: 'KB001',
        title: 'Test Patch',
        releaseDate: 1704067200000,
        category: 'security_updates',
        severity: 'critical',
        supersedesString: 'KB000',
        isExpanded: false,
      })
    })
  })

  describe('getSupersededApi', () => {
    it('gets /patch/superseded/:uuid and transforms items', async () => {
      mockApi.get.mockResolvedValue([
        { uuid: 'u1', kbId: 'KB001', title: 'T1', supersedesString: '' },
      ])
      const result = await getSupersededApi('u1')
      expect(mockApi.get).toHaveBeenCalledWith('/patch/superseded/u1')
      expect(result.items).toHaveLength(1)
      expect(result.items[0].isExpanded).toBe(false)
    })

    it('returns empty items when response is empty array', async () => {
      mockApi.get.mockResolvedValue([])
      const result = await getSupersededApi('u2')
      expect(result.items).toEqual([])
    })
  })

  describe('getSupersededByApi', () => {
    it('gets /patch/supersededBy/:uuid and transforms items', async () => {
      mockApi.get.mockResolvedValue([
        { uuid: 'u3', kbId: 'KB002', title: 'T2', supersedesString: 'KB001' },
      ])
      const result = await getSupersededByApi('u3')
      expect(mockApi.get).toHaveBeenCalledWith('/patch/supersededBy/u3')
      expect(result.items[0].kbId).toBe('KB002')
      expect(result.items[0].isExpanded).toBe(false)
    })
  })
})
