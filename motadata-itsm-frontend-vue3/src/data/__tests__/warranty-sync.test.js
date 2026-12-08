import { describe, it, expect, vi } from 'vitest'

vi.mock('@data/qualification', () => ({
  transformQualification: vi.fn((q) => ({ ...q, qualTransformed: true })),
  transformQualificationForServer: vi.fn((q) => ({
    ...q,
    qualForServer: true,
  })),
}))

vi.mock('@data/report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => ({
    ...s,
    scheduleForServer: true,
  })),
  transformFlotoSchedule: vi.fn(() => ({ scheduleType: 'daily' })),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => `enc_${v}`),
  getDecryptedPassword: vi.fn((v) => (v ? v.replace('enc_', '') : v)),
}))

import {
  transformWarrantySync,
  transformWarrantySyncForServer,
  transformWarrantySyncHistory,
  transformWarrantySyncFailedDevices,
} from '../warranty-sync'

describe('warranty-sync', () => {
  describe('transformWarrantySync', () => {
    it('transforms all fields', () => {
      const input = {
        id: 1,
        name: 'Dell Warranty',
        description: 'Dell warranty sync',
        disabled: false,
        proxyConfigId: 5,
        qualification: { groups: [{ id: 1 }] },
        apiVendor: 'dell',
        clientId: 'enc_client123',
        clientSecret: 'enc_secret456',
        syncFor: 'all',
        schedularDisabled: false,
        notifyEmails: ['admin@test.com'],
        notifyGroupIds: [1],
        notifyUserIds: [2],
        syncSchedule: { type: 'daily' },
      }
      const result = transformWarrantySync(input)
      expect(result.enabled).toBe(true)
      expect(result.clientId).toBe('client123')
      expect(result.clientSecret).toBe('secret456')
      expect(result.schedularEnabled).toBe(true)
      expect(result.qualifications.qualTransformed).toBe(true)
      expect(result.syncSchedule.scheduleType).toBe('daily')
    })

    it('handles missing syncSchedule', () => {
      const input = {
        disabled: true,
        schedularDisabled: true,
        qualification: null,
        syncSchedule: null,
      }
      const result = transformWarrantySync(input)
      expect(result.syncSchedule).toEqual({})
    })
  })

  describe('transformWarrantySyncForServer', () => {
    it('transforms for server', () => {
      const input = {
        id: 1,
        name: 'Dell Warranty',
        description: 'desc',
        proxyConfigId: 5,
        qualifications: { groups: [{ id: 1 }] },
        apiVendor: 'dell',
        clientId: 'client123',
        clientSecret: 'secret456',
        syncFor: 'all',
        schedularEnabled: true,
        notifyEmails: ['admin@test.com'],
        notifyGroupIds: [1],
        notifyUserIds: [2],
        syncSchedule: { frequency: 'daily' },
        enabled: true,
      }
      const result = transformWarrantySyncForServer(input)
      expect(result.clientId).toBe('enc_client123')
      expect(result.clientSecret).toBe('enc_secret456')
      expect(result.schedularDisabled).toBe(false)
      expect(result.disabled).toBe(false)
      expect(result.qualification.qualForServer).toBe(true)
      expect(result.syncSchedule.scheduleForServer).toBe(true)
    })

    it('omits syncSchedule when empty', () => {
      const input = {
        qualifications: {},
        syncSchedule: {},
        enabled: true,
        schedularEnabled: true,
      }
      const result = transformWarrantySyncForServer(input)
      expect(result).not.toHaveProperty('syncSchedule')
    })
  })

  describe('transformWarrantySyncHistory', () => {
    it('transforms history fields', () => {
      const input = {
        id: 1,
        syncDate: '2025-01-01',
        devicesProcessed: 100,
        devicesFailed: 5,
        devicesSkipped: 3,
        devicesUpdated: 92,
        status: 'completed',
      }
      expect(transformWarrantySyncHistory(input)).toEqual(input)
    })
  })

  describe('transformWarrantySyncFailedDevices', () => {
    it('transforms failed device fields', () => {
      const input = {
        id: 1,
        deviceName: 'Server A',
        errorMessage: 'API timeout',
      }
      expect(transformWarrantySyncFailedDevices(input)).toEqual(input)
    })
  })

  describe('transformWarrantySync - additional coverage', () => {
    it('sets clientId to undefined when clientId is falsy', () => {
      const input = {
        disabled: false,
        schedularDisabled: false,
        qualification: null,
        clientId: null,
        clientSecret: null,
        syncSchedule: null,
      }
      const result = transformWarrantySync(input)
      expect(result.clientId).toBeUndefined()
      expect(result.clientSecret).toBeUndefined()
    })

    it('maps all notification fields', () => {
      const input = {
        disabled: false,
        schedularDisabled: false,
        notifyEmails: ['a@b.com'],
        notifyGroupIds: [1],
        notifyUserIds: [2],
        syncSchedule: null,
      }
      const result = transformWarrantySync(input)
      expect(result.notifyEmails).toEqual(['a@b.com'])
      expect(result.notifyGroupIds).toEqual([1])
      expect(result.notifyUserIds).toEqual([2])
    })
  })

  describe('transformWarrantySyncForServer - additional coverage', () => {
    it('sets clientId and clientSecret to undefined when falsy', () => {
      const input = {
        qualifications: {},
        clientId: null,
        clientSecret: null,
        syncSchedule: {},
        enabled: true,
        schedularEnabled: false,
      }
      const result = transformWarrantySyncForServer(input)
      expect(result.clientId).toBeUndefined()
      expect(result.clientSecret).toBeUndefined()
    })

    it('maps all notification fields for server', () => {
      const input = {
        qualifications: {},
        notifyEmails: ['x@y.com'],
        notifyGroupIds: [3],
        notifyUserIds: [4],
        syncSchedule: {},
        enabled: false,
        schedularEnabled: false,
      }
      const result = transformWarrantySyncForServer(input)
      expect(result.notifyEmails).toEqual(['x@y.com'])
      expect(result.notifyGroupIds).toEqual([3])
      expect(result.notifyUserIds).toEqual([4])
      expect(result.disabled).toBe(true)
    })
  })
})
