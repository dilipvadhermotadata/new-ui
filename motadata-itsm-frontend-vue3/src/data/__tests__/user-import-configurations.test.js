import { describe, it, expect, vi } from 'vitest'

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
  transformSsoUserImportConfigurations,
  transformSsoUserImportConfigurationsForServer,
  transformSsoUserImportHistory,
} from '../user-import-configurations'

describe('user-import-configurations', () => {
  describe('transformSsoUserImportConfigurations', () => {
    it('transforms all fields', () => {
      const input = {
        id: 1,
        name: 'Azure AD Import',
        clientId: 'enc_client123',
        clientSecret: 'enc_secret456',
        tenantId: 'tenant-id',
        userFilter: 'all',
        groupFilter: 'group1',
        realms: ['realm1'],
        attributes: [{ key: 'email' }],
        notificationEmail: 'admin@test.com',
        disabled: false,
        ssoProvider: 'azure_ad',
        ssoConfigId: 5,
        disabledSchedule: false,
        flotoSchedule: { type: 'daily' },
        lastFiredTime: 1704067200000,
        nextFiredTime: 1704153600000,
        deleteableOob: true,
        updatebleOob: false,
        proxyConfigId: 3,
        blockUnFoundUser: true,
        status: 'success',
      }
      const result = transformSsoUserImportConfigurations(input)
      expect(result.id).toBe(1)
      expect(result.clientId).toBe('client123')
      expect(result.clientSecret).toBe('secret456')
      expect(result.enabled).toBe(true)
      expect(result.enabledSchedule).toBe(true)
      expect(result.scheduleType).toBe('daily')
      expect(result.lastRunDate).toBe(1704067200000)
      expect(result.executionStatus).toBe('success')
    })

    it('sets clientId/clientSecret to undefined when falsy', () => {
      const input = { clientId: null, clientSecret: '', disabled: false, disabledSchedule: false }
      const result = transformSsoUserImportConfigurations(input)
      expect(result.clientId).toBeUndefined()
      expect(result.clientSecret).toBeUndefined()
    })
  })

  describe('transformSsoUserImportConfigurationsForServer', () => {
    it('transforms for server with encryption', () => {
      const input = {
        name: 'Azure AD Import',
        clientId: 'client123',
        clientSecret: 'secret456',
        tenantId: 'tenant-id',
        enabled: true,
        enabledSchedule: true,
        frequency: 'daily',
        ssoProvider: 'azure_ad',
        ssoConfigId: 5,
        blockUnFoundUser: true,
        proxyConfigId: 3,
      }
      const result = transformSsoUserImportConfigurationsForServer(input)
      expect(result.clientId).toBe('enc_client123')
      expect(result.clientSecret).toBe('enc_secret456')
      expect(result.disabled).toBe(false)
      expect(result.disabledSchedule).toBe(false)
      expect(result.flotoSchedule.scheduleForServer).toBe(true)
    })

    it('sets flotoSchedule to null when no frequency', () => {
      const input = { enabled: true, enabledSchedule: true }
      const result = transformSsoUserImportConfigurationsForServer(input)
      expect(result.flotoSchedule).toBeNull()
    })

    it('keeps flotoSchedule when schedule disabled', () => {
      const input = { enabled: true, enabledSchedule: false, frequency: 'daily' }
      const result = transformSsoUserImportConfigurationsForServer(input)
      expect(result.disabledSchedule).toBe(true)
      expect(result.flotoSchedule.scheduleForServer).toBe(true)
    })
  })

  describe('transformSsoUserImportHistory', () => {
    it('transforms history fields', () => {
      const input = {
        id: 1,
        createdTime: 1704067200000,
        executionTime: 5000,
        totalFetchedUsers: 100,
        totalCreatedUsers: 10,
        totalFailedUsers: 2,
        totalDeletedUsers: 1,
        totalUpdatedUsers: 5,
        totalUnblockedUsers: 3,
        ssoProvider: 'azure_ad',
      }
      const result = transformSsoUserImportHistory(input)
      expect(result.totalUnblockUsers).toBe(3)
      expect(result.ssoProvider).toBe('azure_ad')
    })
  })
})
