export function transformAutoAssignemnt(assignment) {
  return {
    strategy: assignment.strategy,
    onlyLoggedIn: assignment.onlyLoggedIn,
    roundRobin: assignment.strategy === 'roundrobin' ? transformRoundRobin(assignment) : {},
    smartBalance: assignment.strategy === 'smartbalance' ? transformSmartBalance(assignment) : {},
  }
}

function transformRoundRobinForServer(data) {
  return {
    exclusionIds: data.excludedTechnicians,
  }
}

function transformRoundRobin(data) {
  return {
    excludedTechnicians: data.exclusionIds,
  }
}

function transformSmartBalance(data) {
  return {
    excludedTechnicians: data.exclusionIds,
    // assignee: data.defaultAssignee,
    // supportLevelOnly: data.basedOnSupportLevelOnly,
    // supportLevelAndGroup: data.basedOnSupportLevelThenGroup,
    // groupOnly: data.basedOnGroupOnly,
    // groupAndSupportLevel: data.basedOnGroupThenSupportLevel,
  }
}

function transformSmartBalanceForServer(data) {
  return {
    exclusionIds: data.excludedTechnicians,
    // defaultAssignee: data.assignee,
    // basedOnSupportLevelOnly: data.supportLevelOnly,
    // basedOnSupportLevelThenGroup: data.supportLevelAndGroup,
    // basedOnGroupOnly: data.groupOnly,
    // basedOnGroupThenSupportLevel: data.groupAndSupportLevel,
  }
}

export function transformAutoAssignemntForServer(assignment) {
  return {
    strategy: assignment.strategy,
    onlyLoggedIn: assignment.onlyLoggedIn,
    ...(assignment.strategy === 'roundrobin'
      ? transformRoundRobinForServer(assignment.roundRobin)
      : {}),
    ...(assignment.strategy === 'smartbalance'
      ? transformSmartBalanceForServer(assignment.smartBalance)
      : {}),
  }
}
