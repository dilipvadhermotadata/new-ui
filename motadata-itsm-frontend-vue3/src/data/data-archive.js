import { tranformFlotoScheduleForServer, transformFlotoSchedule } from '@data/report'
import Constants from '@constants'

export function transformDataArchive(dataarchive) {
  return {
    id: dataarchive.id,
    status: !dataarchive.disabled,
    lastFiredTime: dataarchive.lastFiredTime,
    nextFireTime: dataarchive.nextFireTime,
    ...(dataarchive.model === Constants.PROJECT
      ? { statusId: dataarchive.statusName }
      : { statusId: dataarchive.statusId }),
    dataarchive: dataarchive.dataarchive,
    dateField: dataarchive.dateField,
    durationBefore: dataarchive.durationBefore,
    durationBeforeUnit: dataarchive.durationBeforeUnit,
    executionCompleteTime: dataarchive.executionCompleteTime,
    model: dataarchive.model,
    ...transformFlotoSchedule(dataarchive),
    attributes: dataarchive.attributes ? transformFieldAttributes(dataarchive.attributes) : {},
    // canDelete: data.deleteableOob,
    // canEdit: data.updatebleOob,
  }
}
export function transformDataArchiveForServer(dataarchive) {
  return {
    disabled: !dataarchive.status,
    ...(dataarchive.model === Constants.PROJECT
      ? { statusName: dataarchive.statusId }
      : { statusId: dataarchive.statusId }),
    dataarchive: dataarchive.dataarchive,
    dateField: dataarchive.dateField,
    durationBefore: dataarchive.durationBefore,
    durationBeforeUnit: dataarchive.durationBeforeUnit,
    model: dataarchive.model,
    flotoSchedule: tranformFlotoScheduleForServer(dataarchive),
    attributes: {
      archiveTask: dataarchive.attributes?.archiveTask
        ? `${dataarchive.attributes.archiveTask}`
        : 'false',
    },
  }
}
export function transformFieldAttributes(attributes) {
  return {
    ...attributes,
    ...(attributes.archiveTask
      ? {
          archiveTask: attributes.archiveTask !== 'false',
        }
      : {}),
  }
}
export function transformDataPurge(datapurge) {
  return {
    id: datapurge.id,
    status: !datapurge.disabled,
    lastFiredTime: datapurge.lastFiredTime,
    nextFireTime: datapurge.nextFireTime,
    durationBefore: datapurge.durationBefore,
    durationBeforeUnit: datapurge.durationBeforeUnit,
    executionCompleteTime: datapurge.executionCompleteTime,
    model: datapurge.model,
    ...transformFlotoSchedule(datapurge),
    // canDelete: data.deleteableOob,
    // canEdit: data.updatebleOob,
  }
}
export function transformDataPurgeForServer(datapurge) {
  return {
    disabled: !datapurge.status,
    dataarchive: datapurge.dataarchive,
    durationBefore: datapurge.durationBefore,
    durationBeforeUnit: datapurge.durationBeforeUnit,
    model: datapurge.model,
    flotoSchedule: tranformFlotoScheduleForServer(datapurge),
  }
}

export function transformNetworkTroubleshooting(data) {
  return {
    id: data.id,
    command: data.command,
    ipAddress: data.ipAddress,
    retryCount: data.retryCount,
    timeout: data.timeout,
    pingPackateSize: data.pingPackateSize,
    port: data.port,
    hostName: data.hostName,
    commandoutput: data.commandoutput,
  }
}

export function transformNetworkTroubleshootingForServer(data) {
  return {
    ...(data.command === 'ping' ? transformPingForServer(data) : {}),
    ...(data.command === 'telnet' ? transformTelnetForServer(data) : {}),
    ...(data.command === 'traceroute' ? transformTracerouteForServer(data) : {}),
    ...(data.command === 'nslookup' ? transformNSLookupForServer(data) : {}),
    id: data.id,
    commandoutput: data.commandoutput,
  }
}

export function transformPingForServer(data) {
  return {
    command: data.command,
    retryCount: data.retryCount,
    pingPackateSize: data.pingPackateSize,
    timeout: data.timeout,
    ipAddress: data.ipAddress,
  }
}

export function transformTelnetForServer(data) {
  return {
    command: data.command,
    timeout: data.timeout,
    hostName: data.hostName,
    port: data.port,
  }
}

export function transformTracerouteForServer(data) {
  return {
    command: data.command,
    hostName: data.hostName,
  }
}

export function transformNSLookupForServer(data) {
  return {
    command: data.command,
    hostName: data.hostName,
  }
}
