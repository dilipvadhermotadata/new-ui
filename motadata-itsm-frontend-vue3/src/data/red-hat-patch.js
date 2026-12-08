import Moment from 'moment'

export function transformRedHatPatch(data) {
  return {
    id: data.id,
    url: data.url,
    userName: data.userName,
    password: data.password,
    proxyConfigId: data.proxyConfigId,
    refId: data.refId,
    enableSchedule: data.enableSchedule,
    endpointId: data.endpointId,
    repoSyncStatus: data.repoSyncStatus,
    lastSyncTime: data.lastSyncTime,
    recurringStartHour: data.flotoSchedule ? data.flotoSchedule.recurringStartHour : 0,
  }
}

export function transformRedHatPatchForServer(data) {
  return {
    id: data.id,
    url: data.url,
    userName: data.userName,
    password: data.password,
    proxyConfigId: data.proxyConfigId,
    refId: data.refId,
    enableSchedule: data.enableSchedule,
    endpointId: data.endpointId || 0,
    ...('recurringStartHour' in data
      ? {
          flotoSchedule: {
            type: 'FlotoDailyScheduleRest',
            recurringStartHour: data.recurringStartHour,
            startAt: Moment().valueOf(),
          },
        }
      : {}),
  }
}
export function transformRedhatRepos(data) {
  return {
    id: data.id,
    name: data.name,
    majorVersion: data.majorVersion,
    minorVersion: data.minorVersion,
    fullPath: data.fullPath,
    uuid: data.uuid,
    relativePath: data.relativePath,
    lastSyncTime: data.lastSyncTime,
    lastSyncStatus: data.lastSyncStatus,
    dirPath: data.dirPath,
  }
}
