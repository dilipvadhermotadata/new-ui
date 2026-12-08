import Moment from 'moment'
import { FILESERVER_HOST_SUFFIX } from '@/modules/patch-management/helpers/utils'

export function transformProxyConfig(config) {
  return {
    id: config.id,
    name: config.name,
    proxyType: config.proxyType,
    proxyHost: config.proxyHost,
    proxyPort: config.proxyPort,
    enabled: !config.disabled,
    ...(config.proxyType === 'configure_manually'
      ? {
          userName: config.userName,
          password: config.password,
        }
      : {}),
    ...(config.proxyType === 'dmz'
      ? {
          enableFileStorageOnDmz: config.enableFileStorageOnDmz,
        }
      : {}),
  }
}

export function transformProxyConfigForServer(config) {
  return {
    name: config.name,
    proxyType: config.proxyType,
    proxyHost: config.proxyHost,
    proxyPort: config.proxyPort,
    disabled: !config.enabled,
    ...(config.proxyType === 'configure_manually'
      ? {
          userName: config.userName,
          password: config.password,
        }
      : {}),
    ...(config.proxyType === 'dmz'
      ? {
          enableFileStorageOnDmz: config.enableFileStorageOnDmz,
        }
      : {}),
  }
}

export function transformPatch(patch) {
  return {
    enableSchedule: patch.enableSchedule,
    technicianIds: patch.technicianIds,
    lastUpdatedOn: patch.updatedTime,
    lastSyncDate: patch.lastSyncDate,
    lastSyncStatus: patch.lastSyncStatus,
    patchUpdateCategories: patch.patchUpdateCategories,
    patchSyncOs: patch.patchSyncOs,
    patchLanguage: patch.patchLanguage,
    recurringStartHour: patch.flotoSchedule ? patch.flotoSchedule.recurringStartHour : 0,
    thirdPartyPatchEnabled: patch.thirdPartyPatchEnabled,
    thirdPartyApplications: patch.thirdPartyApplications,
    proxyConfigId: patch.proxyConfigId,
  }
}

export function transformPatchForServer(patch) {
  return {
    enableSchedule: patch.enableSchedule,
    technicianIds: patch.technicianIds,
    patchUpdateCategories: patch.patchUpdateCategories,
    patchSyncOs: patch.patchSyncOs,
    lastSyncDate: patch.lastSyncDate,
    patchLanguage: patch.patchLanguage,
    ...('recurringStartHour' in patch
      ? {
          flotoSchedule: {
            type: 'FlotoDailyScheduleRest',
            recurringStartHour: patch.recurringStartHour,
            startAt: Moment().valueOf(),
          },
        }
      : {}),
    thirdPartyPatchEnabled: patch.thirdPartyPatchEnabled,
    thirdPartyApplications: patch.thirdPartyApplications,
    proxyConfigId: patch.proxyConfigId,
  }
}

export function transformSystemHealthSettings(settings) {
  return {
    highlyVulnerableCriticalPatch: settings.highlyVulnerableCriticalPatch,
    highlyVulnerableImportantPatches: settings.highlyVulnerableImportantPatches,
    highlyVulnerableModeratePatch: settings.highlyVulnerableModeratePatch,
    highlyVulnerableLowPatch: settings.highlyVulnerableLowPatch,
    vulnerableCriticalPatch: settings.vulnerableCriticalPatch,
    vulnerableImportantPatches: settings.vulnerableImportantPatches,
    vulnerableModeratePatch: settings.vulnerableModeratePatch,
    vulnerableLowPatch: settings.vulnerableLowPatch,
    onlyApprovedPatch: settings.onlyApprovedPatch,
  }
}

export function transformStorageConfig(config) {
  return {
    port: config.port,
    removeSupersededPatches: config.removeSupersededPatches,
    removeOldPatches: config.removeOldPatches,
    notifyTechnicianIds: config.notifyTechnicianIds,
    maxSize: config.maxSize,
    notifyOnSizeExceed: config.notifyOnSizeExceed,
    patchAge: config.patchAge,
  }
}

export function transformStorageConfigForServer(config) {
  return {
    port: config.port,
    removeSupersededPatches: config.removeSupersededPatches,
    removeOldPatches: config.removeOldPatches,
    notifyTechnicianIds: config.notifyTechnicianIds,
    maxSize: config.maxSize,
    notifyOnSizeExceed: config.notifyOnSizeExceed,
    patchAge: config.patchAge,
  }
}

export function transformComputerGroup(data) {
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    endPointIds: data.endPointIds,
  }
}
export function transformComputerGroupForServer(data) {
  return {
    name: data.name,
    description: data.description,
    endPointIds: data.endPointIds,
  }
}

export function transformBandwidthUtilization(bandwidthLimit) {
  return {
    id: bandwidthLimit.id,
    enableBandwidthSaver: bandwidthLimit.enableBandwidthSaver,
    maxDownloadSpeedFromInternet: bandwidthLimit.maxDownloadSpeedFromInternet,
    maxDownloadSpeedFromFileServer: bandwidthLimit.maxDownloadSpeedFromFileServer,
    maxDownloadSpeedInAgent: bandwidthLimit.maxDownloadSpeedInAgent,
  }
}

export function transformBandwidthUtilizationForServer(bandwidthLimit) {
  return {
    enableBandwidthSaver: bandwidthLimit.enableBandwidthSaver,
    maxDownloadSpeedFromInternet: bandwidthLimit.maxDownloadSpeedFromInternet,
    maxDownloadSpeedFromFileServer: bandwidthLimit.maxDownloadSpeedFromFileServer,
    maxDownloadSpeedInAgent: bandwidthLimit.maxDownloadSpeedInAgent,
  }
}
export function transformLanguage(data) {
  return {
    id: data.id,
    key: data.key,
    code: data.code,
    name: data.name,
  }
}

export function transformRelayServerConfiguration(relayServerConfig) {
  return {
    id: relayServerConfig.id,
    allowDownloadFromInternetInRemoteOffice:
      relayServerConfig.allowDownloadFromInternetInRemoteOffice,
    remoteOfficeIds: relayServerConfig.remoteOfficeIds,
  }
}

export function transformRelayServerConfigurationForServer(relayServerConfig) {
  return {
    allowDownloadFromInternetInRemoteOffice:
      relayServerConfig.allowDownloadFromInternetInRemoteOffice,
    remoteOfficeIds: relayServerConfig.remoteOfficeIds,
  }
}

export function transformAllLanguage(data) {
  return { languageMap: data.languageMap }
}

export function transformDeploymentNotification(patch) {
  return {
    ...(patch.flotoSchedule.timeInterval
      ? {
          type: patch.flotoSchedule.type,
          timeInterval:
            patch.flotoSchedule.timeIntervalUnit === 'days' &&
            patch.flotoSchedule.timeInterval === 1
              ? 24
              : patch.flotoSchedule.timeInterval,
          timeIntervalUnit: patch.flotoSchedule.timeIntervalUnit,
        }
      : {}),
    nextRunTime: patch.nextRunTime,
  }
}
export function transformDeploymentNotificationForServer(patch) {
  return {
    flotoSchedule: {
      type: patch.type,
      timeInterval: patch.timeInterval,
      timeIntervalUnit: 'hours',
    },
    nextRunTime: patch.nextRunTime,
  }
}

export function transformPatchAudit(audit) {
  return {
    text: audit.auditString,
    eventName: audit.displayName,
    links: audit.links || [],
    moduleName: audit.refModel,
    model: audit.model,
    createdAt: audit.createdTime,
    id: audit.id,
    owner: audit.createdById,
    ipAddress: audit.ipAddress,
    event: audit.auditEvent,
    technicianId: audit.performerId,
    userName: audit.userName,
    resourceName: audit.objName,
    resourceId: audit.refId,
    emailServerName: audit.emailServerName,
    emails: (audit.emails || '').split(','),
    emailSubject: audit.emailSubject,
    emailStatus: audit.emailStatus,
    emailMessageId: audit.emailMessageId,
  }
}

export function transformFileServer(data) {
  return {
    id: data.id,
    name: data.name,
    hostName: data.hostName,
    serverUrl: (data.serverUrl || '').endsWith(FILESERVER_HOST_SUFFIX)
      ? data.serverUrl.slice(0, -FILESERVER_HOST_SUFFIX.length)
      : data.serverUrl,
    ipAddress: data.ipAddress,
    version: data.version,
    primaryServer: data.primaryServer,
    osName: data.osName,
    credentialProfileName: data.credentialProfileName,
    lastRefreshCallTime: data.lastRefreshCallTime,
    active: data.active,
  }
}

export function transformFileServerForServer(data) {
  return {
    name: data.name,
    serverUrl: `${data.serverUrl}${FILESERVER_HOST_SUFFIX}`,
  }
}

export function transformFileServerBuild(data) {
  const { fileServerBuildAttachment } = data
  return {
    id: data.id,
    platform: data.platform,
    version: data.version,
    build:
      fileServerBuildAttachment && fileServerBuildAttachment.refFileName
        ? [fileServerBuildAttachment]
        : [],
  }
}

export function transformFileServerBuildHistory(data) {
  return {
    id: data.id,
    fileServerId: data.fileServerId,
    fileServerName: data.fileServerName,
    platform: data.platform,
    status: data.status,
    version: data.version,
    updatedTime: data.updatedTime,
    remark: data.result,
  }
}

export function transformThirdPartyApplication(thirdparty) {
  return {
    id: thirdparty.id,
    name: thirdparty.name,
    uuid: thirdparty.uuid,
  }
}

// TFS-47564 - in-use behaviour for every third-party application.
export function transformThirdPartyApplicationSettings(setting) {
  return {
    id: setting.id,
    inUseAction: setting.inUseAction,
    allowSkip: setting.allowSkip,
    allowPostpone: setting.allowPostpone,
    maxPostponeCount: setting.maxPostponeCount,
    reminderLeadMinutes: setting.reminderLeadMinutes,
    reminderIntervalMinutes: setting.reminderIntervalMinutes,
  }
}

export function transformThirdPartyApplicationSettingsForServer(setting) {
  return {
    inUseAction: setting.inUseAction,
    // The prompt values are still sent for force/skip so switching back to prompt restores what the
    // administrator last chose.
    allowSkip: setting.allowSkip,
    allowPostpone: setting.allowPostpone,
    maxPostponeCount: setting.maxPostponeCount,
    reminderLeadMinutes: setting.reminderLeadMinutes,
    reminderIntervalMinutes: setting.reminderIntervalMinutes,
  }
}
