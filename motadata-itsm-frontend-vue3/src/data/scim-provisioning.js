import { generateId } from '@utils/id'

export function transformScimProvisioningForServer(data) {
  return {
    name: data.name,
    description: data.description,
    userAttributes: ((data || {}).userAttributes || []).map((attr) => {
      return {
        canEdit: attr.canEdit,
        key: attr.key,
        value: attr.value,
      }
    }),
    groupAttributes: ((data || {}).groupAttributes || []).map((attr) => {
      return {
        canEdit: attr.canEdit,
        key: attr.key,
        value: attr.value,
      }
    }),
    canManageUser: (data.user || {}).canManage,
    canCreateUser: (data.user || {}).canCreate,
    canUpdateUser: (data.user || {}).canUpdate,
    canDeleteUser: (data.user || {}).canDelete,
    canManageUserGroup: (data.group || {}).canManage,
    canCreateUserGroup: (data.group || {}).canCreate,
    canUpdateUserGroup: (data.group || {}).canUpdate,
    canDeleteUserGroup: (data.group || {}).canDelete,
    enabled: data.enabled,
  }
}

export function transformScimProvisioning(data) {
  return {
    ...data,
    enabled: data.enabled,
    user: {
      canManage: data.canManageUser,
      canCreate: data.canCreateUser,
      canUpdate: data.canUpdateUser,
      canDelete: data.canDeleteUser,
    },
    group: {
      canManage: data.canManageUserGroup,
      canCreate: data.canCreateUserGroup,
      canUpdate: data.canUpdateUserGroup,
      canDelete: data.canDeleteUserGroup,
    },
    groupAttributes: (data.groupAttributes || []).map((attr) => {
      return {
        ...attr,
        guid: generateId(),
      }
    }),
    userAttributes: (data.userAttributes || []).map((attr) => {
      return {
        ...attr,
        guid: generateId(),
      }
    }),
  }
}

export function transformScimSupportData(data) {
  const { userAttributes, groupAttributes } = data

  return {
    userAttributes: {
      ...userAttributes,
      supportedData: (userAttributes.supportedData || []).map((supportdata) => {
        return {
          ...supportdata,
          guid: generateId(),
        }
      }),
    },
    groupAttributes: {
      ...groupAttributes,
      supportedData: (groupAttributes.supportedData || []).map((supportdata) => {
        return {
          ...supportdata,
          guid: generateId(),
        }
      }),
    },
  }
}
