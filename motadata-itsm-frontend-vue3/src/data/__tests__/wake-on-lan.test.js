import { describe, it, expect, vi } from 'vitest'

vi.mock('@data/report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => ({
    ...s,
    scheduleForServer: true,
  })),
  transformFlotoSchedule: vi.fn(() => ({ scheduleType: 'daily' })),
}))

import {
  transformWOLSettings,
  transformWOLSettingsForServer,
  transformWOLSchedulerForList,
  transformWOLSchedulerForServer,
  transformWOLScheduler,
  transformComputerForList,
} from '../wake-on-lan'

describe('wake-on-lan', () => {
  describe('transformWOLSettings', () => {
    it('transforms settings', () => {
      expect(transformWOLSettings({ bootTime: 30, port: 9 })).toEqual({
        bootTime: 30,
        port: 9,
      })
    })
  })

  describe('transformWOLSettingsForServer', () => {
    it('transforms for server', () => {
      expect(transformWOLSettingsForServer({ bootTime: 30, port: 9 })).toEqual({
        bootTime: 30,
        port: 9,
      })
    })
  })

  describe('transformWOLSchedulerForList', () => {
    it('transforms with schedule', () => {
      const input = {
        id: 1,
        name: 'Daily WOL',
        disabled: false,
        lastFiredTime: 1704067200000,
        nextFireTime: 1704153600000,
        flotoSchedule: { type: 'daily' },
      }
      const result = transformWOLSchedulerForList(input)
      expect(result.id).toBe(1)
      expect(result.enabled).toBe(true)
      expect(result.flotoSchedule.scheduleType).toBe('daily')
    })

    it('handles missing flotoSchedule', () => {
      const input = { id: 2, disabled: true, flotoSchedule: null }
      const result = transformWOLSchedulerForList(input)
      expect(result.enabled).toBe(false)
      expect(result.flotoSchedule).toEqual({})
    })
  })

  describe('transformWOLSchedulerForServer', () => {
    it('transforms with schedule', () => {
      const input = {
        name: 'Daily WOL',
        description: 'desc',
        lastFiredTime: 1704067200000,
        nextFireTime: 1704153600000,
        flotoSchedule: { frequency: 'daily' },
        targetComputerList: [1, 2],
      }
      const result = transformWOLSchedulerForServer(input)
      expect(result.flotoSchedule.scheduleForServer).toBe(true)
      expect(result.targetComputerList).toEqual([1, 2])
    })

    it('omits flotoSchedule when empty', () => {
      const input = { name: 'Test', flotoSchedule: {} }
      const result = transformWOLSchedulerForServer(input)
      expect(result).not.toHaveProperty('flotoSchedule')
    })
  })

  describe('transformWOLScheduler', () => {
    it('transforms full scheduler', () => {
      const input = {
        id: 1,
        name: 'WOL',
        enabled: true,
        description: 'desc',
        lastFiredTime: 1704067200000,
        nextFireTime: 1704153600000,
        flotoSchedule: { type: 'daily' },
        targetComputerList: [1],
      }
      const result = transformWOLScheduler(input)
      expect(result.disabled).toBe(false)
      expect(result.flotoSchedule.scheduleType).toBe('daily')
    })
  })

  describe('transformComputerForList', () => {
    it('transforms WOL computer fields', () => {
      const input = {
        assetId: 1,
        assetTypeId: 10,
        assetName: 'Desktop',
        ipAddress: '192.168.1.1',
        hostName: 'desktop01',
        macAddress: 'AA:BB:CC:DD:EE:FF',
        subnetMask: '255.255.255.0',
        wolRemark: 'OK',
        wolStatus: 'success',
        lastUpdatedOn: 1704067200000,
      }
      const result = transformComputerForList(input)
      expect(result.id).toBe(1)
      expect(result.name).toBe('Desktop')
      expect(result.macAddress).toBe('AA:BB:CC:DD:EE:FF')
    })

    it('maps all fields including subnetMask, wolRemark, wolStatus', () => {
      const input = {
        assetId: 5,
        assetTypeId: 20,
        assetName: 'Laptop',
        ipAddress: '10.0.0.1',
        hostName: 'laptop01',
        macAddress: 'FF:EE:DD:CC:BB:AA',
        subnetMask: '255.255.0.0',
        wolRemark: 'Timeout',
        wolStatus: 'failed',
        lastUpdatedOn: 1234567890,
      }
      const result = transformComputerForList(input)
      expect(result.assetTypeId).toBe(20)
      expect(result.ipAddress).toBe('10.0.0.1')
      expect(result.hostName).toBe('laptop01')
      expect(result.subnetMask).toBe('255.255.0.0')
      expect(result.wolRemark).toBe('Timeout')
      expect(result.wolStatus).toBe('failed')
      expect(result.lastUpdatedOn).toBe(1234567890)
    })
  })

  describe('transformWOLScheduler - missing flotoSchedule', () => {
    it('handles null flotoSchedule', () => {
      const input = {
        id: 3,
        name: 'WOL No Schedule',
        enabled: false,
        description: 'no schedule',
        flotoSchedule: null,
        targetComputerList: [],
      }
      const result = transformWOLScheduler(input)
      expect(result.disabled).toBe(true)
      expect(result.flotoSchedule).toEqual({})
    })
  })

  describe('transformWOLSchedulerForServer - null flotoSchedule', () => {
    it('omits flotoSchedule when null', () => {
      const input = { name: 'Test', flotoSchedule: null }
      const result = transformWOLSchedulerForServer(input)
      expect(result).not.toHaveProperty('flotoSchedule')
    })
  })
})
