import { describe, it, expect, vi } from 'vitest'

vi.mock('moment', () => {
  const mockMoment = vi.fn(() => ({
    valueOf: vi.fn(() => 1704067200000),
  }))
  mockMoment.default = mockMoment
  return { default: mockMoment }
})

vi.mock('../attachment', () => ({
  transformAttachment: vi.fn((a) => ({ ...a, transformed: true })),
}))

import {
  transformRedHatPatch,
  transformRedHatPatchForServer,
  transformRedhatRepos,
} from '../red-hat-patch'

describe('red-hat-patch', () => {
  describe('transformRedHatPatch', () => {
    it('transforms with valid flotoSchedule', () => {
      const input = {
        id: 1,
        url: 'https://rhel.example.com',
        userName: 'admin',
        password: 'secret',
        proxyConfigId: 5,
        refId: 10,
        enableSchedule: true,
        flotoSchedule: { recurringStartHour: 3 },
      }
      const result = transformRedHatPatch(input)
      expect(result).toEqual({
        id: 1,
        url: 'https://rhel.example.com',
        userName: 'admin',
        password: 'secret',
        proxyConfigId: 5,
        refId: 10,
        enableSchedule: true,
        endpointId: undefined,
        repoSyncStatus: undefined,
        lastSyncTime: undefined,
        recurringStartHour: 3,
      })
    })

    it('sets recurringStartHour to 0 when no flotoSchedule', () => {
      const input = {
        flotoSchedule: null,
      }
      const result = transformRedHatPatch(input)
      expect(result.recurringStartHour).toBe(0)
    })

    it('extracts endpointId and repoSyncStatus', () => {
      const input = {
        endpointId: 5,
        repoSyncStatus: 'success',
        flotoSchedule: null,
      }
      const result = transformRedHatPatch(input)
      expect(result.endpointId).toBe(5)
      expect(result.repoSyncStatus).toBe('success')
    })
  })

  describe('transformRedHatPatchForServer', () => {
    it('transforms with recurringStartHour', () => {
      const input = {
        id: 1,
        url: 'https://rhel.example.com',
        userName: 'admin',
        password: 'secret',
        proxyConfigId: 5,
        refId: 10,
        enableSchedule: true,
        recurringStartHour: 3,
      }
      const result = transformRedHatPatchForServer(input)
      expect(result.id).toBe(1)
      expect(result.flotoSchedule).toEqual({
        type: 'FlotoDailyScheduleRest',
        recurringStartHour: 3,
        startAt: 1704067200000,
      })
    })

    it('omits flotoSchedule when recurringStartHour not in input', () => {
      const input = {
        id: 1,
      }
      const result = transformRedHatPatchForServer(input)
      expect(result).not.toHaveProperty('flotoSchedule')
    })

    it('includes endpointId defaulting to 0 when absent', () => {
      const input = { id: 1 }
      const result = transformRedHatPatchForServer(input)
      expect(result.endpointId).toBe(0)
    })
  })

  describe('transformRedhatRepos', () => {
    it('transforms all fields', () => {
      const input = {
        id: 1,
        name: 'RHEL 8 Base',
        majorVersion: '8',
        minorVersion: '6',
        fullPath: '/repos/rhel8',
        uuid: 'abc-123',
        relativePath: 'rhel8/base',
        lastSyncTime: 1704067200000,
        lastSyncStatus: 'success',
        dirPath: '/var/repos/rhel8',
      }
      const result = transformRedhatRepos(input)
      expect(result).toEqual({
        id: 1,
        name: 'RHEL 8 Base',
        majorVersion: '8',
        minorVersion: '6',
        fullPath: '/repos/rhel8',
        uuid: 'abc-123',
        relativePath: 'rhel8/base',
        lastSyncTime: 1704067200000,
        lastSyncStatus: 'success',
        dirPath: '/var/repos/rhel8',
      })
    })
  })
})
