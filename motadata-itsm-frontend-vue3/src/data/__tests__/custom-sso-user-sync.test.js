import { describe, it, expect, vi } from 'vitest'

vi.mock('@data/report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => ({
    ...s,
    scheduleForServer: true,
  })),
  transformFlotoSchedule: vi.fn((t) => ({ scheduleType: 'daily' })),
}))

import {
  transformCustomSsoUserSync,
  transformCustomSsoUserSyncForServer,
  transformCusotmSsoUserSyncHistory,
} from '../custom-sso-user-sync'

describe('custom-sso-user-sync', () => {
  describe('transformCustomSsoUserSync', () => {
    it('transforms all fields', () => {
      const input = {
        id: 1,
        name: 'SSO Sync',
        notificationEmail: 'admin@test.com',
        disabled: false,
        disabledSchedule: false,
        flotoSchedule: { type: 'daily' },
        pluginActionRest: { pluginIdentifier: 'sso-plugin' },
        lastFiredTime: 1704067200000,
        nextFiredTime: 1704153600000,
        deleteableOob: true,
        updatebleOob: false,
        blockUnFoundUser: true,
        status: 'success',
      }
      const result = transformCustomSsoUserSync(input)
      expect(result.id).toBe(1)
      expect(result.enabled).toBe(true)
      expect(result.enabledSchedule).toBe(true)
      expect(result.scheduleType).toBe('daily')
      expect(result.pluginIdentifier).toBe('sso-plugin')
      expect(result.lastRunDate).toBe(1704067200000)
      expect(result.nextRunDate).toBe(1704153600000)
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.executionStatus).toBe('success')
    })

    it('inverts disabled/disabledSchedule to enabled/enabledSchedule', () => {
      const input = {
        disabled: true,
        disabledSchedule: true,
        pluginActionRest: {},
      }
      const result = transformCustomSsoUserSync(input)
      expect(result.enabled).toBe(false)
      expect(result.enabledSchedule).toBe(false)
    })

    it('handles missing flotoSchedule', () => {
      const input = {
        disabled: false,
        disabledSchedule: false,
        pluginActionRest: {},
      }
      const result = transformCustomSsoUserSync(input)
      expect(result).not.toHaveProperty('scheduleType')
    })
  })

  describe('transformCustomSsoUserSyncForServer', () => {
    it('transforms for server with schedule', () => {
      const input = {
        name: 'SSO Sync',
        notificationEmail: 'admin@test.com',
        enabled: true,
        enabledSchedule: true,
        frequency: 'daily',
        blockUnFoundUser: true,
        pluginIdentifier: 'sso-plugin',
      }
      const result = transformCustomSsoUserSyncForServer(input)
      expect(result.disabled).toBe(false)
      expect(result.disabledSchedule).toBe(false)
      expect(result.flotoSchedule.scheduleForServer).toBe(true)
      expect(result.pluginActionRest).toEqual({
        pluginIdentifier: 'sso-plugin',
        type: 'PluginActionRest',
      })
    })

    it('sets flotoSchedule to null when no frequency', () => {
      const input = { enabled: true, enabledSchedule: true }
      const result = transformCustomSsoUserSyncForServer(input)
      expect(result.flotoSchedule).toBeNull()
    })

    it('keeps flotoSchedule when schedule disabled', () => {
      const input = {
        enabled: true,
        enabledSchedule: false,
        frequency: 'daily',
      }
      const result = transformCustomSsoUserSyncForServer(input)
      expect(result.disabledSchedule).toBe(true)
      expect(result.flotoSchedule.scheduleForServer).toBe(true)
    })

    it('omits pluginActionRest when no pluginIdentifier', () => {
      const input = { enabled: true, enabledSchedule: false }
      const result = transformCustomSsoUserSyncForServer(input)
      expect(result).not.toHaveProperty('pluginActionRest')
    })
  })

  describe('transformCusotmSsoUserSyncHistory', () => {
    it('transforms history fields', () => {
      const input = {
        id: 1,
        type: 'full',
        createdTime: 1704067200000,
        executionTime: 5000,
        totalFetchedUsers: 100,
        totalCreatedUsers: 10,
        totalFailedUsers: 2,
        totalDeletedUsers: 1,
        totalUpdatedUsers: 5,
        totalUnblockedUsers: 3,
      }
      const result = transformCusotmSsoUserSyncHistory(input)
      expect(result).toEqual({
        id: 1,
        type: 'full',
        createdTime: 1704067200000,
        executionTime: 5000,
        totalFetchedUsers: 100,
        totalCreatedUsers: 10,
        totalFailedUsers: 2,
        totalDeletedUsers: 1,
        totalUpdatedUsers: 5,
        totalUnblockUsers: 3,
      })
    })

    it('maps totalUnblockedUsers to totalUnblockUsers', () => {
      const input = { totalUnblockedUsers: 7 }
      const result = transformCusotmSsoUserSyncHistory(input)
      expect(result.totalUnblockUsers).toBe(7)
    })
  })
})
