import { describe, it, expect } from 'vitest'
import { transformAgentNomination } from '@data/agent-nomination'

describe('agent-nomination.js', () => {
  it('maps all fields correctly', () => {
    expect(
      transformAgentNomination({
        id: 1,
        endpointId: 10,
        nominationCategory: 'primary',
        lastSyncTime: 1000,
        nextScanTime: 2000,
        repoSyncStatus: 'synced',
        hostName: 'host01',
      })
    ).toEqual({
      id: 1,
      endpointId: 10,
      nominationCategory: 'primary',
      lastSyncTime: 1000,
      nextScanTime: 2000,
      repoSyncStatus: 'synced',
      hostName: 'host01',
    })
  })
})
