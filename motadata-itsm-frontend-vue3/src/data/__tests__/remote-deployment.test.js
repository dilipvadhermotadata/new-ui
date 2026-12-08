import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@data/qualification', () => ({
  transformQualification: vi.fn((q) => ({ groups: [], operators: [], ...q })),
  transformQualificationForServer: vi.fn((q) => q),
}))
vi.mock('@data/user', () => ({
  transformUserForVuex: vi.fn((u) => ({ ...u, transformed: true })),
}))

import {
  transformComputerScopeRests,
  transformComputerScopeRestsForServer,
  transformRemoteDeploymentForList,
  transformRemoteDeploymentForDetail,
  transformRemoteDeploymentForServer,
} from '@data/remote-deployment'

describe('remote-deployment.js', () => {
  describe('transformComputerScopeRests', () => {
    it('transforms computer scope rests', () => {
      const result = transformComputerScopeRests([
        {
          remoteOfficeId: 1,
          inclusionQual: { groups: [], operators: [] },
          exlusionQual: { groups: [], operators: [] },
        },
      ])
      expect(result).toHaveLength(1)
      expect(result[0].remoteOfficeId).toBe(1)
      expect(result[0].inclusionQualifications).toBeDefined()
    })

    it('handles null input', () => {
      expect(transformComputerScopeRests(null)).toEqual([])
    })
  })

  describe('transformComputerScopeRestsForServer', () => {
    it('transforms for server', () => {
      const result = transformComputerScopeRestsForServer([
        {
          remoteOfficeId: 1,
          inclusionQualifications: { groups: [] },
          exlusionQualifications: { groups: [] },
        },
      ])
      expect(result).toHaveLength(1)
      expect(result[0].remoteOfficeId).toBe(1)
    })

    it('handles null qualifications', () => {
      const result = transformComputerScopeRestsForServer([{ remoteOfficeId: 1 }])
      expect(result[0].inclusionQual).toBeNull()
      expect(result[0].exlusionQual).toBeNull()
    })
  })

  describe('transformRemoteDeploymentForList', () => {
    it('transforms for list with patch config', () => {
      const result = transformRemoteDeploymentForList({
        id: 1,
        name: 'RD-001',
        displayName: 'Remote Deploy 1',
        configType: 'patch',
        configuration: [{ configId: 10 }, { configId: 20 }],
        deleteableOob: true,
        updatebleOob: false,
        createdTime: 1000,
        removed: false,
        updatedTime: 2000,
        updatedById: 5,
        updatedByName: 'Admin',
        computerScopeRests: [],
      })
      expect(result.guid).toBe('mock-guid')
      expect(result.id).toBe(1)
      expect(result.subject).toBe('Remote Deploy 1')
      expect(result.patchIds).toEqual([10, 20])
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.archived).toBe(false)
    })

    it('transforms registry config type', () => {
      const result = transformRemoteDeploymentForList({
        id: 1,
        configType: 'registry',
        configuration: [{ configId: 30 }],
        computerScopeRests: [],
        updatedById: 1,
        updatedByName: 'A',
      })
      expect(result.registryIds).toEqual([30])
    })

    it('transforms packages config type', () => {
      const result = transformRemoteDeploymentForList({
        id: 1,
        configType: 'packages',
        configuration: [{ configId: 40 }],
        computerScopeRests: [],
        updatedById: 1,
        updatedByName: 'A',
      })
      expect(result.packagesIds).toEqual([{ configId: 40 }])
    })

    it('transforms asset_configuration config type', () => {
      const result = transformRemoteDeploymentForList({
        id: 1,
        configType: 'asset_configuration',
        configuration: [{ configId: 50 }],
        computerScopeRests: [],
        updatedById: 1,
        updatedByName: 'A',
      })
      expect(result.usbConfigItems).toHaveLength(1)
      expect(result.usbConfigItems[0].id).toBe(50)
    })
  })

  describe('transformRemoteDeploymentForDetail', () => {
    it('extends list transform', () => {
      const result = transformRemoteDeploymentForDetail({
        id: 1,
        configType: 'patch',
        configuration: [],
        computerScopeRests: [],
        updatedById: 1,
        updatedByName: 'A',
      })
      expect(result.id).toBe(1)
    })
  })

  describe('transformRemoteDeploymentForServer', () => {
    it('transforms patch config for server', () => {
      const result = transformRemoteDeploymentForServer({
        configType: 'patch',
        patchIds: [10, 20],
        name: 'RD-001',
      })
      expect(result.configuration).toEqual([{ configId: 10 }, { configId: 20 }])
      expect(result.name).toBe('RD-001')
    })

    it('transforms registry config for server', () => {
      const result = transformRemoteDeploymentForServer({
        configType: 'registry',
        registryIds: [30],
      })
      expect(result.configuration).toEqual([{ configId: 30 }])
    })

    it('transforms packages config for server', () => {
      const result = transformRemoteDeploymentForServer({
        configType: 'packages',
        packagesIds: [{ configId: 40, userType: 'admin' }],
      })
      expect(result.configuration).toEqual([{ configId: 40, userType: 'admin' }])
    })

    it('handles computerScopeRests', () => {
      const result = transformRemoteDeploymentForServer({
        computerScopeRests: [{ remoteOfficeId: 1 }],
      })
      expect(result.computerScopeRests).toBeDefined()
    })

    it('defaults empty description', () => {
      const result = transformRemoteDeploymentForServer({
        description: '',
      })
      expect(result.description).toBe('')
    })

    it('handles remote_agent_actions config type with configId', () => {
      const result = transformRemoteDeploymentForServer({
        configType: 'remote_agent_actions',
        configId: 99,
        agentIds: [1, 2],
        name: 'RA Deploy',
      })
      expect(result.configuration).toEqual([{ configId: 99 }])
      expect(result.agentIds).toEqual([1, 2])
    })

    it('handles remote_agent_actions without configId', () => {
      const result = transformRemoteDeploymentForServer({
        configType: 'remote_agent_actions',
        name: 'RA Deploy',
      })
      expect(result.configuration).toBeUndefined()
    })

    it('handles asset_configuration config type with usbConfigItems', () => {
      const result = transformRemoteDeploymentForServer({
        configType: 'asset_configuration',
        usbConfigItems: [{ configId: 50, userType: 'admin' }],
        name: 'USB Deploy',
      })
      expect(result.configuration).toEqual([{ configId: 50, userType: 'admin' }])
    })

    it('handles null description', () => {
      const result = transformRemoteDeploymentForServer({
        description: null,
      })
      expect(result.description).toBe('')
    })
  })

  describe('transformRemoteDeploymentForDetail - endPointIds', () => {
    it('includes endPointIds', () => {
      const result = transformRemoteDeploymentForDetail({
        id: 1,
        configType: 'patch',
        configuration: [],
        computerScopeRests: [],
        updatedById: 1,
        updatedByName: 'A',
        endPointIds: [10, 20],
      })
      expect(result.endPointIds).toEqual([10, 20])
    })
  })

  describe('transformRemoteDeploymentForList - remote_agent_actions config type', () => {
    it('transforms remote_agent_actions config type', () => {
      const result = transformRemoteDeploymentForList({
        id: 1,
        configType: 'remote_agent_actions',
        configuration: [{ configId: 99 }],
        agentActionType: 'upgrade_agent',
        notifyEmails: ['a@b.com'],
        description: 'Upgrade agents',
        computerScopeRests: [],
        updatedById: 1,
        updatedByName: 'A',
      })
      expect(result.agentActionType).toBe('upgrade_agent')
      expect(result.notifyEmails).toEqual(['a@b.com'])
      expect(result.configId).toBe(99)
      expect(result.description).toBe('Upgrade agents')
    })
  })

  describe('reboot / shutdown agent actions', () => {
    const POWER_FIELDS = [
      'shutdownMode',
      'allowSkip',
      'allowUserToPostpone',
      'maxPostponeCount',
      'timeFrameSet',
      'reminderBeforeMinutes',
      'notifyEveryMinutes',
      'notificationMessage',
    ]

    // What the form holds: Reboot / Shutdown settings flat alongside the rest of the task.
    const powerAction = {
      id: 5,
      configType: 'remote_agent_actions',
      agentActionType: 'system_reboot',
      shutdownMode: 'allow_skip_or_postpone',
      allowSkip: true,
      allowUserToPostpone: true,
      maxPostponeCount: 3,
      timeFrameSet: [{ time: 3, unit: 'minutes' }],
      reminderBeforeMinutes: 15,
      notifyEveryMinutes: 5,
      notificationMessage: 'Save your work',
    }

    it('nests the shutdown options under powerActionConfig for the server', () => {
      const result = transformRemoteDeploymentForServer({
        ...powerAction,
        configId: undefined,
        endPointIds: [7],
        timeFrameSet: [{ time: 3, unit: 'minutes', guid: 'mock-guid' }],
      })
      expect(result.powerActionConfig).toEqual({
        shutdownMode: 'allow_skip_or_postpone',
        allowSkip: true,
        allowUserToPostpone: true,
        maxPostponeCount: 3,
        timeFrameSet: [{ time: 3, unit: 'minutes' }],
        reminderBeforeMinutes: 15,
        notifyEveryMinutes: 5,
        notificationMessage: 'Save your work',
      })
      expect(result.configuration).toBeUndefined()
      expect(result.endPointIds).toEqual([7])
    })

    it('leaves no shutdown option at the top level of the payload', () => {
      const result = transformRemoteDeploymentForServer({ ...powerAction, endPointIds: [7] })
      POWER_FIELDS.forEach((field) => expect(result).not.toHaveProperty(field))
    })

    it('nests the shutdown options for system_shutdown too', () => {
      const result = transformRemoteDeploymentForServer({
        ...powerAction,
        agentActionType: 'system_shutdown',
        endPointIds: [7],
      })
      expect(result.powerActionConfig.shutdownMode).toBe('allow_skip_or_postpone')
      expect(result).not.toHaveProperty('shutdownMode')
    })

    it('reads the shutdown options back out of powerActionConfig', () => {
      const result = transformRemoteDeploymentForList({
        id: 5,
        configType: 'remote_agent_actions',
        agentActionType: 'system_reboot',
        powerActionConfig: {
          shutdownMode: 'force',
          allowSkip: false,
          allowUserToPostpone: false,
          maxPostponeCount: 1,
          timeFrameSet: [{ time: 10, unit: 'minutes' }],
          reminderBeforeMinutes: 30,
          notifyEveryMinutes: 15,
          notificationMessage: 'Rebooting now',
        },
      })
      expect(result).toMatchObject({
        shutdownMode: 'force',
        allowSkip: false,
        allowUserToPostpone: false,
        maxPostponeCount: 1,
        reminderBeforeMinutes: 30,
        notifyEveryMinutes: 15,
        notificationMessage: 'Rebooting now',
      })
      expect(result.timeFrameSet).toEqual([{ time: 10, unit: 'minutes', guid: 'mock-guid' }])
      expect(result).not.toHaveProperty('powerActionConfig')
    })

    it('still reads tasks saved before the options moved into powerActionConfig', () => {
      const result = transformRemoteDeploymentForList(powerAction)
      expect(result).toMatchObject({
        shutdownMode: 'allow_skip_or_postpone',
        allowSkip: true,
        allowUserToPostpone: true,
        maxPostponeCount: 3,
        reminderBeforeMinutes: 15,
        notifyEveryMinutes: 5,
        notificationMessage: 'Save your work',
      })
      expect(result.timeFrameSet).toEqual([{ time: 3, unit: 'minutes', guid: 'mock-guid' }])
    })

    it('survives a read then write round trip', () => {
      const listItem = transformRemoteDeploymentForList({
        id: 5,
        configType: 'remote_agent_actions',
        agentActionType: 'system_reboot',
        powerActionConfig: {
          shutdownMode: 'allow_skip_or_postpone',
          allowSkip: true,
          allowUserToPostpone: true,
          maxPostponeCount: 3,
          timeFrameSet: [{ time: 3, unit: 'minutes' }],
          reminderBeforeMinutes: 15,
          notifyEveryMinutes: 5,
          notificationMessage: 'Save your work',
        },
      })
      const payload = transformRemoteDeploymentForServer(listItem)
      expect(payload.powerActionConfig).toEqual({
        shutdownMode: 'allow_skip_or_postpone',
        allowSkip: true,
        allowUserToPostpone: true,
        maxPostponeCount: 3,
        timeFrameSet: [{ time: 3, unit: 'minutes' }],
        reminderBeforeMinutes: 15,
        notifyEveryMinutes: 5,
        notificationMessage: 'Save your work',
      })
    })

    it('drops Reboot / Shutdown settings left in the form when the task is another type', () => {
      const result = transformRemoteDeploymentForServer({
        ...powerAction,
        agentActionType: 'upgrade_agent',
        endPointIds: [7],
        timeFrameSet: [{ time: 3, unit: 'minutes', guid: 'mock-guid' }],
      })
      POWER_FIELDS.forEach((field) => expect(result).not.toHaveProperty(field))
      expect(result).not.toHaveProperty('powerActionConfig')
      expect(result.agentActionType).toBe('upgrade_agent')
      expect(result.endPointIds).toEqual([7])
    })

    it('sends an announcement under announcementConfig with no configuration or power settings', () => {
      const result = transformRemoteDeploymentForServer({
        configType: 'remote_agent_actions',
        agentActionType: 'announcement',
        configId: undefined,
        shutdownMode: 'force',
        endPointIds: [3],
        announcementConfig: {
          title: 'Office closed',
          message: 'Closed Friday.\nWork from home.',
          showMode: 'repeat',
          repeatEvery: 4,
          repeatUnit: 'hours',
          numberOfTimes: 3,
          allowDontShowAgain: true,
        },
      })
      expect(result.announcementConfig).toEqual({
        title: 'Office closed',
        message: 'Closed Friday.\nWork from home.',
        showMode: 'repeat',
        repeatEvery: 4,
        repeatUnit: 'hours',
        numberOfTimes: 3,
        allowDontShowAgain: true,
      })
      expect(result).not.toHaveProperty('configuration')
      expect(result).not.toHaveProperty('powerActionConfig')
      expect(result).not.toHaveProperty('shutdownMode')
      expect(result.endPointIds).toEqual([3])
    })

    it('drops the repeat settings of a one-time announcement', () => {
      const result = transformRemoteDeploymentForServer({
        configType: 'remote_agent_actions',
        agentActionType: 'announcement',
        announcementConfig: {
          title: 'T',
          message: 'M',
          showMode: 'once',
          repeatEvery: 2,
          repeatUnit: 'days',
          numberOfTimes: 5,
          allowDontShowAgain: true,
        },
      })
      expect(result.announcementConfig).toEqual({ title: 'T', message: 'M', showMode: 'once' })
    })

    it('drops announcement settings left in the form when the task is another type', () => {
      const result = transformRemoteDeploymentForServer({
        configType: 'remote_agent_actions',
        agentActionType: 'system_reboot',
        announcementConfig: { title: 'T', message: 'M', showMode: 'once' },
      })
      expect(result).not.toHaveProperty('announcementConfig')
      expect(result).toHaveProperty('powerActionConfig')
    })

    it('reads announcementConfig back as saved; the form fills the defaults', () => {
      const result = transformRemoteDeploymentForList({
        configType: 'remote_agent_actions',
        agentActionType: 'announcement',
        announcementConfig: { title: 'T', message: 'M', showMode: 'once' },
      })
      expect(result.announcementConfig).toEqual({ title: 'T', message: 'M', showMode: 'once' })
    })
  })
})
