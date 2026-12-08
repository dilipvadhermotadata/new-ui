import { tranformFlotoScheduleForServer, transformFlotoSchedule } from '@data/report'
export function transformCloudNetwork(cloudNetwork) {
  return {
    id: cloudNetwork.id,
    name: cloudNetwork.name,
    cloudType: cloudNetwork.cloudType,
    discoveryStatus: cloudNetwork.discoveryStatus,
    discoveryDisabled: cloudNetwork.discoveryDisabled,
    lastRunDate: cloudNetwork.discoveryLastFiredTime,
    nextRunDate: cloudNetwork.discoveryNextFireTime,
    pollingStatus: cloudNetwork.pollingStatus,
    pollingLastRunDate: cloudNetwork.pollingLastFiredTime,
    pollingNextRunDate: cloudNetwork.pollingNextFireTime,
    pollingDisabled: cloudNetwork.pollingDisabled,
    createdBy: cloudNetwork.createdById,
    createdAt: cloudNetwork.createdTime,
    location: cloudNetwork.locationId,
    department: cloudNetwork.departmentId,
    // array to string
    excludeIpListInScan: (cloudNetwork.excludeIpListInScan || []).join(','),
    hostResolutionType: cloudNetwork.hostResolutionType,
    description: cloudNetwork.description,
    credentialIds: cloudNetwork.credentialIds,
    type: cloudNetwork.type,
    networkType: cloudNetwork.networkType,
    companyId: cloudNetwork.companyId,
    discoverySchedule: {
      ...(cloudNetwork.discoverySchedule
        ? transformFlotoSchedule({
            flotoSchedule: cloudNetwork.discoverySchedule || {},
          })
        : {}),
    },
    pollingSchedule: {
      ...(cloudNetwork.pollingSchedule
        ? transformFlotoSchedule({
            flotoSchedule: cloudNetwork.pollingSchedule || {},
          })
        : {}),
    },
    discoveryEmails: cloudNetwork.discoveryEmails,
    pollingEmails: cloudNetwork.pollingEmails,
    addAssetToCmdb: cloudNetwork.addAssetToCmdb,
    canDelete: cloudNetwork.deleteableOob,
    canEdit: cloudNetwork.updatebleOob,
    ...('ipList' in cloudNetwork
      ? {
          ipList: (cloudNetwork.ipList || []).join(','),
        }
      : {}),
    timeout: cloudNetwork.timeout,
    privateCloudType: cloudNetwork.privateCloudType,
    pollerId: cloudNetwork.pollerId,
    proxyConfigId: cloudNetwork.proxyConfigId,
  }
}

export function transformCloudNetworkForServer(cloudNetwork) {
  return {
    name: cloudNetwork.name,
    cloudType: cloudNetwork.cloudType,
    discoveryStatus: cloudNetwork.discoveryStatus,
    discoveryDisabled: cloudNetwork.discoveryDisabled,
    pollingStatus: cloudNetwork.pollingStatus,
    pollingDisabled: cloudNetwork.pollingDisabled,
    discoveryLastFiredTime: cloudNetwork.lastRunDate,
    discoveryNextFireTime: cloudNetwork.nextRunDate,
    createdBy: cloudNetwork.createdById,
    locationId: cloudNetwork.location,
    departmentId: cloudNetwork.department,
    hostResolutionType: cloudNetwork.hostResolutionType,
    description: cloudNetwork.description,
    credentialIds: cloudNetwork.credentialIds,
    companyId: cloudNetwork.companyId,
    ...(cloudNetwork.discoverySchedule && Object.keys(cloudNetwork.discoverySchedule).length > 0
      ? {
          discoverySchedule: tranformFlotoScheduleForServer(cloudNetwork.discoverySchedule),
        }
      : {}),
    ...(cloudNetwork.pollingSchedule && Object.keys(cloudNetwork.pollingSchedule).length > 0
      ? {
          pollingSchedule: tranformFlotoScheduleForServer(cloudNetwork.pollingSchedule),
        }
      : {}),
    discoveryEmails: cloudNetwork.discoveryEmails,
    pollingEmails: cloudNetwork.pollingEmails,
    addAssetToCmdb: cloudNetwork.addAssetToCmdb,
    type: cloudNetwork.type,
    networkType: cloudNetwork.networkType,
    ...('ipList' in cloudNetwork
      ? {
          ipList: (cloudNetwork.ipList || '').split(','),
        }
      : {}),
    timeout: cloudNetwork.timeout,
    privateCloudType: cloudNetwork.privateCloudType,
    pollerId: cloudNetwork.pollerId,
    proxyConfigId: cloudNetwork.proxyConfigId,
  }
}
