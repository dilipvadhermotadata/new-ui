import { describe, it, expect, vi } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    get: vi.fn().mockResolvedValue({ totalPenalty: 100 }),
  },
}))

import { getSlaHistory, getSlaTotalPenaltyApi } from '../sla-history-api'
import api from '@/api'

describe('sla-history-api', () => {
  it('getSlaHistory calls api.post and returns items/total', async () => {
    const result = await getSlaHistory('request', 1, 25, 0)
    expect(api.post).toHaveBeenCalledWith(
      'request/1/slahistory/search/byqual',
      {},
      expect.objectContaining({ params: { offset: 0, size: 25 } })
    )
    expect(result).toEqual({ items: [], total: 0 })
  })

  it('getSlaHistory transforms objectList items', async () => {
    api.post.mockResolvedValueOnce({
      objectList: [
        {
          id: 10,
          slaId: 20,
          slaName: 'Test SLA',
          slaType: 'sla',
          target: 'resolution',
          targetStatus: 'running',
          updatedBy: 1,
          elapsedTime: 100,
          dueIn: 200,
          slaPercentage: 50,
          overdue: false,
          startTime: 1000,
          lastPauseTime: null,
          stopTime: null,
          pauseDuration: 0,
          breachedDuration: 0,
          technicianGroup: 1,
          operationalHourType: 'calendar_hours',
          penaltyAmount: 0,
          currencyId: 1,
          updateCount: 1,
          dueBy: 2000,
        },
      ],
      totalCount: 1,
    })
    const result = await getSlaHistory('request', 1)
    expect(result.items).toHaveLength(1)
    expect(result.items[0].id).toBe(10)
    expect(result.items[0].slaName).toBe('Test SLA')
    expect(result.total).toBe(1)
  })

  it('getSlaHistory uses default pageSize and offset', async () => {
    await getSlaHistory('request', 1)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      {},
      expect.objectContaining({ params: { offset: 0, size: 1000 } })
    )
  })

  it('getSlaTotalPenaltyApi calls api.get', async () => {
    await getSlaTotalPenaltyApi('request', 1)
    expect(api.get).toHaveBeenCalledWith('request/1/slahistory/totalpenalty')
  })
})
