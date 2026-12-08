import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@data/report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => ({ mockedServer: true })),
  transformFlotoSchedule: vi.fn((s) => ({ mockedSchedule: true })),
}))

import {
  transformDomainScan,
  transformDomainScanForServer,
} from '@data/domain-scan'

describe('domain-scan.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformDomainScan', () => {
    it('transforms server domain scan to client format', () => {
      const result = transformDomainScan({
        id: 1,
        name: 'Domain Scan 1',
        domainControllerName: 'dc1',
        username: 'admin',
        password: 'pass',
        domainName: 'test.local',
        discoveryLastFiredTime: 1000,
        discoveryNextFireTime: 2000,
        createdById: 10,
        createdTime: 5000,
        locationId: 20,
        departmentId: 30,
        usedById: 40,
        departmentFieldAD: 'dept_field',
        locationFieldAD: 'loc_field',
        usedByFieldAD: '',
        excludeIpListInScan: ['192.168.1.1'],
        deleteableOob: true,
        updatebleOob: false,
        discoverySchedule: { cron: '0 0 * * *' },
      })
      expect(result.id).toBe(1)
      expect(result.userName).toBe('admin')
      expect(result.lastRunDate).toBe(1000)
      expect(result.createdBy).toBe(10)
      expect(result.location).toBe(20)
      expect(result.department).toBe(30)
      expect(result.departmentToggle).toBe(true)
      expect(result.locationToggle).toBe(true)
      expect(result.usedbyToggle).toBe(false)
      expect(result.excludeIpListInScan).toBe('192.168.1.1')
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
    })
  })

  describe('transformDomainScanForServer', () => {
    it('transforms client to server format', () => {
      const result = transformDomainScanForServer({
        name: 'Scan',
        userName: 'admin',
        lastRunDate: 1000,
        nextRunDate: 2000,
        location: 20,
        department: 30,
        usedBy: 40,
        departmentToggle: true,
        departmentFieldAD: 'dept',
        createdepartment: true,
        locationToggle: false,
        locationFieldAD: '',
        usedbyToggle: false,
        usedByFieldAD: '',
        excludeIpListInScan: '192.168.1.1,10.0.0.1',
        discoverySchedule: { key: 'val' },
        pollingSchedule: {},
        pollerId: 5,
        companyId: 10,
      })
      expect(result.username).toBe('admin')
      expect(result.locationId).toBe(20)
      expect(result.departmentId).toBe(30)
      expect(result.type).toBe('DomainNetworkRest')
      expect(result.networkType).toBe('domain_network')
      expect(result.excludeIpListInScan).toEqual(['192.168.1.1', '10.0.0.1'])
      expect(result.departmentFieldAD).toBe('dept')
      expect(result.locationFieldAD).toBe('')
    })
  })
})
