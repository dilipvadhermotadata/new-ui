// File deprecated after Pinia migration. Use Pinia stores directly in components.

import { storeToRefs } from 'pinia'
import { useUserGroupStore } from './userGroupStore'

// Composable for User Group computed properties
export const useUserGroupComputed = () => {
  const store = useUserGroupStore()
  const {
    requesterGroups,
    technicianGroups,
    userGroups,
    requesterGroupsOptions,
    technicianGroupsOptions,
    userGroupsOptions,
  } = storeToRefs(store)
  return {
    requesterGroups,
    technicianGroups,
    userGroups,
    requesterGroupsOptions,
    technicianGroupsOptions,
    userGroupsOptions,
  }
}

// Composable for User Group methods
export const useUserGroupMethods = () => {
  const store = useUserGroupStore()
  return {
    fetchRequesterGroups: store.fetchRequesterGroups,
    fetchTechnicianGroups: store.fetchTechnicianGroups,
    fetchUserGroups: store.fetchUserGroups,
    initUserGroups: store.init,
    destroyUserGroups: store.destroy,
  }
}

export { useUserGroupStore }
