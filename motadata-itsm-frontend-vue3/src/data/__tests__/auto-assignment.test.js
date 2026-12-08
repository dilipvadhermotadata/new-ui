import { describe, it, expect } from 'vitest'
import {
  transformAutoAssignemnt,
  transformAutoAssignemntForServer,
} from '../auto-assignment'

describe('auto-assignment', () => {
  describe('transformAutoAssignemnt', () => {
    it('transforms roundrobin strategy', () => {
      const input = {
        strategy: 'roundrobin',
        onlyLoggedIn: true,
        exclusionIds: [1, 2],
      }
      const result = transformAutoAssignemnt(input)
      expect(result).toEqual({
        strategy: 'roundrobin',
        onlyLoggedIn: true,
        roundRobin: { excludedTechnicians: [1, 2] },
        smartBalance: {},
      })
    })

    it('transforms smartbalance strategy', () => {
      const input = {
        strategy: 'smartbalance',
        onlyLoggedIn: false,
        exclusionIds: [3, 4],
      }
      const result = transformAutoAssignemnt(input)
      expect(result).toEqual({
        strategy: 'smartbalance',
        onlyLoggedIn: false,
        roundRobin: {},
        smartBalance: { excludedTechnicians: [3, 4] },
      })
    })

    it('returns empty objects for unknown strategy', () => {
      const input = { strategy: 'manual', onlyLoggedIn: false }
      const result = transformAutoAssignemnt(input)
      expect(result.roundRobin).toEqual({})
      expect(result.smartBalance).toEqual({})
    })
  })

  describe('transformAutoAssignemntForServer', () => {
    it('transforms roundrobin for server', () => {
      const input = {
        strategy: 'roundrobin',
        onlyLoggedIn: true,
        roundRobin: { excludedTechnicians: [1, 2] },
      }
      const result = transformAutoAssignemntForServer(input)
      expect(result).toEqual({
        strategy: 'roundrobin',
        onlyLoggedIn: true,
        exclusionIds: [1, 2],
      })
    })

    it('transforms smartbalance for server', () => {
      const input = {
        strategy: 'smartbalance',
        onlyLoggedIn: false,
        smartBalance: { excludedTechnicians: [3, 4] },
      }
      const result = transformAutoAssignemntForServer(input)
      expect(result).toEqual({
        strategy: 'smartbalance',
        onlyLoggedIn: false,
        exclusionIds: [3, 4],
      })
    })

    it('does not spread extra fields for unknown strategy', () => {
      const input = { strategy: 'manual', onlyLoggedIn: false }
      const result = transformAutoAssignemntForServer(input)
      expect(result).toEqual({
        strategy: 'manual',
        onlyLoggedIn: false,
      })
    })
  })
})
