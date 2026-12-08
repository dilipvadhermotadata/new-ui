import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@data/report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => ({ mockedServer: true })),
  transformFlotoSchedule: vi.fn((s) => ({ mockedSchedule: true })),
}))

import {
  transformNetworkScan,
  transformNetworkScanForServer,
} from '@data/network-scan'

describe('network-scan.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformNetworkScan', () => {
    it('transforms network scan with IP range', () => {
      const result = transformNetworkScan({
        id: 1,
        name: 'Scan 1',
        ipRangeType: 'range',
        discoveryStatus: 'active',
        discoveryDisabled: false,
        discoveryLastFiredTime: 1000,
        discoveryNextFireTime: 2000,
        pollingStatus: 'active',
        pollingLastFiredTime: 3000,
        pollingNextFireTime: 4000,
        pollingDisabled: false,
        pingLastFiredTime: 5000,
        pingNextFireTime: 6000,
        pingDisabled: false,
        createdById: 10,
        createdTime: 7000,
        locationId: 20,
        departmentId: 30,
        companyId: 40,
        excludeIpListInScan: ['192.168.1.1', '10.0.0.1'],
        hostResolutionType: 'dns',
        description: 'desc',
        credentialIds: [1, 2],
        pollerId: 5,
        type: 'IpNetworkRest',
        networkType: 'ip_range_network',
        discoverySchedule: { cron: '0 0 * * *' },
        pollingSchedule: { cron: '0 1 * * *' },
        pingSchedule: { cron: '0 2 * * *' },
        discoveryEmails: ['a@b.com'],
        pollingEmails: ['c@d.com'],
        pingEmails: ['e@f.com'],
        addAssetToCmdb: true,
        deleteableOob: true,
        updatebleOob: false,
        ipRangeStart: '192.168.1.1',
        ipRangeEnd: '192.168.1.254',
        authPreference: 'wmi',
      })
      expect(result.id).toBe(1)
      expect(result.lastRunDate).toBe(1000)
      expect(result.createdBy).toBe(10)
      expect(result.createdAt).toBe(7000)
      expect(result.location).toBe(20)
      expect(result.department).toBe(30)
      expect(result.excludeIpListInScan).toBe('192.168.1.1,10.0.0.1')
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.ipRangeStart).toBe('192.168.1.1')
      expect(result.ipRangeEnd).toBe('192.168.1.254')
    })

    it('joins ipList to comma string', () => {
      const result = transformNetworkScan({
        id: 1,
        ipList: ['10.0.0.1', '10.0.0.2'],
      })
      expect(result.ipList).toBe('10.0.0.1,10.0.0.2')
    })

    it('handles empty excludeIpListInScan', () => {
      const result = transformNetworkScan({ id: 1 })
      expect(result.excludeIpListInScan).toBe('')
    })
  })

  describe('transformNetworkScanForServer', () => {
    it('transforms for server with schedules', () => {
      const result = transformNetworkScanForServer({
        name: 'Scan 1',
        ipRangeType: 'range',
        location: 20,
        department: 30,
        excludeIpListInScan: '192.168.1.1,10.0.0.1',
        discoverySchedule: { someKey: 'val' },
        pollingSchedule: { someKey: 'val' },
        pingSchedule: { someKey: 'val' },
        pollerId: 5,
      })
      expect(result.locationId).toBe(20)
      expect(result.departmentId).toBe(30)
      expect(result.excludeIpListInScan).toEqual(['192.168.1.1', '10.0.0.1'])
      expect(result.type).toBe('IpNetworkRest')
      expect(result.networkType).toBe('ip_range_network')
    })

    it('splits ipList string to array', () => {
      const result = transformNetworkScanForServer({
        name: 'Scan',
        ipList: '10.0.0.1,10.0.0.2',
      })
      expect(result.ipList).toEqual(['10.0.0.1', '10.0.0.2'])
    })

    it('skips empty schedules', () => {
      const result = transformNetworkScanForServer({
        name: 'Scan',
        discoverySchedule: {},
        pollingSchedule: {},
        pingSchedule: {},
      })
      expect(result.discoverySchedule).toBeUndefined()
      expect(result.pollingSchedule).toBeUndefined()
      expect(result.pingSchedule).toBeUndefined()
    })

    it('skips schedules when null', () => {
      const result = transformNetworkScanForServer({
        name: 'Scan',
        discoverySchedule: null,
        pollingSchedule: null,
        pingSchedule: null,
      })
      expect(result.discoverySchedule).toBeUndefined()
    })

    it('does not include ipRangeStart/End when absent', () => {
      const result = transformNetworkScanForServer({ name: 'Scan' })
      expect(result).not.toHaveProperty('ipRangeStart')
      expect(result).not.toHaveProperty('ipRangeEnd')
    })

    it('does not include ipList when absent', () => {
      const result = transformNetworkScanForServer({ name: 'Scan' })
      expect(result).not.toHaveProperty('ipList')
    })

    it('does not include excludeIpListInScan when absent', () => {
      const result = transformNetworkScanForServer({ name: 'Scan' })
      expect(result).not.toHaveProperty('excludeIpListInScan')
    })

    it('splits empty excludeIpListInScan string to array with empty string', () => {
      const result = transformNetworkScanForServer({ name: 'Scan', excludeIpListInScan: '' })
      expect(result.excludeIpListInScan).toEqual([''])
    })
  })

  describe('transformNetworkScan - additional branches', () => {
    it('does not include ipRangeStart/End when absent', () => {
      const result = transformNetworkScan({ id: 1 })
      expect(result).not.toHaveProperty('ipRangeStart')
      expect(result).not.toHaveProperty('ipRangeEnd')
    })

    it('does not include ipList when absent', () => {
      const result = transformNetworkScan({ id: 1 })
      expect(result).not.toHaveProperty('ipList')
    })

    it('handles empty discoverySchedule (no call to transformFlotoSchedule)', () => {
      const result = transformNetworkScan({ id: 1 })
      expect(result.discoverySchedule).toEqual({})
      expect(result.pollingSchedule).toEqual({})
      expect(result.pingSchedule).toEqual({})
    })

    it('joins ipList to empty string when empty array', () => {
      const result = transformNetworkScan({ id: 1, ipList: [] })
      expect(result.ipList).toBe('')
    })
  })
})
