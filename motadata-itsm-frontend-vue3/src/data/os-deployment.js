// ── OS Deployment Converters ──
// Backend DTOs: OsDeploymentRest, OsImageRest, OsInstallationRest
import Moment from '@/utils/moment'
import { getDecryptedPassword, getEncryptedPassword } from '@/utils/password'
import datetime from '@/filters/datetime'

// Enum mappings matching backend DeploymentType, ImageStatus, InstallationStatus
export const DEPLOYMENT_TYPE = {
  MANUAL: 'manual',
  PASSCODE: 'passcode',
}

export const IMAGE_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
}

export const INSTALLATION_STATUS = {
  IN_PROGRESS: 'IN_PROGRESS',
  FAILED: 'FAILED',
}

// ── Deployment Task ──

export function transformDeploymentTask(data) {
  // Backend sends expiryTime as absolute timestamp (0 = never expires)
  const expiryTime = data.expiryTime || 0
  const startTime = data.startTime || 0
  const neverExpires = expiryTime === 0
  const isPasscodeExpired = !neverExpires ? expiryTime < Date.now() : false
  const passcodeExpiryDate = !neverExpires ? datetime(expiryTime) : null
  const passcodeExpiryRemaining =
    !isPasscodeExpired && !neverExpires ? Moment.duration(expiryTime - Date.now()).humanize() : null

  return {
    id: data.id,
    // Backend: name = auto-generated ref ID (e.g. ODT-1), displayName = user-provided name
    name: data.name,
    displayName: data.displayName,
    imageId: data.imageId,
    imagePathType: data.imagePathType,
    imageSharedDriveUsername: data.imageSharedDriveUsername,
    // osImageRest is only populated in passcode lookup endpoint
    osImageRest: data.osImageRest || null,
    expiryTime,
    startTime,
    deploymentType: data.deploymentType,
    passcode: data.passcode ? getDecryptedPassword(data.passcode) : null,
    // Computed passcode expiry
    passcodeExpiryDate,
    passcodeExpiryRemaining,
    isPasscodeExpired,
    // Timestamps
    createdById: data.createdById,
    createdTime: data.createdTime,
    updatedById: data.updatedById,
    updatedTime: data.updatedTime,
    updatedByName: data.updatedByName,
    removed: data.removed,
  }
}

export function transformDeploymentTaskForServer(data) {
  const payload = {
    displayName: data.displayName,
    imageId: data.imageId,
    deploymentType: data.deploymentType || DEPLOYMENT_TYPE.PASSCODE,
  }
  if (data.expiryTime !== undefined) {
    payload.expiryTime = data.expiryTime
  }
  if (data.startTime !== undefined) {
    payload.startTime = data.startTime
  }
  if (data.passcode !== undefined) {
    payload.passcode = data.passcode
  }
  return payload
}

// ── OS Image ──

export function transformImage(data) {
  const metadata = data.metadata || {}
  return {
    id: data.id,
    name: data.name,
    displayName: data.displayName,
    imagePath: data.imagePath,
    pathType: data.pathType,
    pollerId: data.pollerId,
    // Domain\Username for list display; password is never returned by the server
    sharedDriveUsername: data.sharedDriveUsername,
    metadata,
    // Derived from metadata for list display
    size: data.imageSize,
    osVersion: data.osVersion,
    architecture: data.architecture,
    createdById: data.createdById,
    createdTime: data.createdTime,
    updatedById: data.updatedById,
    updatedTime: data.updatedTime,
    updatedByName: data.updatedByName,
    removed: data.removed,
  }
}

export function transformImageForServer(data) {
  const payload = {
    imagePath: data.imagePath,
    pathType: data.pathType,
    pollerId: data.pollerId,
    metadata: data.metadata || {},
    displayName: data.displayName || data.name,
  }
  if (data.pathType === 'private') {
    // Domain\Username sent as plain text (searchable/exportable server-side)
    payload.sharedDriveUsername = data.sharedDriveUsername
    // Write-only: encrypt before POST; never send an empty ciphertext
    if (data.sharedDrivePassword) {
      payload.sharedDrivePassword = getEncryptedPassword(data.sharedDrivePassword)
    }
  }
  return payload
}

// Edit sends only the editable fields; Image Storage Path, Path Type and Poller are locked server-side.
export function transformImageUpdateForServer(data) {
  const payload = {
    displayName: data.displayName || data.name,
  }
  if (data.pathType === 'private') {
    payload.sharedDriveUsername = data.sharedDriveUsername
    // Password is re-entered on every edit; encrypt the plaintext before PATCH.
    if (data.sharedDrivePassword) {
      payload.sharedDrivePassword = getEncryptedPassword(data.sharedDrivePassword)
    }
  }
  return payload
}

// ── OS Installation ──

export function transformInstallation(data) {
  return {
    id: data.id,
    refId: data.refId,
    name: data.name,
    imageId: data.imageId,
    macAddress: data.macAddress,
    installationStatus: data.installationStatus,
    deploymentStartTime: data.deploymentStartTime,
    remarks: data.remarks,
    createdById: data.createdById,
    createdTime: data.createdTime,
    updatedById: data.updatedById,
    updatedTime: data.updatedTime,
    updatedByName: data.updatedByName,
    removed: data.removed,
  }
}

export function transformInstallationForServer(data) {
  return {
    name: data.name,
    macAddress: data.macAddress,
    installationStatus: data.installationStatus || INSTALLATION_STATUS.IN_PROGRESS,
    deploymentStartTime: data.deploymentStartTime,
    remarks: data.remarks,
  }
}
