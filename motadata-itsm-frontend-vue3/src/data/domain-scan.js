import { tranformFlotoScheduleForServer, transformFlotoSchedule } from '@data/report'

export function transformDomainScan(domainScan) {
  return {
    // array to string
    id: domainScan.id,
    name: domainScan.name,
    domainControllerName: domainScan.domainControllerName,
    ou: domainScan.ou,
    userName: domainScan.username,
    password: domainScan.password,
    domainName: domainScan.domainName,
    discoveryStatus: domainScan.discoveryStatus,
    discoveryDisabled: domainScan.discoveryDisabled,
    lastRunDate: domainScan.discoveryLastFiredTime,
    nextRunDate: domainScan.discoveryNextFireTime,
    pollingStatus: domainScan.pollingStatus,
    pollingDisabled: domainScan.pollingDisabled,
    pollingLastRunDate: domainScan.pollingLastFiredTime,
    pollingNextRunDate: domainScan.pollingNextFireTime,
    createdBy: domainScan.createdById,
    createdAt: domainScan.createdTime,
    discoverySchedule: {
      ...(domainScan.discoverySchedule
        ? transformFlotoSchedule({
            flotoSchedule: domainScan.discoverySchedule || {},
          })
        : {}),
    },
    pollingSchedule: {
      ...(domainScan.pollingSchedule
        ? transformFlotoSchedule({
            flotoSchedule: domainScan.pollingSchedule || {},
          })
        : {}),
    },
    discoveryEmails: domainScan.discoveryEmails,
    pollingEmails: domainScan.pollingEmails,
    addAssetToCmdb: domainScan.addAssetToCmdb,
    location: domainScan.locationId,
    department: domainScan.departmentId,
    usedBy: domainScan.usedById,
    departmentFieldAD: domainScan.departmentFieldAD,
    locationFieldAD: domainScan.locationFieldAD,
    usedByFieldAD: domainScan.usedByFieldAD,
    createdepartment: domainScan.createdepartment,
    createlocation: domainScan.createlocation,
    createusedby: domainScan.createusedby,
    departmentToggle: !!domainScan.departmentFieldAD,
    locationToggle: !!domainScan.locationFieldAD,
    usedbyToggle: !!domainScan.usedByFieldAD,
    excludeIpListInScan: (domainScan.excludeIpListInScan || []).join(','),
    description: domainScan.description,
    type: domainScan.type,
    networkType: domainScan.networkType,
    canDelete: domainScan.deleteableOob,
    canEdit: domainScan.updatebleOob,
    pollerId: domainScan.pollerId,
    companyId: domainScan.companyId,
  }
}

export function transformDomainScanForServer(domainScan) {
  return {
    // string to array
    name: domainScan.name,
    domainControllerName: domainScan.domainControllerName,
    ou: domainScan.ou,
    username: domainScan.userName,
    password: domainScan.password,
    domainName: domainScan.domainName,
    discoveryStatus: domainScan.discoveryStatus,
    discoveryDisabled: domainScan.discoveryDisabled,
    pollingStatus: domainScan.pollingStatus,
    pollingDisabled: domainScan.pollingDisabled,
    discoveryLastFiredTime: domainScan.lastRunDate,
    discoveryNextFireTime: domainScan.nextRunDate,
    createdBy: domainScan.createdById,
    ...(domainScan.discoverySchedule && Object.keys(domainScan.discoverySchedule).length > 0
      ? {
          discoverySchedule: tranformFlotoScheduleForServer(domainScan.discoverySchedule),
        }
      : {}),
    ...(domainScan.pollingSchedule && Object.keys(domainScan.pollingSchedule).length > 0
      ? {
          pollingSchedule: tranformFlotoScheduleForServer(domainScan.pollingSchedule),
        }
      : {}),
    discoveryEmails: domainScan.discoveryEmails,
    pollingEmails: domainScan.pollingEmails,
    addAssetToCmdb: domainScan.addAssetToCmdb,
    locationId: domainScan.location,
    departmentId: domainScan.department,
    usedById: domainScan.usedBy,
    ...(domainScan.departmentToggle
      ? {
          departmentFieldAD: domainScan.departmentFieldAD,
          createdepartment: domainScan.createdepartment,
        }
      : {
          departmentFieldAD: '',
        }),
    ...(domainScan.locationToggle
      ? {
          locationFieldAD: domainScan.locationFieldAD,
          createlocation: domainScan.createlocation,
        }
      : {
          locationFieldAD: '',
        }),
    ...(domainScan.usedbyToggle
      ? {
          usedByFieldAD: domainScan.usedByFieldAD,
          createusedby: domainScan.createusedby,
        }
      : {
          usedByFieldAD: '',
        }),

    departmentToggle: !!domainScan.departmentFieldAD,
    locationToggle: !!domainScan.locationFieldAD,
    usedbyToggle: !!domainScan.usedByFieldAD,
    excludeIpListInScan: (domainScan.excludeIpListInScan || '').split(','),
    description: domainScan.description,
    companyId: domainScan.companyId,
    type: 'DomainNetworkRest',
    networkType: 'domain_network',
    pollerId: domainScan.pollerId,
  }
}
