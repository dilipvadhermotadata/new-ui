import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/modules/patch-management/helpers/utils', () => ({
  FILESERVER_HOST_SUFFIX: ':8443/fileserver',
}))

import {
  transformProxyConfig,
  transformProxyConfigForServer,
  transformPatch,
  transformPatchForServer,
  transformSystemHealthSettings,
  transformStorageConfig,
  transformStorageConfigForServer,
  transformComputerGroup,
  transformComputerGroupForServer,
  transformBandwidthUtilization,
  transformBandwidthUtilizationForServer,
  transformLanguage,
  transformRelayServerConfiguration,
  transformRelayServerConfigurationForServer,
  transformAllLanguage,
  transformDeploymentNotification,
  transformDeploymentNotificationForServer,
  transformPatchAudit,
  transformFileServer,
  transformFileServerForServer,
  transformFileServerBuild,
  transformFileServerBuildHistory,
  transformThirdPartyApplication,
  transformThirdPartyApplicationSettings,
  transformThirdPartyApplicationSettingsForServer,
} from '@data/patch-management'

const APPLICATION_SETTINGS = {
  inUseAction: 'prompt',
  allowSkip: false,
  allowPostpone: true,
  maxPostponeCount: 2,
  reminderLeadMinutes: 60,
  reminderIntervalMinutes: 15,
}

describe('patch-management.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformProxyConfig', () => {
    it('transforms proxy config with configure_manually type', () => {
      const result = transformProxyConfig({
        id: 1,
        name: 'Proxy',
        proxyType: 'configure_manually',
        proxyHost: 'proxy.test.com',
        proxyPort: 8080,
        disabled: false,
        userName: 'admin',
        password: 'pass',
      })
      expect(result.enabled).toBe(true)
      expect(result.userName).toBe('admin')
    })

    it('transforms proxy config with dmz type', () => {
      const result = transformProxyConfig({
        id: 1,
        name: 'DMZ',
        proxyType: 'dmz',
        disabled: true,
        enableFileStorageOnDmz: true,
      })
      expect(result.enabled).toBe(false)
      expect(result.enableFileStorageOnDmz).toBe(true)
    })
  })

  describe('transformProxyConfigForServer', () => {
    it('transforms for server', () => {
      const result = transformProxyConfigForServer({
        name: 'Proxy',
        proxyType: 'configure_manually',
        proxyHost: 'proxy.test.com',
        proxyPort: 8080,
        enabled: true,
        userName: 'admin',
        password: 'pass',
      })
      expect(result.disabled).toBe(false)
      expect(result.userName).toBe('admin')
    })
  })

  describe('transformPatch', () => {
    it('transforms patch settings', () => {
      const result = transformPatch({
        enableSchedule: true,
        technicianIds: [1, 2],
        updatedTime: 1000,
        lastSyncDate: 2000,
        flotoSchedule: { recurringStartHour: 3 },
        thirdPartyPatchEnabled: true,
        proxyConfigId: 5,
      })
      expect(result.enableSchedule).toBe(true)
      expect(result.recurringStartHour).toBe(3)
      expect(result.lastUpdatedOn).toBe(1000)
    })

    it('maps lastSyncStatus from server payload', () => {
      const result = transformPatch({
        lastSyncStatus: 'failed',
      })
      expect(result.lastSyncStatus).toBe('failed')
    })

    it('returns undefined for lastSyncStatus when absent', () => {
      const result = transformPatch({})
      expect(result.lastSyncStatus).toBeUndefined()
    })
  })

  describe('transformSystemHealthSettings', () => {
    it('transforms settings', () => {
      const result = transformSystemHealthSettings({
        highlyVulnerableCriticalPatch: 10,
        onlyApprovedPatch: true,
      })
      expect(result.highlyVulnerableCriticalPatch).toBe(10)
      expect(result.onlyApprovedPatch).toBe(true)
    })
  })

  describe('transformStorageConfig', () => {
    it('maps port and storage fields', () => {
      const result = transformStorageConfig({
        port: 8443,
        removeSupersededPatches: true,
        removeOldPatches: false,
        notifyTechnicianIds: [1, 2],
        maxSize: 100,
        notifyOnSizeExceed: true,
        patchAge: 30,
      })
      expect(result.port).toBe(8443)
      expect(result.removeSupersededPatches).toBe(true)
      expect(result.maxSize).toBe(100)
    })
  })

  describe('transformStorageConfigForServer', () => {
    it('maps port and notifyTechnicianIds for server', () => {
      const result = transformStorageConfigForServer({
        port: 8443,
        removeSupersededPatches: true,
        removeOldPatches: false,
        notifyTechnicianIds: [3],
        maxSize: 50,
      })
      expect(result.port).toBe(8443)
      expect(result.removeSupersededPatches).toBe(true)
    })
  })

  describe('transformComputerGroup', () => {
    it('transforms computer group', () => {
      const result = transformComputerGroup({
        id: 1,
        name: 'Group 1',
        description: 'desc',
        endPointIds: [1, 2],
      })
      expect(result.id).toBe(1)
      expect(result.endPointIds).toEqual([1, 2])
    })
  })

  describe('transformBandwidthUtilization', () => {
    it('transforms bandwidth settings', () => {
      const result = transformBandwidthUtilization({
        id: 1,
        enableBandwidthSaver: true,
        maxDownloadSpeedFromInternet: 100,
        maxDownloadSpeedFromFileServer: 200,
        maxDownloadSpeedInAgent: 50,
      })
      expect(result.enableBandwidthSaver).toBe(true)
      expect(result.maxDownloadSpeedFromInternet).toBe(100)
    })
  })

  describe('transformLanguage', () => {
    it('transforms language', () => {
      const result = transformLanguage({ id: 1, key: 'en', code: 'en-US', name: 'English' })
      expect(result.name).toBe('English')
    })
  })

  describe('transformRelayServerConfiguration', () => {
    it('transforms relay config', () => {
      const result = transformRelayServerConfiguration({
        id: 1,
        allowDownloadFromInternetInRemoteOffice: true,
        remoteOfficeIds: [1, 2],
      })
      expect(result.allowDownloadFromInternetInRemoteOffice).toBe(true)
    })
  })

  describe('transformDeploymentNotification', () => {
    it('transforms with time interval', () => {
      const result = transformDeploymentNotification({
        flotoSchedule: { type: 'daily', timeInterval: 24, timeIntervalUnit: 'hours' },
        nextRunTime: 1000,
      })
      expect(result.timeInterval).toBe(24)
      expect(result.nextRunTime).toBe(1000)
    })

    it('converts 1 day to 24 hours', () => {
      const result = transformDeploymentNotification({
        flotoSchedule: { type: 'daily', timeInterval: 1, timeIntervalUnit: 'days' },
        nextRunTime: 1000,
      })
      expect(result.timeInterval).toBe(24)
    })
  })

  describe('transformPatchAudit', () => {
    it('transforms audit', () => {
      const result = transformPatchAudit({
        id: 1,
        auditString: 'Patch updated',
        displayName: 'Update',
        createdTime: 1000,
        createdById: 5,
        emails: 'a@b.com,c@d.com',
      })
      expect(result.text).toBe('Patch updated')
      expect(result.eventName).toBe('Update')
      expect(result.emails).toEqual(['a@b.com', 'c@d.com'])
    })
  })

  describe('transformFileServer', () => {
    it('strips host suffix from serverUrl', () => {
      const result = transformFileServer({
        id: 1,
        name: 'FS',
        serverUrl: 'http://server.com:8443/fileserver',
      })
      expect(result.serverUrl).toBe('http://server.com')
    })
  })

  describe('transformFileServerForServer', () => {
    it('appends host suffix to serverUrl', () => {
      const result = transformFileServerForServer({
        name: 'FS',
        serverUrl: 'http://server.com',
      })
      expect(result.serverUrl).toBe('http://server.com:8443/fileserver')
    })
  })

  describe('transformFileServerBuild', () => {
    it('transforms file server build', () => {
      const result = transformFileServerBuild({
        id: 1,
        platform: 'windows',
        version: '1.0',
        fileServerBuildAttachment: { refFileName: 'build.zip' },
      })
      expect(result.build).toHaveLength(1)
    })

    it('returns empty build array when no attachment', () => {
      const result = transformFileServerBuild({
        id: 1,
        platform: 'windows',
        version: '1.0',
        fileServerBuildAttachment: null,
      })
      expect(result.build).toEqual([])
    })
  })

  describe('transformFileServerBuildHistory', () => {
    it('transforms build history', () => {
      const result = transformFileServerBuildHistory({
        id: 1,
        fileServerId: 10,
        fileServerName: 'FS1',
        platform: 'windows',
        status: 'success',
        version: '1.0',
        updatedTime: 1000,
        result: 'OK',
      })
      expect(result.remark).toBe('OK')
    })
  })

  describe('transformThirdPartyApplication', () => {
    it('transforms third party application', () => {
      const result = transformThirdPartyApplication({
        id: 1,
        name: 'Adobe Reader',
        uuid: 'uuid-1',
      })
      expect(result.id).toBe(1)
      expect(result.name).toBe('Adobe Reader')
      expect(result.uuid).toBe('uuid-1')
    })
  })

  describe('transformThirdPartyApplicationSettings', () => {
    it('keeps the id and every in-use behaviour field, and drops unknown keys', () => {
      const result = transformThirdPartyApplicationSettings({
        id: 7,
        ...APPLICATION_SETTINGS,
        createdTime: 123,
      })
      expect(result).toEqual({ id: 7, ...APPLICATION_SETTINGS })
    })
  })

  describe('transformThirdPartyApplicationSettingsForServer', () => {
    it('sends every in-use behaviour field without the id', () => {
      const result = transformThirdPartyApplicationSettingsForServer({
        id: 7,
        ...APPLICATION_SETTINGS,
      })
      expect(result).toEqual(APPLICATION_SETTINGS)
    })

    // Prompt values are kept for force/skip so switching back to prompt restores them.
    it('still sends the prompt options when the action is not prompt', () => {
      const result = transformThirdPartyApplicationSettingsForServer({
        ...APPLICATION_SETTINGS,
        inUseAction: 'force',
      })
      expect(result).toEqual({ ...APPLICATION_SETTINGS, inUseAction: 'force' })
    })
  })

  describe('transformPatchForServer', () => {
    it('transforms patch for server with schedule', () => {
      const result = transformPatchForServer({
        enableSchedule: true,
        technicianIds: [1],
        patchUpdateCategories: ['security'],
        patchSyncOs: ['windows'],
        lastSyncDate: 1000,
        patchLanguage: ['en'],
        recurringStartHour: 3,
        thirdPartyPatchEnabled: true,
        proxyConfigId: 5,
      })
      expect(result.flotoSchedule).toBeDefined()
      expect(result.flotoSchedule.recurringStartHour).toBe(3)
      expect(result.flotoSchedule.type).toBe('FlotoDailyScheduleRest')
    })

    it('omits flotoSchedule when no recurringStartHour', () => {
      const result = transformPatchForServer({
        enableSchedule: true,
        technicianIds: [1],
      })
      expect(result.flotoSchedule).toBeUndefined()
    })
  })

  describe('transformComputerGroupForServer', () => {
    it('transforms for server', () => {
      const result = transformComputerGroupForServer({
        id: 1,
        name: 'Group',
        description: 'desc',
        endPointIds: [1, 2],
      })
      expect(result.name).toBe('Group')
      expect(result).not.toHaveProperty('id')
    })
  })

  describe('transformBandwidthUtilizationForServer', () => {
    it('excludes id from server payload', () => {
      const result = transformBandwidthUtilizationForServer({
        id: 1,
        enableBandwidthSaver: true,
        maxDownloadSpeedFromInternet: 100,
        maxDownloadSpeedFromFileServer: 200,
        maxDownloadSpeedInAgent: 50,
      })
      expect(result).not.toHaveProperty('id')
      expect(result.enableBandwidthSaver).toBe(true)
    })
  })

  describe('transformRelayServerConfigurationForServer', () => {
    it('excludes id', () => {
      const result = transformRelayServerConfigurationForServer({
        id: 1,
        allowDownloadFromInternetInRemoteOffice: false,
        remoteOfficeIds: [1],
      })
      expect(result).not.toHaveProperty('id')
      expect(result.allowDownloadFromInternetInRemoteOffice).toBe(false)
    })
  })

  describe('transformAllLanguage', () => {
    it('transforms all language data', () => {
      const result = transformAllLanguage({ languageMap: { en: 'English' } })
      expect(result.languageMap).toEqual({ en: 'English' })
    })
  })

  describe('transformDeploymentNotificationForServer', () => {
    it('transforms for server', () => {
      const result = transformDeploymentNotificationForServer({
        type: 'daily',
        timeInterval: 24,
        nextRunTime: 1000,
      })
      expect(result.flotoSchedule.type).toBe('daily')
      expect(result.flotoSchedule.timeIntervalUnit).toBe('hours')
    })
  })

  describe('transformDeploymentNotification - no timeInterval', () => {
    it('handles missing timeInterval', () => {
      const result = transformDeploymentNotification({
        flotoSchedule: { type: 'daily' },
        nextRunTime: 1000,
      })
      expect(result.nextRunTime).toBe(1000)
      expect(result.timeInterval).toBeUndefined()
    })
  })

  describe('transformPatch - no flotoSchedule', () => {
    it('defaults recurringStartHour to 0 without flotoSchedule', () => {
      const result = transformPatch({
        enableSchedule: true,
      })
      expect(result.recurringStartHour).toBe(0)
    })
  })

  describe('transformStorageConfig - minimal input', () => {
    it('handles undefined optional fields gracefully', () => {
      const result = transformStorageConfig({ port: 8080 })
      expect(result.port).toBe(8080)
      expect(result.removeSupersededPatches).toBeUndefined()
    })
  })

  describe('transformFileServer - no suffix in serverUrl', () => {
    it('handles serverUrl without suffix', () => {
      const result = transformFileServer({
        id: 1,
        serverUrl: 'http://server.com',
      })
      expect(result.serverUrl).toBe('http://server.com')
    })

    it('handles undefined serverUrl', () => {
      const result = transformFileServer({ id: 1, serverUrl: '' })
      expect(result.serverUrl).toBe('')
    })
  })

  describe('transformPatchAudit - empty emails', () => {
    it('handles empty emails string', () => {
      const result = transformPatchAudit({
        id: 1,
        emails: '',
      })
      expect(result.emails).toEqual([''])
    })
  })

  describe('transformProxyConfigForServer - dmz type', () => {
    it('includes enableFileStorageOnDmz for dmz type', () => {
      const result = transformProxyConfigForServer({
        name: 'DMZ',
        proxyType: 'dmz',
        enabled: true,
        enableFileStorageOnDmz: true,
      })
      expect(result.enableFileStorageOnDmz).toBe(true)
    })

    it('excludes userName for non-configure_manually', () => {
      const result = transformProxyConfigForServer({
        name: 'Auto',
        proxyType: 'auto',
        enabled: true,
        userName: 'admin',
      })
      expect(result.userName).toBeUndefined()
    })
  })
})
