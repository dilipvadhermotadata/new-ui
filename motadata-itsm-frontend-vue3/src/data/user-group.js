import { transformQualificationForServer, transformQualification } from './qualification'

export function transformUserGroup(group) {
  // @TODO transform user group here
  return {
    ...group,
    disabled: group.disabled,
    archived: group.removed,
  }
}

export function transformUserGroupForList(group) {
  return {
    id: group.id,
    name: group.name,
    description: group.description,
    users: group.users,
    accessScopes: group.accessScopeConfigs || [],
    canDelete: group.deleteableOob,
    archived: group.removed,
  }
}

export function transformGroupForCrud(group) {
  return {
    id: group.id,
    name: group.name,
    description: group.description,
    businessHour: group.bizHourId,
    users: group.users,
    autoAssignment: group.autoAssignment,
    accessScopes: group.accessScopeConfigs || [],
    qualifications: transformQualification(group.qualification),
  }
}

export function transformGroupForServer(group) {
  return {
    name: group.name,
    description: group.description,
    bizHourId: group.businessHour === undefined ? 0 : group.businessHour,
    users: group.users,
    autoAssignment: group.autoAssignment,
    // Only a technician group carries scopes; the server refuses them on a requester group.
    ...(group.accessScopes ? { accessScopeConfigs: group.accessScopes } : {}),
    ...(group.qualifications
      ? { qualification: transformQualificationForServer(group.qualifications) }
      : {}),
  }
}

export function transformTechnicianGroupPickerOptions(group) {
  return {
    key: group.id,
    value: group.name,
    name: group.name,
  }
}
