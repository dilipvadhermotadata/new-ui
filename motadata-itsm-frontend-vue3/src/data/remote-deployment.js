import { generateId } from '@utils/id'
import { transformQualificationForServer, transformQualification } from './qualification'
import { transformUserForVuex } from './user'
export const POWER_ACTION_TYPES = ['system_reboot', 'system_shutdown']
export const ANNOUNCEMENT_ACTION_TYPE = 'announcement'
// Action types that carry their settings in their own config object, not a configuration[] configId.
const ACTION_TYPES_WITHOUT_CONFIG_ID = [...POWER_ACTION_TYPES, ANNOUNCEMENT_ACTION_TYPE]
// Settings only a Reboot / Shutdown task has. The form keeps them while the user switches task type, so they
// are dropped from the payload of any other type.
export const POWER_ACTION_FIELDS = [
  'shutdownMode',
  'allowSkip',
  'allowUserToPostpone',
  'maxPostponeCount',
  'timeFrameSet',
  'reminderBeforeMinutes',
  'notifyEveryMinutes',
  'notificationMessage',
]
// Draft, Ready to Deploy and Cancelled agent-action tasks have no agent rows to count yet.
export const STAGES_WITHOUT_AGENT_TASKS = ['draft', 'ready_to_deploy', 'cancelled']

// The server nests Reboot / Shutdown settings under powerActionConfig; tasks saved before that change still
// carry them flat. The form and the view drawer read them flat either way.
function transformPowerActionConfig(deployment) {
  const config = deployment.powerActionConfig || deployment
  return {
    shutdownMode: config.shutdownMode,
    allowSkip: config.allowSkip,
    allowUserToPostpone: config.allowUserToPostpone,
    maxPostponeCount: config.maxPostponeCount,
    timeFrameSet: (config.timeFrameSet || []).map((i) => ({ ...i, guid: generateId() })),
    reminderBeforeMinutes: config.reminderBeforeMinutes,
    notifyEveryMinutes: config.notifyEveryMinutes,
    notificationMessage: config.notificationMessage,
  }
}

// Repeat settings mean nothing for a one-time announcement, so they are not sent.
function transformAnnouncementConfigForServer(config = {}) {
  const base = {
    title: config.title,
    message: config.message,
    showMode: config.showMode,
  }
  if (config.showMode !== 'repeat') {
    return base
  }
  return {
    ...base,
    repeatEvery: config.repeatEvery,
    repeatUnit: config.repeatUnit,
    numberOfTimes: config.numberOfTimes,
    allowDontShowAgain: Boolean(config.allowDontShowAgain),
  }
}

function transformPowerActionConfigForServer(deployment) {
  const config = {}
  POWER_ACTION_FIELDS.forEach((field) => {
    if (field in deployment) {
      config[field] = deployment[field]
    }
  })
  if ('timeFrameSet' in deployment) {
    config.timeFrameSet = (deployment.timeFrameSet || []).map(({ time, unit }) => ({ time, unit }))
  }
  return config
}

export function transformComputerScopeRests(computerScopeRests) {
  return (computerScopeRests || []).map((item) => ({
    remoteOfficeId: item.remoteOfficeId,
    inclusionQualifications: transformQualification(
      item.inclusionQual || { groups: [], operators: [] }
    ),
    exlusionQualifications: transformQualification(
      item.exlusionQual || { groups: [], operators: [] }
    ),
  }))
}

export function transformComputerScopeRestsForServer(computerScopeRests) {
  return (computerScopeRests || []).map((item) => ({
    remoteOfficeId: item.remoteOfficeId,
    inclusionQual: item.inclusionQualifications
      ? transformQualificationForServer(item.inclusionQualifications)
      : null,
    exlusionQual: item.exlusionQualifications
      ? transformQualificationForServer(item.exlusionQualifications)
      : null,
  }))
}

export function transformRemoteDeploymentForList(deployment) {
  return {
    guid: generateId(),
    id: deployment.id,
    parentId: deployment.parentId,
    name: deployment.name,
    displayName: deployment.displayName,
    subject: deployment.displayName,
    remoteDeployStage: deployment.remoteDeployStage,
    assetConfiguration: deployment.assetConfiguration,
    platform: deployment.platform,
    deploymentPolicyId: deployment.deploymentPolicyId,
    installAfterTime: deployment.installAfterTime,
    expireTime: deployment.expireTime,
    configType: deployment.configType,
    action: deployment.action,
    ...(deployment.configType === 'patch'
      ? { patchIds: (deployment.configuration || []).map((c) => c.configId) }
      : {}),
    ...(deployment.configType === 'registry'
      ? { registryIds: (deployment.configuration || []).map((c) => c.configId) }
      : {}),
    ...(deployment.configType === 'packages'
      ? { packagesIds: deployment.configuration || [] }
      : {}),
    ...(deployment.configType === 'asset_configuration'
      ? {
          usbConfigItems: (deployment.configuration || []).map((c) => ({
            id: c.configId,
            ...c,
          })),
        }
      : {}),
    ...(deployment.configType === 'remote_agent_actions'
      ? {
          agentActionType: deployment.agentActionType,
          notifyEmails: deployment.notifyEmails,
          configId: (deployment.configuration || [])[0]?.configId,
          description: deployment.description,
          ...transformPowerActionConfig(deployment),
          announcementConfig: deployment.announcementConfig,
        }
      : {}),
    endPointIds: deployment.endPointIds,
    approvalStatus: deployment.approvalStatus,
    origin: deployment.origin,
    testStatus: deployment.testStatus,
    enableRetryForFail: deployment.enableRetryForFail,
    startUpRetryCount: deployment.startUpRetryCount,
    refreshRetryCount: deployment.refreshRetryCount,
    retryCount: deployment.retryCount,
    notifiedTechnicians: deployment.notifiedTechnicians,
    totalInstallations: deployment.totalInstallations,
    // windows specific details
    observationStartTime: deployment.observationStartTime,
    remainingApprovalTime: deployment.remainingApprovalTime,
    // date field
    canDelete: deployment.deleteableOob,
    canEdit: deployment.updatebleOob,
    createdAt: deployment.createdTime,
    archived: deployment.removed,
    updatedAt: deployment.updatedTime,
    computerScopeRests: transformComputerScopeRests(deployment.computerScopeRests),
    createdById: deployment.createdById,
    lastUpdatedByData: transformUserForVuex({
      id: deployment.updatedById,
      name: deployment.updatedByName,
    }),
    totalSuccessfulAgentTasks: deployment.totalSuccessfulAgentTasks,
    totalFailedAgentTasks: deployment.totalFailedAgentTasks,
  }
}

export function transformRemoteDeploymentForDetail(deployment) {
  const listProps = transformRemoteDeploymentForList(deployment)
  return {
    ...listProps,
    endPointIds: deployment.endPointIds,
  }
}

export function transformRemoteDeploymentForServer(deployment) {
  const isPowerAction =
    deployment.configType === 'remote_agent_actions' &&
    POWER_ACTION_TYPES.includes(deployment.agentActionType)
  const isAnnouncement =
    deployment.configType === 'remote_agent_actions' &&
    deployment.agentActionType === ANNOUNCEMENT_ACTION_TYPE
  const transformedProps = [
    'guid',
    'patchIds',
    'computerScopeRests',
    'timeFrameSet',
    ...(deployment.configType === 'remote_agent_actions'
      ? [...POWER_ACTION_FIELDS, 'announcementConfig']
      : []),
  ]
  const obj = {}
  if ('patchIds' in deployment && deployment.configType === 'patch') {
    obj.configuration = (deployment.patchIds || []).map((id) => ({
      configId: id,
    }))
  }
  if ('registryIds' in deployment && deployment.configType === 'registry') {
    obj.configuration = (deployment.registryIds || []).map((id) => ({
      configId: id,
    }))
  }
  if ('packagesIds' in deployment && deployment.configType === 'packages') {
    obj.configuration = (deployment.packagesIds || []).map((item) => ({
      configId: item.configId,
      userType: item.userType,
    }))
  }
  if (deployment.configType === 'remote_agent_actions') {
    if (
      'configId' in deployment &&
      !ACTION_TYPES_WITHOUT_CONFIG_ID.includes(deployment.agentActionType)
    ) {
      obj.configuration = [
        {
          configId: deployment.configId,
        },
      ]
    }
    if ('endPointIds' in deployment) {
      obj.endPointIds = deployment.endPointIds
    }
    if (isPowerAction) {
      obj.powerActionConfig = transformPowerActionConfigForServer(deployment)
    }
    if (isAnnouncement) {
      obj.announcementConfig = transformAnnouncementConfigForServer(deployment.announcementConfig)
    }
  }
  if ('usbConfigItems' in deployment && deployment.configType === 'asset_configuration') {
    obj.configuration = (deployment.usbConfigItems || []).map((item) => ({
      configId: item.configId,
      userType: item.userType,
    }))
  }
  if ('computerScopeRests' in deployment) {
    obj.computerScopeRests = transformComputerScopeRestsForServer(deployment.computerScopeRests)
  }
  Object.keys(deployment).forEach((paramName) => {
    if (!transformedProps.includes(paramName)) {
      obj[paramName] = deployment[paramName]
    }
  })
  if ('description' in deployment) {
    obj.description = deployment.description || ''
  }
  return obj
}
