// Who may add a worklog against a resource, per the `allowedWorklogAccess`
// custom rule. Shared because there are two add surfaces — worklog-container's
// inline form and the detail sidebar's Work Tracker card — and a rule enforced
// on only one of them is not enforced at all.
export function isWorklogAddAllowed(customRules = {}, resource = {}, user = {}) {
  if (customRules.isAllowedWorklogAccessForTask) return true

  const rule = customRules.allowedWorklogAccess
  if (!rule) return false

  const userGroups = [...(user.groups || []), ...(user.requesterGroupId || [])]
  const isAssignee = resource.technicianId > 0 && resource.technicianId === user.id
  const inTicketGroup = resource.groupId > 0 && userGroups.includes(resource.groupId)
  const isTechnician = user.userType === 'technician'
  const isRequester = (user.requesterRoles || []).length > 0

  switch (rule) {
    case 'technicianId':
      return isAssignee
    case 'groupId':
      return inTicketGroup
    case 'all_technician':
      return isTechnician
    case 'all_requesters':
      return isRequester
    case 'all_users':
      return isTechnician || isRequester
    case 'technician_or_technician_group':
      return isAssignee || inTicketGroup
    default:
      return false
  }
}
