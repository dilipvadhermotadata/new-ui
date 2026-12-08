import { generateId } from '@utils/id'
import { transformUserForVuex } from './user'
export function transformPatchForList(patch) {
  return {
    guid: generateId(),
    id: patch.id,
    name: patch.name,
    displayName: patch.title,
    subject: patch.title,
    title: patch.title,
    uuid: patch.uuid,
    type: patch.type,
    releaseDate: patch.releaseDate,
    platform: patch.platform,
    arch: patch.arch,
    productId: patch.productId,
    downloadStatus: patch.downloadStatus,
    approvalStatus: patch.patchApprovalStatus,
    testStatus: patch.testStatus,
    approvedOn: patch.approvedOn,
    approvedBy: patch.approvedBy,
    description: patch.description,
    missingSystems: patch.missingSystems,
    installedSystems: patch.installedSystems,
    tags: patch.tags,
    downloadSize: patch.downloadSize,
    downloadOn: patch.downloadOn,
    source: patch.source,
    status: patch.status,
    uploadStatus: patch.uploadStatus,
    affectedProducts: patch.affectedProducts,
    supportUrl: patch.supportUrl,
    // windows specific details
    kbId: patch.kbId,
    severity: patch.severity,
    patchUnInstallationSupported: patch.patchUnInstallationSupported,
    rebootBehaviour: patch.rebootBehaviour,
    category: patch.category,
    supersedingBy: patch.supersedingBy,
    superseded: patch.superseded,
    osApplication: patch.osApplication,
    // date field
    canDelete: patch.deleteableOob,
    canEdit: patch.updatebleOob,
    createdAt: patch.createdTime,
    updatedAt: patch.updatedTime,
    patchType: patch.patchType,
    createdBy: patch.createdById,
    lastUpdatedByData: transformUserForVuex({
      id: patch.updatedById,
      name: patch.updatedByName,
    }),
  }
}

export function transformPatchForDetail(patch) {
  const listProps = transformPatchForList(patch)
  return {
    ...listProps,
    manuallyProvided: patch.manuallyProvided,
    affectedProducts: patch.affectedProducts,
    affectedOs: patch.affectedOs,
    platform: patch.platform,
    size: patch.size,
    languageSupported: patch.languageSupported,
    supportUrl: patch.supportUrl,
    hasReplacement: patch.hasReplacement,
    downloadUrl: patch.downloadUrl,
    downloadFileDetails: patch.downloadFileDetails,
    // the server resolves these per KB and only sends them on a single patch fetch, never in a list
    resolvedCves: patch.resolvedCves || '',
  }
}

export function transformPatchForServer(patch) {
  const transformedProps = ['guid']
  const obj = {}
  Object.keys(patch).forEach((paramName) => {
    if (!transformedProps.includes(paramName)) {
      obj[paramName] = patch[paramName]
    }
  })
  if ('description' in patch) {
    obj.description = patch.description || ''
  }
  if ('approvalStatus' in patch) {
    obj.patchApprovalStatus = patch.approvalStatus || ''
  }
  return obj
}

export function transformAutoPatchForList(patch) {
  return {
    id: patch.id,
    name: patch.name,
    displayName: patch.displayName,
    totalTests: patch.totalTests,
    pendingTests: patch.pendingTests,
    completedTests: patch.completedTests,
    lastRunTime: patch.lastRunTime,
    nextRunTime: patch.nextRunTime,
    enabled: !patch.disabled,
    platform: patch.platform,
    autoApproveAfterDays: patch.autoApproveAfterDays,
    enableRetryForFail: patch.enableRetryForFail,
    retryCount: patch.retryCount,
    expireAfter: patch.expireAfter,
    expireAfterTimeUnit: patch.expireAfterTimeUnit,
    notifiedTechnicians: patch.notifiedTechnicians,
    deploymentPolicyId: patch.deploymentPolicyId,
    computerGroupIds: patch.computerGroupIds,
    appSelectionType: patch.appSelectionType,
    patchSeverities: patch.patchSeverities,
    patchCategories: patch.patchCategories,
    ...(patch.appSelectionType === 'inclusion_app'
      ? { osApplicationIds: patch.inclusionOsAppIds }
      : { osApplicationIds: patch.exclusionOsAppIds }),
  }
}

export function transformAutoPatchForServer(patch) {
  return {
    displayName: patch.displayName,
    name: patch.name,
    totalTests: patch.totalTests,
    pendingTests: patch.pendingTests,
    completedTests: patch.completedTests,
    lastRunTime: patch.lastRunTime,
    nextRunTime: patch.nextRunTime,
    disbaled: !patch.disabled,
    autoApproveAfterDays: patch.autoApproveAfterDays,
    enableRetryForFail: patch.enableRetryForFail,
    retryCount: patch.retryCount,
    expireAfter: patch.expireAfter,
    expireAfterTimeUnit: patch.expireAfterTimeUnit,
    notifiedTechnicians: patch.notifiedTechnicians,
    deploymentPolicyId: patch.deploymentPolicyId,
    computerGroupIds: patch.computerGroupIds,
    appSelectionType: patch.appSelectionType,
    patchSeverities: patch.patchSeverities,
    platform: patch.platform,
    patchCategories: patch.patchCategories,
    ...(patch.appSelectionType === 'inclusion_app'
      ? { inclusionOsAppIds: patch.osApplicationIds }
      : { exclusionOsAppIds: patch.osApplicationIds }),
  }
}

export function transformAutoTestDeployment(deployment) {
  return {
    id: deployment.id,
    name: deployment.name,
    displayName: deployment.displayName,
    status: deployment.approvalStatus,
    testStatus: deployment.testStatus,
    createdTime: deployment.createdTime,
    observationStartTime: deployment.observationStartTime,
    remainingApprovalTime: deployment.remainingApprovalTime,
    remoteDeployStage: deployment.remoteDeployStage,
  }
}

export function transformOsApplicationForList(osApplication) {
  return {
    id: osApplication.id,
    name: osApplication.name,
    productCode: osApplication.productCode,
    productType: osApplication.productType,
    family: osApplication.family,
    vendorId: osApplication.vendorId,
    vendorName: osApplication.vendorName,
    platform: osApplication.platform,
    servicePack: osApplication.servicePack,
  }
}

export function transformPatchCommandForList(command) {
  return {
    refId: command.refId,
    id: command.id,
    agentId: command.agentId,
    agentName: command.agentName,
    endpointId: command.endpointId,
    endpointName: command.endpointName,
    configId: command.configId,
    configName: command.configIdentifierName,
    configTitle: command.configTitle,
    // enableRetryForFail: command.enableRetryForFail,
    retryCount: command.retryCount,
    languageId: command.languageId,
    result: command.result,
    ipAddress: command.ipAddress,
    hostName: command.hostName,
    active: command.active,
    expired: command.expired,
    startupRetryCount: command.startupRetryCount,
    refreshRetryCount: command.refreshRetryCount,
    configDownloadStatusId: command.configDownloadStatusId,
    configDownloadStatus: command.configDownloadStatus,
    userType: command.userType,
    action: command.action,
    deploymentPolicyId: command.deploymentPolicyId,
    origin: command.origin,
    configType: command.configType,
    remoteOfficeId: command.remoteOfficeId,
    startTime: command.startTime,
    endTime: command.endTime,
    commandTarget: command.commandTarget,
    lastStateChangeTime: command.lastStateChangeTime,
    executionStatus: command.executionStatus,
    workType: command.workType,
    severity: command.severity,
    createdAt: command.createdTime,
    updatedAt: command.updatedTime,
  }
}

// Transform statusdata from snake_case to camelCase
function transformStatusData(statusdata = {}) {
  return {
    yetToReceive: statusdata.yet_to_receive || 0,
    success: statusdata.success || 0,
    failed: statusdata.failed || 0,
    cancelled: statusdata.cancelled || 0,
    notApplicable: statusdata.not_applicable || 0,
    notReady: statusdata.not_ready || 0,
    partiallyInstalled: statusdata.partially_installed || 0,
    received: statusdata.received || 0,
    resolvingDependency: statusdata.resolving_dependency || 0,
    downloading: statusdata.downloading || 0,
    download_success: statusdata.download_success || 0,
    other: statusdata.other || 0,
    draft: statusdata.draft || 0,
    readyToDeploy: statusdata.ready_to_deploy || 0,
    inProgress: statusdata.in_progress || 0,
    completed: statusdata.completed || 0,
    expired: statusdata.expired || 0,
    partialCompleted: statusdata.partial_completed || 0,
    total: statusdata.total || 0,
  }
}

// Transform remote office summary.
// The auto-patch endpoints return one flat ExecutionStatus-keyed count map per office (plus the
// "other" and "total" buckets the server aggregates), so the counts are kept verbatim and only
// wrapped — renaming them would break the shared execution-status list the charts key off.
export function transformRemoteOfficeSummary(remoteOfficeSummary = {}) {
  const result = {}
  Object.keys(remoteOfficeSummary).forEach((officeId) => {
    const officeData = remoteOfficeSummary[officeId]
    if (!officeData) return
    result[officeId] = {
      statusdata: officeData,
      successRate: officeData.success_rate || 0,
    }
  })
  return result
}

// Transform one { successRate, statusData } block. Execution status counts already arrive keyed by
// the ExecutionStatus values the shared status list uses, so only the wrapper is renamed.
export function transformExecutionStatusCount(executionStatusCount = {}) {
  return {
    statusdata: executionStatusCount.statusData || {},
    successRate: executionStatusCount.successRate || 0,
  }
}

// Transform a dimension-wise summary (platform, severity, category, remote office)
export function transformExecutionStatusSummary(summary = {}) {
  const result = {}
  Object.keys(summary).forEach((key) => {
    const data = summary[key]
    if (!data) return
    result[key.toLowerCase()] = transformExecutionStatusCount(data)
  })
  return result
}

// Main transformer for analytics tab API response
export function transformPatchAnalyticsTab(analytics = {}) {
  return {
    platformSummary: transformExecutionStatusSummary(analytics.platformWiseCount || {}),
    severitySummary: transformExecutionStatusSummary(analytics.severityWiseCount || {}),
    categorySummary: transformExecutionStatusSummary(analytics.categoryWiseCount || {}),
    remoteOfficeSummary: transformExecutionStatusSummary(analytics.remoteOfficeWiseCount || {}),
    categories: analytics.categories || [],
    totalDevices: analytics.totalDevices || 0,
    remoteOfficeIds: analytics.remoteOfficeIds || [],
    executionStatusWiseCount: transformExecutionStatusCount(
      analytics.executionStatusWiseCount || {}
    ),
    success_rate: analytics.success_rate || 0,
  }
}

export function transformAutoPatchAnalyticsTab(analytics = {}) {
  const remoteOfficeSummary = analytics.remoteOfficeWiseCount || {}
  // Extract office IDs from remote_office_summary keys
  const remoteOfficeIds = Object.keys(remoteOfficeSummary).map((id) => Number(id) || id)

  return {
    // Summary metrics
    patchSuccessRate: analytics.success_rate || 0,
    patchesDeployed: analytics.totalPatches || 0,
    devicesPatched: analytics.totalDevices || 0,
    pendingPatches: analytics.pendingCount || 0,
    failedDeployments: analytics.failedCount || 0,
    expiredDeployments: analytics.expiredCount || 0,
    // Transformed summaries
    globalSummary: transformStatusData(analytics.deploymentStatusWiseCount || {}),
    severityWiseCount: analytics.severityWiseCount || {},
    remoteOfficeSummary: transformRemoteOfficeSummary(remoteOfficeSummary),
    remoteOfficeIds,
  }
}

export function transformAutoPatchTestAnalyticsTab(analytics = {}) {
  const remoteOfficeSummary = analytics.remoteOfficeWiseCount || {}
  // Extract office IDs from remote_office_summary keys
  const remoteOfficeIds = Object.keys(remoteOfficeSummary).map((id) => Number(id) || id)

  return {
    patchesTested: analytics.totalPatches || 0,
    successfullyTested: analytics.successfullyTested || 0,
    failedTests: analytics.failedTests || 0,
    inProgressTests: analytics.inProgressTests || 0,
    activeTests: analytics.inProgressDeployments || 0,
    autoApprovedPercentage: analytics.autoApproved || 0,
    globalSummary: transformStatusData(analytics.deploymentStatusWiseCount || {}),
    remoteOfficeSummary: transformRemoteOfficeSummary(remoteOfficeSummary),
    remoteOfficeIds,
    severityCount: analytics.severityWiseCount || {},
  }
}
