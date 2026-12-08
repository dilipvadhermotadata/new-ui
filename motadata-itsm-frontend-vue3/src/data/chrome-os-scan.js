import { tranformFlotoScheduleForServer, transformFlotoSchedule } from './report'

export function transformChromeOsScanForServer(chromeOsScan) {
  return {
    name: chromeOsScan.name,
    description: chromeOsScan.description,
    locationId: chromeOsScan.location,
    departmentId: chromeOsScan.department,
    credentialId: chromeOsScan.credentialId,
    discoveryStatus: chromeOsScan.discoveryStatus,
    discoveryLastFiredTime: chromeOsScan.lastRunDate,
    discoveryNextFireTime: chromeOsScan.nextRunDate,
    discoveryDisabled: chromeOsScan.discoveryDisabled,
    pollingStatus: chromeOsScan.pollingStatus,
    pollingDisabled: chromeOsScan.pollingDisabled,
    ...(chromeOsScan.discoverySchedule && Object.keys(chromeOsScan.discoverySchedule).length > 0
      ? {
          discoverySchedule: tranformFlotoScheduleForServer(chromeOsScan.discoverySchedule),
        }
      : {}),
    ...(chromeOsScan.pollingSchedule && Object.keys(chromeOsScan.pollingSchedule).length > 0
      ? {
          pollingSchedule: tranformFlotoScheduleForServer(chromeOsScan.pollingSchedule),
        }
      : {}),
    discoveryEmails: chromeOsScan.discoveryEmails,
    pollingEmails: chromeOsScan.pollingEmails,
    addAssetToCmdb: chromeOsScan.addAssetToCmdb,
    pollerId: chromeOsScan.pollerId,
    type: 'ChromeOsNetworkRest',
    networkType: 'chrome_os_network',
  }
}

export function tansformChromeOsScan(chromeOsScan) {
  return {
    id: chromeOsScan.id,
    name: chromeOsScan.name,
    createdBy: chromeOsScan.createdById,
    location: chromeOsScan.locationId,
    department: chromeOsScan.departmentId,
    credentialId: chromeOsScan.credentialId,
    description: chromeOsScan.description,
    createdAt: chromeOsScan.createdTime,
    lastRunDate: chromeOsScan.discoveryLastFiredTime,
    nextRunDate: chromeOsScan.discoveryNextFireTime,
    pollingLastRunDate: chromeOsScan.pollingLastFiredTime,
    pollingNextRunDate: chromeOsScan.pollingNextFireTime,
    pollingDisabled: chromeOsScan.pollingDisabled,
    discoveryDisabled: chromeOsScan.discoveryDisabled,
    addAssetToCmdb: chromeOsScan.addAssetToCmdb,
    pollerId: chromeOsScan.pollerId,
    discoverySchedule: {
      ...(chromeOsScan.discoverySchedule
        ? transformFlotoSchedule({
            flotoSchedule: chromeOsScan.discoverySchedule || {},
          })
        : {}),
    },
    pollingSchedule: {
      ...(chromeOsScan.pollingSchedule
        ? transformFlotoSchedule({
            flotoSchedule: chromeOsScan.pollingSchedule || {},
          })
        : {}),
    },
  }
}
