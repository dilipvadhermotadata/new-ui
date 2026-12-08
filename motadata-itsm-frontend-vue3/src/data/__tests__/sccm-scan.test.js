import { describe, it, expect, vi } from 'vitest'

vi.mock('@data/report', () => ({
  transformFlotoSchedule: vi.fn((s) => ({ frequency: 'daily', ...s })),
  tranformFlotoScheduleForServer: vi.fn((s) => ({ type: 'FlotoDailyScheduleRest', ...s })),
}))

import { transformSccmScan, transformSccmScanForServer } from '@data/sccm-scan'

describe('sccm-scan.js', () => {
  describe('transformSccmScan', () => {
    it('transforms sccm scan with schedules', () => {
      const result = transformSccmScan({
        id: 1,
        name: 'SCCM Scan 1',
        authenticationType: 'windows',
        userName: 'admin',
        password: 'pass',
        dbName: 'sccm_db',
        port: 1433,
        hostName: 'host1',
        domainName: 'domain.com',
        discoveryStatus: 'running',
        discoveryDisabled: false,
        discoveryLastFiredTime: 1000,
        discoveryNextFireTime: 2000,
        pollingStatus: 'idle',
        pollingDisabled: true,
        pollingLastFiredTime: 3000,
        pollingNextFireTime: 4000,
        description: 'desc',
        locationId: 5,
        departmentId: 6,
        companyId: 7,
        createdById: 8,
        createdTime: 9000,
        pollingEmails: ['a@b.com'],
        discoveryEmails: ['c@d.com'],
        addAssetToCmdb: true,
        discoverySchedule: { type: 'FlotoDailyScheduleRest' },
        pollingSchedule: { type: 'FlotoWeeklyScheduleRest' },
        type: 'SCCMNetworkRest',
        networkType: 'sccm_network',
        deleteableOob: true,
        updatebleOob: false,
        pollerId: 10,
      })
      expect(result.id).toBe(1)
      expect(result.name).toBe('SCCM Scan 1')
      expect(result.lastRunDate).toBe(1000)
      expect(result.nextRunDate).toBe(2000)
      expect(result.pollingLastRunDate).toBe(3000)
      expect(result.location).toBe(5)
      expect(result.department).toBe(6)
      expect(result.createdAt).toBe(9000)
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.discoverySchedule).toBeDefined()
      expect(result.pollingSchedule).toBeDefined()
    })

    it('handles missing schedules', () => {
      const result = transformSccmScan({ id: 1 })
      expect(result.discoverySchedule).toEqual({})
      expect(result.pollingSchedule).toEqual({})
    })
  })

  describe('transformSccmScanForServer', () => {
    it('transforms for server with schedules', () => {
      const result = transformSccmScanForServer({
        name: 'SCCM Scan 1',
        authenticationType: 'windows',
        location: 5,
        department: 6,
        companyId: 7,
        discoverySchedule: { frequency: 'daily' },
        pollingSchedule: { frequency: 'weekly' },
        pollerId: 10,
      })
      expect(result.name).toBe('SCCM Scan 1')
      expect(result.locationId).toBe(5)
      expect(result.departmentId).toBe(6)
      expect(result.type).toBe('SCCMNetworkRest')
      expect(result.networkType).toBe('sccm_network')
      expect(result.discoverySchedule).toBeDefined()
      expect(result.pollingSchedule).toBeDefined()
    })

    it('omits empty schedules', () => {
      const result = transformSccmScanForServer({
        name: 'SCCM Scan 1',
        discoverySchedule: {},
        pollingSchedule: null,
      })
      expect(result.discoverySchedule).toBeUndefined()
      expect(result.pollingSchedule).toBeUndefined()
    })
  })
})
