import { describe, it, expect, vi } from 'vitest'

vi.mock('../report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => ({
    ...s,
    scheduleForServer: true,
  })),
  transformFlotoSchedule: vi.fn((t) => ({ scheduleType: 'daily' })),
}))

import {
  transformChromeOsScanForServer,
  tansformChromeOsScan,
} from '../chrome-os-scan'

describe('chrome-os-scan', () => {
  describe('tansformChromeOsScan', () => {
    it('transforms all fields from server', () => {
      const input = {
        id: 1,
        name: 'Chrome OS Scan',
        createdById: 5,
        locationId: 10,
        departmentId: 20,
        credentialId: 3,
        description: 'Scan Chrome devices',
        createdTime: 1704067200000,
        discoveryLastFiredTime: 1704000000000,
        discoveryNextFireTime: 1704100000000,
        pollingLastFiredTime: 1704050000000,
        pollingNextFireTime: 1704150000000,
        pollingDisabled: false,
        discoveryDisabled: false,
        addAssetToCmdb: true,
        pollerId: 7,
        discoverySchedule: { type: 'daily' },
        pollingSchedule: { type: 'weekly' },
      }
      const result = tansformChromeOsScan(input)
      expect(result.id).toBe(1)
      expect(result.createdBy).toBe(5)
      expect(result.location).toBe(10)
      expect(result.department).toBe(20)
      expect(result.lastRunDate).toBe(1704000000000)
      expect(result.nextRunDate).toBe(1704100000000)
      expect(result.discoverySchedule.scheduleType).toBe('daily')
      expect(result.pollingSchedule.scheduleType).toBe('daily')
    })

    it('handles missing schedules', () => {
      const input = {
        id: 2,
        discoverySchedule: null,
        pollingSchedule: null,
      }
      const result = tansformChromeOsScan(input)
      expect(result.discoverySchedule).toEqual({})
      expect(result.pollingSchedule).toEqual({})
    })
  })

  describe('transformChromeOsScanForServer', () => {
    it('transforms for server with schedules', () => {
      const input = {
        name: 'Chrome OS Scan',
        description: 'desc',
        location: 10,
        department: 20,
        credentialId: 3,
        discoveryStatus: 'completed',
        lastRunDate: 1704000000000,
        nextRunDate: 1704100000000,
        discoveryDisabled: false,
        pollingStatus: 'active',
        pollingDisabled: false,
        discoverySchedule: { frequency: 'daily' },
        pollingSchedule: { frequency: 'weekly' },
        discoveryEmails: ['admin@test.com'],
        pollingEmails: ['ops@test.com'],
        addAssetToCmdb: true,
        pollerId: 7,
      }
      const result = transformChromeOsScanForServer(input)
      expect(result.locationId).toBe(10)
      expect(result.departmentId).toBe(20)
      expect(result.type).toBe('ChromeOsNetworkRest')
      expect(result.networkType).toBe('chrome_os_network')
      expect(result.discoverySchedule.scheduleForServer).toBe(true)
      expect(result.pollingSchedule.scheduleForServer).toBe(true)
    })

    it('omits schedules when empty', () => {
      const input = {
        name: 'Scan',
        discoverySchedule: {},
        pollingSchedule: null,
      }
      const result = transformChromeOsScanForServer(input)
      expect(result).not.toHaveProperty('discoverySchedule')
      expect(result).not.toHaveProperty('pollingSchedule')
    })
  })
})
