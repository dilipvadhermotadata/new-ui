import Moment from 'moment'
import {
  transformComputerScopeRests,
  transformComputerScopeRestsForServer,
} from './remote-deployment'
import { tranformFlotoScheduleForServer, transformFlotoSchedule } from '@data/report'

export function transformAutoPatchDeploymentList(autoPatchDeploy) {
  return {
    id: autoPatchDeploy.id,
    name: autoPatchDeploy.name,
    displayName: autoPatchDeploy.displayName,
    lastRunTime: autoPatchDeploy.lastRunTime,
    nextRunTime: autoPatchDeploy.nextRunTime,
    disabled: autoPatchDeploy.disabled,
    patchUpdateCategories: autoPatchDeploy.patchUpdateCategories,
    patchSeverities: autoPatchDeploy.patchSeverities,
    platform: autoPatchDeploy.platform,
    appSelectionType: autoPatchDeploy.appSelectionType,
    deploymentPolicyId: autoPatchDeploy.deploymentPolicyId,
    notifiedTechnician: autoPatchDeploy.notifiedTechnician,
    afterApprovalDays: autoPatchDeploy.afterApprovalDays,
    expireAfter: autoPatchDeploy.expireAfter,
    expireAfterTimeUnit: autoPatchDeploy.expireAfterTimeUnit,
    enableRetryForFail: autoPatchDeploy.enableRetryForFail,
    retryCount: autoPatchDeploy.retryCount,
    recurringStartHour: autoPatchDeploy.flotoSchedule
      ? autoPatchDeploy.flotoSchedule.recurringStartHour
      : 0,
    endPointIds: autoPatchDeploy.endPointIds,
    computerScopeRests: transformComputerScopeRests(autoPatchDeploy.computerScopeRests),
    ...(autoPatchDeploy.appSelectionType === 'inclusion_app'
      ? { osApplicationIds: autoPatchDeploy.inclusionOsAppIds }
      : { osApplicationIds: autoPatchDeploy.exclusionOsAppIds }),
    totalInstallations: autoPatchDeploy.totalInstallations,
    updatedAt: autoPatchDeploy.updatedTime,
    createdAt: autoPatchDeploy.createdTime,
    ...(autoPatchDeploy.flotoSchedule
      ? {
          ...transformFlotoSchedule(autoPatchDeploy),
        }
      : {}),
  }
}
export function transformAutoPatchDeploymentForServer(autoPatchDeploy) {
  return {
    id: autoPatchDeploy.id,
    name: autoPatchDeploy.name,
    displayName: autoPatchDeploy.displayName,
    lastRunTime: autoPatchDeploy.lastRunTime,
    nextRunTime: autoPatchDeploy.nextRunTime,
    disabled: autoPatchDeploy.disabled,
    patchUpdateCategories: autoPatchDeploy.patchUpdateCategories,
    patchSeverities: autoPatchDeploy.patchSeverities,
    platform: autoPatchDeploy.platform,
    appSelectionType: autoPatchDeploy.appSelectionType,
    deploymentPolicyId: autoPatchDeploy.deploymentPolicyId,
    notifiedTechnician: autoPatchDeploy.notifiedTechnician,
    afterApprovalDays: autoPatchDeploy.afterApprovalDays,
    expireAfter: autoPatchDeploy.expireAfter,
    expireAfterTimeUnit: autoPatchDeploy.expireAfterTimeUnit,
    enableRetryForFail: autoPatchDeploy.enableRetryForFail,
    retryCount: autoPatchDeploy.retryCount,
    ...('recurringStartHour' in autoPatchDeploy
      ? {
          flotoSchedule: {
            type: 'FlotoDailyScheduleRest',
            recurringStartHour: autoPatchDeploy.recurringStartHour,
            startAt: Moment().valueOf(),
          },
        }
      : {}),
    ...(autoPatchDeploy.appSelectionType === 'inclusion_app'
      ? { inclusionOsAppIds: autoPatchDeploy.osApplicationIds }
      : { exclusionOsAppIds: autoPatchDeploy.osApplicationIds }),
    endPointIds: autoPatchDeploy.endPointIds,
    ...(autoPatchDeploy.computerScopeRests
      ? {
          computerScopeRests: transformComputerScopeRestsForServer(
            autoPatchDeploy.computerScopeRests
          ),
        }
      : {}),
    flotoSchedule: tranformFlotoScheduleForServer(autoPatchDeploy),
  }
}
