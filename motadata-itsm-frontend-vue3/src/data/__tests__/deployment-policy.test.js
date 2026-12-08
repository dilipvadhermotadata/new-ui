import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

vi.mock('../business-hour', () => ({
  transformBreakTime: vi.fn((dp) => ({ breakTimes: dp.breakTimes || [] })),
  transformBreakTimeForServer: vi.fn((dp) => ({
    breakTimeList: dp.breakTimes || [],
  })),
}))

import {
  transformDeploymentPolicies,
  transformDeploymentPoliciesForServer,
} from '../deployment-policy'

describe('deployment-policy', () => {
  describe('transformDeploymentPolicies', () => {
    it('transforms all fields with timeFrameSet guids', () => {
      const input = {
        id: 1,
        name: 'Default Policy',
        description: 'Default deployment',
        deploymentDays: ['monday', 'tuesday'],
        startHour: 9,
        startMin: 0,
        endHour: 17,
        endMin: 0,
        initiatePolicy: 'immediately',
        rebootPolicy: 'after',
        skipRebootPlolicyIfNotRequired: true,
        showNotification: true,
        stopRebootOrShutDownWhileInstalling: false,
        enableRebootNotification: true,
        allowUserToPostpone: true,
        timeFrameSet: [{ days: 5 }, { days: 10 }],
        rebootNotificationTitle: 'Reboot',
        rebootNotificationMessage: 'System will reboot',
        notificationTitle: 'Patch',
        notificationMessage: 'Patch deploying',
        allowToSkipDeployment: false,
        forceDeploymentDays: 7,
      }
      const result = transformDeploymentPolicies(input)
      expect(result.id).toBe(1)
      expect(result.name).toBe('Default Policy')
      expect(result.timeFrameSet).toHaveLength(2)
      expect(result.timeFrameSet[0].guid).toBe('gen-id')
      expect(result.timeFrameSet[0].days).toBe(5)
      expect(result.breakTimes).toEqual([])
    })
  })

  describe('transformDeploymentPoliciesForServer', () => {
    it('transforms for server with break times', () => {
      const input = {
        name: 'Default Policy',
        description: 'Default deployment',
        deploymentDays: ['monday'],
        startHour: 9,
        startMin: 0,
        endHour: 17,
        endMin: 0,
        initiatePolicy: 'immediately',
        rebootPolicy: 'after',
        skipRebootPlolicyIfNotRequired: true,
        showNotification: true,
        stopRebootOrShutDownWhileInstalling: false,
        enableRebootNotification: true,
        rebootNotificationTitle: 'Reboot',
        rebootNotificationMessage: 'Rebooting',
        notificationTitle: 'Patch',
        notificationMessage: 'Deploying',
        allowToSkipDeployment: false,
        forceDeploymentDays: 7,
        allowUserToPostpone: true,
        timeFrameSet: [{ days: 5 }],
        breakTimes: [{ start: '12:00', end: '13:00' }],
      }
      const result = transformDeploymentPoliciesForServer(input)
      expect(result.name).toBe('Default Policy')
      expect(result.timeFrameSet).toEqual([{ days: 5 }])
      expect(result.breakTimeList).toEqual([
        { start: '12:00', end: '13:00' },
      ])
      // Should not include id
      expect(result).not.toHaveProperty('id')
    })

    it('maps notification and reboot fields for server', () => {
      const input = {
        name: 'Policy',
        deploymentDays: [],
        startHour: 0,
        startMin: 0,
        endHour: 23,
        endMin: 59,
        initiatePolicy: 'scheduled',
        rebootPolicy: 'never',
        skipRebootPlolicyIfNotRequired: false,
        showNotification: false,
        stopRebootOrShutDownWhileInstalling: true,
        enableRebootNotification: false,
        rebootNotificationTitle: 'Title',
        rebootNotificationMessage: 'Msg',
        notificationTitle: 'NTitle',
        notificationMessage: 'NMsg',
        allowToSkipDeployment: true,
        forceDeploymentDays: 3,
        allowUserToPostpone: false,
        timeFrameSet: [],
      }
      const result = transformDeploymentPoliciesForServer(input)
      expect(result.skipRebootPlolicyIfNotRequired).toBe(false)
      expect(result.showNotification).toBe(false)
      expect(result.stopRebootOrShutDownWhileInstalling).toBe(true)
      expect(result.allowToSkipDeployment).toBe(true)
      expect(result.forceDeploymentDays).toBe(3)
      expect(result.allowUserToPostpone).toBe(false)
    })
  })

  describe('transformDeploymentPolicies - additional coverage', () => {
    it('maps all notification and reboot fields', () => {
      const input = {
        id: 2,
        name: 'Policy B',
        description: 'Desc B',
        deploymentDays: ['friday'],
        startHour: 8,
        startMin: 30,
        endHour: 18,
        endMin: 0,
        initiatePolicy: 'scheduled',
        rebootPolicy: 'required',
        skipRebootPlolicyIfNotRequired: true,
        showNotification: false,
        stopRebootOrShutDownWhileInstalling: true,
        enableRebootNotification: false,
        allowUserToPostpone: false,
        timeFrameSet: [],
        rebootNotificationTitle: 'RT',
        rebootNotificationMessage: 'RM',
        notificationTitle: 'NT',
        notificationMessage: 'NM',
        allowToSkipDeployment: true,
        forceDeploymentDays: 5,
      }
      const result = transformDeploymentPolicies(input)
      expect(result.rebootNotificationTitle).toBe('RT')
      expect(result.notificationTitle).toBe('NT')
      expect(result.allowToSkipDeployment).toBe(true)
      expect(result.forceDeploymentDays).toBe(5)
    })
  })
})
