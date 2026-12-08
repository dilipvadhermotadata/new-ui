export function transformComputerForList(computer) {
  return {
    id: computer.id,
    name: computer.name,
    hostName: computer.hostName,
    ipAddress: computer.ipAddress,
    pollerId: computer.pollerId,
    osName: computer.osName,
    agentVersion: computer.agentVersion,
    agentName: computer.agentName,
    macAddress: computer.macAddress,
    domainName: computer.domainName,
    lastRefreshCallTime: computer.lastRefreshCallTime,
    active: computer.active,
    agentActiveStatus: computer.agentActiveStatus,
    refreshCycle: computer.refreshCycle,
    discoveryCycle: computer.discoveryCycle,
    meterCycle: computer.meterCycle,
    meterDataCycle: computer.meterDataCycle,
    redhatRepoSyncCycle: computer.redhatRepoSyncCycle,
    usageCount: computer.usageCount,
    usageDuration: computer.usageDuration,
    lastUsedTime: computer.lastUsedTime,
    servicePack: computer.servicePack,
    remoteOfficeId: computer.remoteOfficeId,
    language: computer.language,
    loggedOnUser: computer.loggedOnUser,
    installedPatch: computer.installedpatch,
    missingPatch: computer.missingpatch,
    declinedPatch: computer.declinedpatch,
    totalPatch: computer.totalpatch,
    tags: computer.tags,
    architecture: computer.architecture,
    healthType: computer.healthType,
    osVersion: computer.osVersion,
    lastPatchScanTime: computer.lastPatchScanTime,
    rebootRequired: computer.rebootRequired,
    patchType: computer.patchType,
    credentialProfileId: computer.credentialProfileId,
    credentialProfileName: computer.credentialProfileName,
    lastLoggedInUser: computer.lastLoggedInUser,
    lastLoginDate: computer.lastLoginDate,
    assetId: computer.assetId,
    assetName: computer.assetName,
    ciId: computer.ciId,
    ciName: computer.ciName,
    totalVulnerabilities: computer.totalVulnerabilities,
    swVulnerabilities: computer.swVulnerabilities,
    osVulnerabilities: computer.osVulnerabilities,
    lastVulnScanTime: computer.lastVulnScanTime,
    lastRebootTime: computer.lastRebootTime,
    platform: computer.platform,
    computerGroupIds: computer.computerGroupIds || [],
  }
}

export function transformComputerForDetail(computer) {
  const listProps = transformComputerForList(computer)
  return {
    ...listProps,
    osIdInSwCatalog: computer.osIdInSwCatalog,
    lastMonitorCallTime: computer.lastMonitorCallTime,
    locationId: computer.locationId,
    uuid: computer.uuid,
    patchEnabled: computer.patchEnabled,
    sysInfo: computer.sysInfo,
    tags: computer.tags,
    osAppIds: computer.osAppIds,
    lastRebootTime: computer.lastRebootTime,
    relevantUbuntuVersion: computer.relevantUbuntuVersion,
    // TFS-40006 — scan-status fields surfaced by EndPointViewRest
    patchScanStatus: computer.patchScanStatus,
    vulnScanStatus: computer.vulnScanStatus,
    patchScanError: computer.patchScanError,
    vulnScanError: computer.vulnScanError,
    // CRED_001 — macOS Administrator username saved for OS Patch Deployment.
    // EndPointViewRest never includes a password field; the backend does not
    // echo it back once saved.
    adminUserName: computer.adminUserName,
    adminPassword: computer.adminPassword,
  }
}

export function transformComputerForServer(computer) {
  const transformedProps = []
  const obj = {}
  Object.keys(computer).forEach((paramName) => {
    if (!transformedProps.includes(paramName)) {
      obj[paramName] = computer[paramName]
    }
  })
  if ('description' in computer) {
    obj.description = computer.description || ''
  }
  return obj
}
