import { tranformFlotoScheduleForServer, transformFlotoSchedule } from '@data/report'

export function transformSccmScan(sccmScan) {
  return {
    // array to string
    id: sccmScan.id,
    name: sccmScan.name,
    authenticationType: sccmScan.authenticationType,
    userName: sccmScan.userName,
    password: sccmScan.password,
    dbName: sccmScan.dbName,
    port: sccmScan.port,
    hostName: sccmScan.hostName,
    domainName: sccmScan.domainName,
    discoveryStatus: sccmScan.discoveryStatus,
    discoveryDisabled: sccmScan.discoveryDisabled,
    lastRunDate: sccmScan.discoveryLastFiredTime,
    nextRunDate: sccmScan.discoveryNextFireTime,
    pollingStatus: sccmScan.pollingStatus,
    pollingDisabled: sccmScan.pollingDisabled,
    pollingLastRunDate: sccmScan.pollingLastFiredTime,
    pollingNextRunDate: sccmScan.pollingNextFireTime,
    description: sccmScan.description,
    location: sccmScan.locationId,
    department: sccmScan.departmentId,
    companyId: sccmScan.companyId,
    createdBy: sccmScan.createdById,
    createdAt: sccmScan.createdTime,
    pollingEmails: sccmScan.pollingEmails,
    discoveryEmails: sccmScan.discoveryEmails,
    addAssetToCmdb: sccmScan.addAssetToCmdb,
    discoverySchedule: {
      ...(sccmScan.discoverySchedule
        ? transformFlotoSchedule({
            flotoSchedule: sccmScan.discoverySchedule || {},
          })
        : {}),
    },
    pollingSchedule: {
      ...(sccmScan.pollingSchedule
        ? transformFlotoSchedule({
            flotoSchedule: sccmScan.pollingSchedule || {},
          })
        : {}),
    },
    type: sccmScan.type,
    networkType: sccmScan.networkType,
    canDelete: sccmScan.deleteableOob,
    canEdit: sccmScan.updatebleOob,
    pollerId: sccmScan.pollerId,
  }
}

export function transformSccmScanForServer(sccmScan) {
  return {
    // string to array
    name: sccmScan.name,
    authenticationType: sccmScan.authenticationType,
    userName: sccmScan.userName,
    password: sccmScan.password,
    dbName: sccmScan.dbName,
    port: sccmScan.port,
    hostName: sccmScan.hostName,
    domainName: sccmScan.domainName,
    discoveryStatus: sccmScan.discoveryStatus,
    discoveryDisabled: sccmScan.discoveryDisabled,
    lastRunDate: sccmScan.discoveryLastFiredTime,
    nextRunDate: sccmScan.discoveryNextFireTime,
    pollingStatus: sccmScan.pollingStatus,
    pollingDisabled: sccmScan.pollingDisabled,
    pollingLastRunDate: sccmScan.pollingLastFiredTime,
    pollingNextRunDate: sccmScan.pollingNextFireTime,
    discoveryLastFiredTime: sccmScan.lastRunDate,
    discoveryNextFireTime: sccmScan.nextRunDate,
    createdBy: sccmScan.createdById,
    pollingEmails: sccmScan.pollingEmails,
    discoveryEmails: sccmScan.discoveryEmails,
    addAssetToCmdb: sccmScan.addAssetToCmdb,
    ...(sccmScan.discoverySchedule && Object.keys(sccmScan.discoverySchedule).length > 0
      ? {
          discoverySchedule: tranformFlotoScheduleForServer(sccmScan.discoverySchedule),
        }
      : {}),
    ...(sccmScan.pollingSchedule && Object.keys(sccmScan.pollingSchedule).length > 0
      ? {
          pollingSchedule: tranformFlotoScheduleForServer(sccmScan.pollingSchedule),
        }
      : {}),
    locationId: sccmScan.location,
    departmentId: sccmScan.department,
    companyId: sccmScan.companyId,
    description: sccmScan.description,
    type: 'SCCMNetworkRest',
    networkType: 'sccm_network',
    pollerId: sccmScan.pollerId,
  }
}
