import { transformQualification, transformQualificationForServer } from '@data/qualification'
export function transformDiscoveryAgents(discoveryAgent) {
  return {
    id: discoveryAgent.id,
    name: discoveryAgent.name,
    hostName: discoveryAgent.hostName,
    ipAddress: discoveryAgent.ipAddress,
    pollerId: discoveryAgent.pollerId,
    osName: discoveryAgent.osName,
    platform: discoveryAgent.platform,
    agentVersion: discoveryAgent.agentVersion,
    endPointId: discoveryAgent.endPointId,
    domainName: discoveryAgent.domainName,
    lastRefreshCallTime: discoveryAgent.lastRefreshCallTime,
    active: discoveryAgent.active,
    agentActiveStatus: discoveryAgent.agentActiveStatus,
    refreshCycle: discoveryAgent.refreshCycle,
    discoveryCycle: discoveryAgent.discoveryCycle,
    meterCycle: discoveryAgent.meterCycle,
    patchCycle: discoveryAgent.patchCycle,
    allowAgentToDownloadFileFromInternet: discoveryAgent.allowAgentToDownloadFileFromInternet,
    meterDataCycle: discoveryAgent.meterDataCycle,
    redhatRepoSyncCycle: discoveryAgent.redhatRepoSyncCycle,
    usageCount: discoveryAgent.usageCount,
    usageDuration: discoveryAgent.usageDuration,
    lastUsedTime: discoveryAgent.lastUsedTime,
    servicePack: discoveryAgent.servicePack,
    remoteOfficeId: discoveryAgent.remoteOfficeId,
    architecture: discoveryAgent.architecture,
    archived: discoveryAgent.removed,
    credentialProfileId: discoveryAgent.credentialProfileId,
    credentialProfileName: discoveryAgent.credentialProfileName,
    assetId: discoveryAgent.assetId,
    assetName: discoveryAgent.assetName,
    ciId: discoveryAgent.ciId,
    ciName: discoveryAgent.ciName,
    agentName: discoveryAgent.agentName,
    rebootRequired: discoveryAgent.rebootRequired,
    computerGroupIds: discoveryAgent.computerGroupIds || [],
  }
}
export function transformAgentSetting(discoveryAgent) {
  return {
    id: discoveryAgent.id,
    refreshCycle: discoveryAgent.refreshCycle,
    discoveryCycle: discoveryAgent.discoveryCycle,
    meterCycle: discoveryAgent.meterCycle,
    meterDataCycle: discoveryAgent.meterDataCycle,
    redhatRepoSyncCycle: discoveryAgent.redhatRepoSyncCycle,
    patchCycle: discoveryAgent.patchCycle,
    optForMoreSecureCommunication: discoveryAgent.optForMoreSecureCommunication,
    allowAgentToDownloadFileFromInternet: discoveryAgent.allowAgentToDownloadFileFromInternet,
    enableDownloadedPatchReplicationOnFileServer:
      discoveryAgent.enableDownloadedPatchReplicationOnFileServer,
    enableUsbEventDetection: discoveryAgent.enableUsbEventDetection,
    performRedHatPatchManagementThroughSatelliteServer:
      discoveryAgent.performRedHatPatchManagementThroughSatelliteServer,
  }
}
export function transformAgentSettingForServer(discoveryAgent) {
  return {
    id: discoveryAgent.id,
    refreshCycle: discoveryAgent.refreshCycle,
    discoveryCycle: discoveryAgent.discoveryCycle,
    meterCycle: discoveryAgent.meterCycle,
    meterDataCycle: discoveryAgent.meterDataCycle,
    patchCycle: discoveryAgent.patchCycle,
    redhatRepoSyncCycle: discoveryAgent.redhatRepoSyncCycle,
    allowAgentToDownloadFileFromInternet: discoveryAgent.allowAgentToDownloadFileFromInternet,
    enableDownloadedPatchReplicationOnFileServer:
      discoveryAgent.enableDownloadedPatchReplicationOnFileServer,
    enableUsbEventDetection: discoveryAgent.enableUsbEventDetection,
    performRedHatPatchManagementThroughSatelliteServer:
      discoveryAgent.performRedHatPatchManagementThroughSatelliteServer,
  }
}
export function transformMobileAgentSetting(mobileAgent) {
  return {
    enabled: mobileAgent.enabled,
    intervalTime: mobileAgent.intervalTime,
    barcode: mobileAgent.barcode,
    discoveryCycle: mobileAgent.discoveryCycle,
    refreshCycle: mobileAgent.refreshCycle,
  }
}
export function transformMobileAgentSettingForServer(mobileAgent) {
  return {
    enabled: mobileAgent.enabled,
    intervalTime: mobileAgent.intervalTime,
    barcode: mobileAgent.barcode,
    discoveryCycle: mobileAgent.discoveryCycle,
    refreshCycle: mobileAgent.refreshCycle,
  }
}

export function tranformCrendetialProfile(credentialProfile) {
  return {
    id: credentialProfile.id,
    name: credentialProfile.name,
    disabled: credentialProfile.disabled,
    description: credentialProfile.description,
    basicAuth: credentialProfile.basicAuth,
    archived: credentialProfile.removed,
    canDelete: credentialProfile.deleteableOob,
  }
}

export function transformCreateCredentialProfileForServer(data) {
  return {
    name: data.name,
    description: data.description,
    ...(data.id && { id: data.id }),
  }
}

export function transformDiscoveryPollerConfig(discoveryPollerConfig) {
  return {
    id: discoveryPollerConfig.id,
    name: discoveryPollerConfig.name,
    hostName: discoveryPollerConfig.hostName,
    ipAddress: discoveryPollerConfig.ipAddress,
    osName: discoveryPollerConfig.osName,
    pollerVersion: discoveryPollerConfig.pollerVersion,
    lastRefreshCallTime: discoveryPollerConfig.lastRefreshCallTime,
    active: discoveryPollerConfig.active,
    credentialProfileId: discoveryPollerConfig.credentialProfileId,
    credentialProfileName: discoveryPollerConfig.credentialProfileName,
    nmapEnabled: discoveryPollerConfig.nmapEnabled,
    nmapVersion: discoveryPollerConfig.nmapVersion,
  }
}
export function transformDiscoveryPollerConfigSetting(discoveryPoller) {
  return {
    refreshCycle: discoveryPoller.refreshCycle,
  }
}
export function transformDiscoveryPollerConfigSettingForServer(discoveryPoller) {
  return {
    refreshCycle: discoveryPoller.refreshCycle,
  }
}
export function transformAgentLogRequest(discoveryAgent) {
  return {
    id: discoveryAgent.id,
    updatedById: discoveryAgent.updatedById,
    updatedTime: discoveryAgent.updatedTime,
    syncResource: discoveryAgent.syncResource,
    createdById: discoveryAgent.createdById,
    createdTime: discoveryAgent.createdTime,
    removed: discoveryAgent.removed,
    inActive: discoveryAgent.inActive,
    updatebleOob: discoveryAgent.updatebleOob,
    deleteableOob: discoveryAgent.deleteableOob,
    refModel: discoveryAgent.refModel,
    refId: discoveryAgent.refId,
    state: discoveryAgent.state,
    fileExists: discoveryAgent.fileExists,
  }
}

export function transformAgentOverviewKpi(kpi) {
  return {
    id: kpi.id,
    totalAgents: kpi.totalAgents,
    recentlyCreatedAgents: kpi.recentlyCreatedAgents,
    activeAgents: kpi.activeAgents,
    inactiveAgents: kpi.inactiveAgents,
    outDatedAgents: kpi.outDatedAgents,
    latestAgents: kpi.latestAgents,
    inProgressUpgrades: kpi.inProgressUpgrades,
    queuedUpgrades: kpi.queuedUpgrades,
    activeUpgrades: kpi.activeUpgrades,
  }
}

export function transformAgentActionsInstallations(agentActionsInstallation) {
  return {
    id: agentActionsInstallation.id,
    name: agentActionsInstallation.name,
    agentName: agentActionsInstallation.agentName,
    hostName: agentActionsInstallation.hostName,
    ipAddress: agentActionsInstallation.ipAddress,
    executionStatus: agentActionsInstallation.executionStatus,
    endpointName: agentActionsInstallation.endpointName,
    osName: agentActionsInstallation.osName,
    previousCredentialProfile: agentActionsInstallation.previousCredentialProfile,
    updateCredentialProfile: agentActionsInstallation.updateCredentialProfile,
    lastStateChangeTime: agentActionsInstallation.lastStateChangeTime,
    oldVersion: agentActionsInstallation.oldVersion,
    upgradedVersion: agentActionsInstallation.upgradedVersion,
    result: agentActionsInstallation.result,
  }
}

export function transformAgentTaskHistory(agentTaskHistory) {
  return {
    id: agentTaskHistory.id,
    name: agentTaskHistory.name,
    state: agentTaskHistory.state,
    executionStatus: agentTaskHistory.executionStatus,
    parentId: agentTaskHistory.parentId,
    lastStateChangeTime: agentTaskHistory.lastStateChangeTime,
    result: agentTaskHistory.result,
    agentActionType: agentTaskHistory.agentActionType,
  }
}

export function transformEndpointSettings(endpointSettings) {
  if (!endpointSettings) {
    return {
      autoAddEndpointScope: true,
      notifyTechnicianIds: [],
      autoAddEndpointScopeQual: {
        groups: [],
        operators: [],
        qualType: 'batchQual',
      },
    }
  }
  return {
    autoAddEndpointScope: endpointSettings.enableAutoAddEndpointScope ?? true,
    notifyTechnicianIds: endpointSettings.notifyToUsersOnAddEndpointScope || [],
    autoAddEndpointScopeQual: transformQualification(
      endpointSettings.autoAddEndpointScopeQual || { groups: [], operators: [] }
    ),
  }
}

export function transformEndpointSettingsForServer(formData) {
  if (!formData) {
    return {}
  }

  return {
    enableAutoAddEndpointScope: formData.autoAddEndpointScope,
    notifyToUsersOnAddEndpointScope: formData.notifyTechnicianIds || [],
    autoAddEndpointScopeQual: transformQualificationForServer(
      formData.autoAddEndpointScopeQual || {
        groups: [],
        operators: [],
        qualType: 'batchQual',
      }
    ),
  }
}

export function transformEndpointAudit(audit) {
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
  }
}

export function transformPollerBuild(pollerBuild) {
  const { pollerBuildAttachment } = pollerBuild
  return {
    id: pollerBuild.id,
    platform: pollerBuild.platform,
    build:
      pollerBuildAttachment && pollerBuildAttachment.refFileName ? [pollerBuildAttachment] : [],
    version: pollerBuild.version,
  }
}
