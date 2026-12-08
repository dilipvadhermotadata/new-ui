import { tranformFlotoScheduleForServer, transformFlotoSchedule } from '@data/report'

export function transformCustomSsoUserSync(userImportConfig) {
  return {
    id: userImportConfig.id,
    name: userImportConfig.name,
    notificationEmail: userImportConfig.notificationEmail,
    enabled: !userImportConfig.disabled,
    enabledSchedule: !userImportConfig.disabledSchedule,
    ...(userImportConfig.flotoSchedule
      ? {
          ...transformFlotoSchedule(userImportConfig),
        }
      : {}),
    pluginIdentifier: (userImportConfig.pluginActionRest || {}).pluginIdentifier,
    lastRunDate: userImportConfig.lastFiredTime,
    nextRunDate: userImportConfig.nextFiredTime,
    canDelete: userImportConfig.deleteableOob,
    canEdit: userImportConfig.updatebleOob,
    blockUnFoundUser: userImportConfig.blockUnFoundUser,
    executionStatus: userImportConfig.status,
  }
}

export function transformCustomSsoUserSyncForServer(userImportConfig) {
  return {
    name: userImportConfig.name,
    notificationEmail: userImportConfig.notificationEmail,
    disabled: !userImportConfig.enabled,
    disabledSchedule: !userImportConfig.enabledSchedule,
    blockUnFoundUser: userImportConfig.blockUnFoundUser,
    flotoSchedule: userImportConfig.frequency
      ? tranformFlotoScheduleForServer(userImportConfig)
      : null,
    ...(userImportConfig.pluginIdentifier
      ? {
          pluginActionRest: {
            pluginIdentifier: userImportConfig.pluginIdentifier,
            type: 'PluginActionRest',
          },
        }
      : {}),
  }
}

export function transformCusotmSsoUserSyncHistory(history) {
  return {
    id: history.id,
    type: history.type,
    createdTime: history.createdTime,
    executionTime: history.executionTime,
    totalFetchedUsers: history.totalFetchedUsers,
    totalCreatedUsers: history.totalCreatedUsers,
    totalFailedUsers: history.totalFailedUsers,
    totalDeletedUsers: history.totalDeletedUsers,
    totalUpdatedUsers: history.totalUpdatedUsers,
    totalUnblockUsers: history.totalUnblockedUsers,
  }
}
