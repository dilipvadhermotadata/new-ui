import { tranformFlotoScheduleForServer, transformFlotoSchedule } from '@data/report'
import { generateId } from '@utils/id'
export function transformLdapConfigurations(ldapConfigurations) {
  return {
    id: ldapConfigurations.id,
    name: ldapConfigurations.name,
    urls: (ldapConfigurations.urls || []).map((e) => ({
      url: e,
      guid: generateId(),
    })),
    schedule: ldapConfigurations.schedule,
    nextFireTime: ldapConfigurations.nextFireTime,
    lastFiredTime: ldapConfigurations.lastFiredTime,
    executionStatus: ldapConfigurations.status,
    status: ldapConfigurations.disabled,
    baseList: ldapConfigurations.baseList,
    userDn: ldapConfigurations.userDn,
    password: ldapConfigurations.password,
    // nameField: ldapConfigurations.nameField,
    firstNameField: ldapConfigurations.firstNameField,
    lastNameField: ldapConfigurations.lastNameField,
    emailField: ldapConfigurations.emailField,
    groupBase: ldapConfigurations.groupBase,
    blockUnFoundUser: ldapConfigurations.blockUnFoundUser,
    attributes: ldapConfigurations.attributes,
    notificationEmail: ldapConfigurations.notificationEmail,
    // certificates: ldapConfigurations.certificates,
    canDelete: ldapConfigurations.deleteableOob,
    canEdit: ldapConfigurations.updatebleOob,
    serverType: ldapConfigurations.serverType,
    integrationConnectorId: ldapConfigurations.integrationConnectorId,
  }
}

export function transformLdapHistory(history) {
  return {
    id: history.id,
    createdTime: history.createdTime,
    totalFetchedUsers: history.totalFetchedUsers,
    totalCreatedUsers: history.totalCreatedUsers,
    totalFailedUsers: history.totalFailedUsers,
    totalDeletedUsers: history.totalDeletedUsers,
    totalUpdatedUsers: history.totalUpdatedUsers,
    totalUnblockUsers: history.totalUnblockedUsers,
  }
}

export function transformLdapConfigurationsForServer(ldapConfigurations) {
  return {
    id: ldapConfigurations.id,
    name: ldapConfigurations.name,
    urls: ldapConfigurations.urls.map((url) => url.url),
    schedule: ldapConfigurations.schedule,
    lastFiredTime: ldapConfigurations.lastFiredTime,
    status: ldapConfigurations.executionStatus,
    disabled: ldapConfigurations.status,
    baseList: ldapConfigurations.baseList,
    userDn: ldapConfigurations.userDn,
    password: ldapConfigurations.password,
    // nameField: ldapConfigurations.nameField,
    firstNameField: ldapConfigurations.firstNameField,
    lastNameField: ldapConfigurations.lastNameField,
    emailField: ldapConfigurations.emailField,
    groupBase: ldapConfigurations.groupBase,
    blockUnFoundUser: ldapConfigurations.blockUnFoundUser,
    attributes: ldapConfigurations.attributes,
    notificationEmail: ldapConfigurations.notificationEmail,
    // certificates: ldapConfigurations.certificates,
    canDelete: ldapConfigurations.deleteableOob,
    canEdit: ldapConfigurations.updatebleOob,
    serverType: ldapConfigurations.serverType,
    integrationConnectorId: ldapConfigurations.integrationConnectorId,
  }
}
export function transformLdapSchedule(ldapSchedule) {
  return {
    ...transformFlotoSchedule(ldapSchedule),
    timeIntervalUnit: ldapSchedule.timeIntervalUnit || 'hours',
    id: ldapSchedule.id,
    parentId: ldapSchedule.objectId,
    disabled: ldapSchedule.disabled,
    // lastFilastFiredTime: ldapSchedule.lastFiredTime,
    // status: ldapSchedule.status,
    // disabled: ldapSchedule.disabled,
  }
}
export function transformLdapScheduleForServer(ldapSchedule) {
  return {
    objectId: ldapSchedule.parentId,
    flotoSchedule: tranformFlotoScheduleForServer(ldapSchedule),
    disabled: ldapSchedule.disabled,
  }
}

export function transformLdapFailedUsers(data) {
  return {
    id: data.id,
    userName: data.userName,
    logonName: data.logonName,
    email: data.email,
    errorMessage: data.errorMessage,
  }
}
