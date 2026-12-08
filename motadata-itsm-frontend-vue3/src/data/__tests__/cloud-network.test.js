import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@data/report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => ({ mockedServer: true })),
  transformFlotoSchedule: vi.fn((s) => ({ mockedSchedule: true })),
}))

import {
  transformCloudNetwork,
  transformCloudNetworkForServer,
} from '@data/cloud-network'

describe('cloud-network.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformCloudNetwork', () => {
    it('transforms server cloud network to client format', () => {
      const result = transformCloudNetwork({
        id: 1,
        name: 'AWS',
        cloudType: 'aws',
        discoveryLastFiredTime: 1000,
        discoveryNextFireTime: 2000,
        pollingLastFiredTime: 3000,
        pollingNextFireTime: 4000,
        createdById: 10,
        createdTime: 5000,
        locationId: 20,
        departmentId: 30,
        excludeIpListInScan: ['192.168.1.1', '10.0.0.1'],
        deleteableOob: true,
        updatebleOob: false,
        discoverySchedule: { cron: '0 0 * * *' },
        pollingSchedule: { cron: '0 12 * * *' },
      })
      expect(result.id).toBe(1)
      expect(result.lastRunDate).toBe(1000)
      expect(result.nextRunDate).toBe(2000)
      expect(result.createdBy).toBe(10)
      expect(result.createdAt).toBe(5000)
      expect(result.location).toBe(20)
      expect(result.department).toBe(30)
      expect(result.excludeIpListInScan).toBe('192.168.1.1,10.0.0.1')
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
    })

    it('handles null excludeIpListInScan', () => {
      const result = transformCloudNetwork({ excludeIpListInScan: null })
      expect(result.excludeIpListInScan).toBe('')
    })

    it('includes ipList when present', () => {
      const result = transformCloudNetwork({ ipList: ['1.1.1.1', '2.2.2.2'] })
      expect(result.ipList).toBe('1.1.1.1,2.2.2.2')
    })

    it('omits ipList when not in source', () => {
      const result = transformCloudNetwork({ name: 'test' })
      expect(result).not.toHaveProperty('ipList')
    })

    it('returns empty schedule when null', () => {
      const result = transformCloudNetwork({ discoverySchedule: null, pollingSchedule: null })
      expect(result.discoverySchedule).toEqual({})
      expect(result.pollingSchedule).toEqual({})
    })
  })

  describe('transformCloudNetworkForServer', () => {
    it('transforms client to server format', () => {
      const result = transformCloudNetworkForServer({
        name: 'AWS',
        lastRunDate: 1000,
        nextRunDate: 2000,
        location: 20,
        department: 30,
        discoverySchedule: { key: 'val' },
        pollingSchedule: { key: 'val2' },
      })
      expect(result.locationId).toBe(20)
      expect(result.departmentId).toBe(30)
      expect(result.discoveryLastFiredTime).toBe(1000)
      expect(result.discoverySchedule.mockedServer).toBe(true)
    })

    it('omits schedules when empty', () => {
      const result = transformCloudNetworkForServer({
        discoverySchedule: {},
        pollingSchedule: null,
      })
      expect(result).not.toHaveProperty('discoverySchedule')
      expect(result).not.toHaveProperty('pollingSchedule')
    })

    it('splits ipList string to array', () => {
      const result = transformCloudNetworkForServer({ ipList: '1.1.1.1,2.2.2.2' })
      expect(result.ipList).toEqual(['1.1.1.1', '2.2.2.2'])
    })
  })
})
