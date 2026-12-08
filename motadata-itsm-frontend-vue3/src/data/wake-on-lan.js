import { tranformFlotoScheduleForServer, transformFlotoSchedule } from '@data/report'

export function transformWOLSettings(data) {
  return {
    bootTime: data.bootTime,
    port: data.port,
  }
}

export function transformWOLSettingsForServer(data) {
  return {
    bootTime: data.bootTime,
    port: data.port,
  }
}

export function transformWOLSchedulerForList(scheduler) {
  return {
    id: scheduler.id,
    name: scheduler.name,
    enabled: !scheduler.disabled,
    lastFiredTime: scheduler.lastFiredTime,
    nextFireTime: scheduler.nextFireTime,
    flotoSchedule: {
      ...(scheduler.flotoSchedule
        ? transformFlotoSchedule({
            flotoSchedule: scheduler.flotoSchedule || {},
          })
        : {}),
    },
  }
}

export function transformWOLSchedulerForServer(scheduler) {
  return {
    name: scheduler.name,
    description: scheduler.description,
    lastFiredTime: scheduler.lastFiredTime,
    nextFireTime: scheduler.nextFireTime,
    ...(scheduler.flotoSchedule && Object.keys(scheduler.flotoSchedule).length > 0
      ? {
          flotoSchedule: tranformFlotoScheduleForServer(scheduler.flotoSchedule),
        }
      : {}),
    targetComputerList: scheduler.targetComputerList,
  }
}

export function transformWOLScheduler(scheduler) {
  return {
    id: scheduler.id,
    name: scheduler.name,
    disabled: !scheduler.enabled,
    description: scheduler.description,
    lastFiredTime: scheduler.lastFiredTime,
    nextFireTime: scheduler.nextFireTime,
    flotoSchedule: {
      ...(scheduler.flotoSchedule
        ? transformFlotoSchedule({
            flotoSchedule: scheduler.flotoSchedule || {},
          })
        : {}),
    },
    targetComputerList: scheduler.targetComputerList,
  }
}

export function transformComputerForList(data) {
  return {
    id: data.assetId,
    assetTypeId: data.assetTypeId,
    name: data.assetName,
    ipAddress: data.ipAddress,
    hostName: data.hostName,
    macAddress: data.macAddress,
    subnetMask: data.subnetMask,
    wolRemark: data.wolRemark,
    wolStatus: data.wolStatus,
    lastUpdatedOn: data.lastUpdatedOn,
  }
}
