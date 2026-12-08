import { tranformFlotoScheduleForServer, transformFlotoSchedule } from '@data/report'
import { getEncryptedPassword, getDecryptedPassword } from '@utils/password'

export function transformSsoUserImportConfigurations(userImportConfig) {
  return {
    id: userImportConfig.id,
    name: userImportConfig.name,
    clientId: userImportConfig.clientId
      ? getDecryptedPassword(userImportConfig.clientId)
      : undefined,
    clientSecret: userImportConfig.clientSecret
      ? getDecryptedPassword(userImportConfig.clientSecret)
      : undefined,
    tenantId: userImportConfig.tenantId,
    userFilter: userImportConfig.userFilter,
    groupFilter: userImportConfig.groupFilter,
    realms: userImportConfig.realms,
    attributes: userImportConfig.attributes,
    notificationEmail: userImportConfig.notificationEmail,
    enabled: !userImportConfig.disabled,
    ssoProvider: userImportConfig.ssoProvider,
    ssoConfigId: userImportConfig.ssoConfigId,
    enabledSchedule: !userImportConfig.disabledSchedule,
    ...(userImportConfig.flotoSchedule
      ? {
          ...transformFlotoSchedule(userImportConfig),
        }
      : {}),
    lastRunDate: userImportConfig.lastFiredTime,
    nextRunDate: userImportConfig.nextFiredTime,
    canDelete: userImportConfig.deleteableOob,
    canEdit: userImportConfig.updatebleOob,
    proxyConfigId: userImportConfig.proxyConfigId,
    blockUnFoundUser: userImportConfig.blockUnFoundUser,
    executionStatus: userImportConfig.status,
    domainFilterEnabled: (userImportConfig.extraConfigAttributes || {}).domainFilterEnabled,
  }
}

export function transformSsoUserImportConfigurationsForServer(userImportConfig) {
  return {
    name: userImportConfig.name,
    clientId: userImportConfig.clientId
      ? getEncryptedPassword(userImportConfig.clientId)
      : undefined,
    clientSecret: userImportConfig.clientSecret
      ? getEncryptedPassword(userImportConfig.clientSecret)
      : undefined,
    tenantId: userImportConfig.tenantId,
    userFilter: userImportConfig.userFilter,
    groupFilter: userImportConfig.groupFilter,
    realms: userImportConfig.realms,
    attributes: userImportConfig.attributes,
    notificationEmail: userImportConfig.notificationEmail,
    ssoProvider: userImportConfig.ssoProvider,
    ssoConfigId: userImportConfig.ssoConfigId,
    disabled: !userImportConfig.enabled,
    disabledSchedule: !userImportConfig.enabledSchedule,
    blockUnFoundUser: userImportConfig.blockUnFoundUser,
    flotoSchedule: userImportConfig.frequency
      ? tranformFlotoScheduleForServer(userImportConfig)
      : null,
    proxyConfigId: userImportConfig.proxyConfigId,
    ...(userImportConfig.code && {
      internalAttributes: {
        code: getEncryptedPassword(userImportConfig.code),
      },
    }),
    ...(userImportConfig.ssoProvider === 'google_workspace' && {
      extraConfigAttributes: {
        domainFilterEnabled: userImportConfig.domainFilterEnabled || false,
      },
    }),
  }
}

export function transformSsoUserImportHistory(history) {
  return {
    id: history.id,
    createdTime: history.createdTime,
    executionTime: history.executionTime,
    totalFetchedUsers: history.totalFetchedUsers,
    totalCreatedUsers: history.totalCreatedUsers,
    totalFailedUsers: history.totalFailedUsers,
    totalDeletedUsers: history.totalDeletedUsers,
    totalUpdatedUsers: history.totalUpdatedUsers,
    totalUnblockUsers: history.totalUnblockedUsers,
    ssoProvider: history.ssoProvider,
  }
}
