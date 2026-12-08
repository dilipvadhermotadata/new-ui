import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock moment with humanize support
vi.mock('@/utils/moment', () => ({
  default: {
    duration: vi.fn(() => ({ humanize: vi.fn(() => '2 days') })),
  },
}))

vi.mock('@/utils/password', () => ({
  getDecryptedPassword: vi.fn((v) => `decrypted_${v}`),
  getEncryptedPassword: vi.fn((v) => `encrypted_${v}`),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `formatted_${v}`),
}))

import {
  DEPLOYMENT_TYPE,
  IMAGE_STATUS,
  INSTALLATION_STATUS,
  transformDeploymentTask,
  transformDeploymentTaskForServer,
  transformImage,
  transformImageForServer,
  transformInstallation,
  transformInstallationForServer,
} from '../os-deployment'

import Moment from '@/utils/moment'
import { getDecryptedPassword, getEncryptedPassword } from '@/utils/password'
import datetime from '@/filters/datetime'

describe('os-deployment', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('constants', () => {
    it('DEPLOYMENT_TYPE has MANUAL and PASSCODE', () => {
      expect(DEPLOYMENT_TYPE.MANUAL).toBe('manual')
      expect(DEPLOYMENT_TYPE.PASSCODE).toBe('passcode')
    })

    it('IMAGE_STATUS has ACTIVE and INACTIVE', () => {
      expect(IMAGE_STATUS.ACTIVE).toBe('ACTIVE')
      expect(IMAGE_STATUS.INACTIVE).toBe('INACTIVE')
    })

    it('INSTALLATION_STATUS has IN_PROGRESS and FAILED', () => {
      expect(INSTALLATION_STATUS.IN_PROGRESS).toBe('IN_PROGRESS')
      expect(INSTALLATION_STATUS.FAILED).toBe('FAILED')
    })
  })

  describe('transformDeploymentTask', () => {
    const baseData = {
      id: 1,
      name: 'ODT-1',
      displayName: 'Test Task',
      imageId: 10,
      osImageRest: { id: 10 },
      expiryTime: 0,
      startTime: 0,
      deploymentType: 'passcode',
      passcode: null,
      createdById: 5,
      createdTime: 1000,
      updatedById: 6,
      updatedTime: 2000,
      updatedByName: 'Admin',
      removed: false,
    }

    it('maps basic fields correctly', () => {
      const result = transformDeploymentTask(baseData)
      expect(result.id).toBe(1)
      expect(result.name).toBe('ODT-1')
      expect(result.displayName).toBe('Test Task')
      expect(result.imageId).toBe(10)
      expect(result.deploymentType).toBe('passcode')
      expect(result.createdById).toBe(5)
      expect(result.createdTime).toBe(1000)
    })

    it('maps osImageRest correctly', () => {
      const result = transformDeploymentTask(baseData)
      expect(result.osImageRest).toEqual({ id: 10 })
    })

    it('maps imageSharedDriveUsername from the resolved image', () => {
      const data = { ...baseData, imageSharedDriveUsername: 'CORP\\svc_image' }
      const result = transformDeploymentTask(data)
      expect(result.imageSharedDriveUsername).toBe('CORP\\svc_image')
    })

    it('sets osImageRest to null when not provided', () => {
      const data = { ...baseData, osImageRest: undefined }
      const result = transformDeploymentTask(data)
      expect(result.osImageRest).toBeNull()
    })

    it('sets neverExpires = true when expiryTime is 0', () => {
      const result = transformDeploymentTask({ ...baseData, expiryTime: 0 })
      expect(result.isPasscodeExpired).toBe(false)
      expect(result.passcodeExpiryDate).toBeNull()
      expect(result.passcodeExpiryRemaining).toBeNull()
    })

    it('decrypts passcode when present', () => {
      const data = { ...baseData, passcode: 'encrypted_pass' }
      const result = transformDeploymentTask(data)
      expect(getDecryptedPassword).toHaveBeenCalledWith('encrypted_pass')
      expect(result.passcode).toBe('decrypted_encrypted_pass')
    })

    it('sets passcode to null when not provided', () => {
      const result = transformDeploymentTask({ ...baseData, passcode: null })
      expect(result.passcode).toBeNull()
    })

    it('formats expiryDate when expiryTime is non-zero and not expired', () => {
      const futureTime = Date.now() + 1000000
      const data = { ...baseData, expiryTime: futureTime }
      const result = transformDeploymentTask(data)
      expect(datetime).toHaveBeenCalledWith(futureTime)
      expect(result.passcodeExpiryDate).toBe(`formatted_${futureTime}`)
    })

    it('marks isPasscodeExpired = true when expiryTime is in the past', () => {
      const pastTime = Date.now() - 1000000
      const data = { ...baseData, expiryTime: pastTime }
      const result = transformDeploymentTask(data)
      expect(result.isPasscodeExpired).toBe(true)
      expect(result.passcodeExpiryRemaining).toBeNull()
    })

    it('sets passcodeExpiryRemaining when not expired and has expiry', () => {
      const futureTime = Date.now() + 5000000
      const data = { ...baseData, expiryTime: futureTime }
      const result = transformDeploymentTask(data)
      expect(Moment.duration).toHaveBeenCalled()
      expect(result.passcodeExpiryRemaining).toBe('2 days')
    })

    it('maps removed field', () => {
      const result = transformDeploymentTask({ ...baseData, removed: true })
      expect(result.removed).toBe(true)
    })

    it('defaults expiryTime and startTime to 0 when absent', () => {
      const data = { id: 1 }
      const result = transformDeploymentTask(data)
      expect(result.expiryTime).toBe(0)
      expect(result.startTime).toBe(0)
    })
  })

  describe('transformDeploymentTaskForServer', () => {
    it('maps required fields to server format', () => {
      const data = {
        displayName: 'Task',
        imageId: 5,
        deploymentType: 'manual',
      }
      const result = transformDeploymentTaskForServer(data)
      expect(result.displayName).toBe('Task')
      expect(result.imageId).toBe(5)
      expect(result.deploymentType).toBe('manual')
    })

    it('defaults deploymentType to PASSCODE when not provided', () => {
      const data = { displayName: 'Task', imageId: 5 }
      const result = transformDeploymentTaskForServer(data)
      expect(result.deploymentType).toBe(DEPLOYMENT_TYPE.PASSCODE)
    })

    it('includes expiryTime when provided', () => {
      const data = { displayName: 'T', imageId: 1, deploymentType: 'passcode', expiryTime: 12345 }
      const result = transformDeploymentTaskForServer(data)
      expect(result.expiryTime).toBe(12345)
    })

    it('does not include expiryTime when undefined', () => {
      const data = { displayName: 'T', imageId: 1 }
      const result = transformDeploymentTaskForServer(data)
      expect('expiryTime' in result).toBe(false)
    })

    it('includes startTime when provided', () => {
      const data = { displayName: 'T', imageId: 1, startTime: 9999 }
      const result = transformDeploymentTaskForServer(data)
      expect(result.startTime).toBe(9999)
    })

    it('does not include startTime when undefined', () => {
      const data = { displayName: 'T', imageId: 1 }
      const result = transformDeploymentTaskForServer(data)
      expect('startTime' in result).toBe(false)
    })

    it('includes passcode when provided', () => {
      const data = { displayName: 'T', imageId: 1, passcode: 'abc123' }
      const result = transformDeploymentTaskForServer(data)
      expect(result.passcode).toBe('abc123')
    })

    it('does not include passcode when undefined', () => {
      const data = { displayName: 'T', imageId: 1 }
      const result = transformDeploymentTaskForServer(data)
      expect('passcode' in result).toBe(false)
    })
  })

  describe('transformImage', () => {
    const imageData = {
      id: 1,
      name: 'ubuntu-22',
      displayName: 'Ubuntu 22.04',
      imagePath: '/images/ubuntu.iso',
      pollerId: 3,
      metadata: { arch: 'x64' },
      sharedDriveUsername: 'CORP\\svc_image',
      imageSize: '4GB',
      osVersion: '22.04',
      architecture: 'x64',
      createdById: 1,
      createdTime: 1000,
      updatedById: 2,
      updatedTime: 2000,
      updatedByName: 'Admin',
      removed: false,
    }

    it('maps all fields correctly', () => {
      const result = transformImage(imageData)
      expect(result.id).toBe(1)
      expect(result.name).toBe('ubuntu-22')
      expect(result.displayName).toBe('Ubuntu 22.04')
      expect(result.imagePath).toBe('/images/ubuntu.iso')
      expect(result.pollerId).toBe(3)
      expect(result.metadata).toEqual({ arch: 'x64' })
      expect(result.size).toBe('4GB')
      expect(result.osVersion).toBe('22.04')
      expect(result.architecture).toBe('x64')
      expect(result.createdById).toBe(1)
      expect(result.updatedByName).toBe('Admin')
      expect(result.removed).toBe(false)
    })

    it('defaults metadata to empty object when not provided', () => {
      const data = { ...imageData, metadata: undefined }
      const result = transformImage(data)
      expect(result.metadata).toEqual({})
    })

    it('maps imageSize to size field', () => {
      const result = transformImage(imageData)
      expect(result.size).toBe('4GB')
    })

    it('maps sharedDriveUsername for list display', () => {
      const result = transformImage(imageData)
      expect(result.sharedDriveUsername).toBe('CORP\\svc_image')
    })

    it('never exposes a password field', () => {
      const result = transformImage({ ...imageData, sharedDrivePassword: 'secret' })
      expect('sharedDrivePassword' in result).toBe(false)
      expect('password' in result).toBe(false)
    })
  })

  describe('transformImageForServer', () => {
    it('maps fields to server format', () => {
      const data = {
        imagePath: '/path/to/image.iso',
        pollerId: 2,
        metadata: { arch: 'x86' },
        displayName: 'Centos 8',
      }
      const result = transformImageForServer(data)
      expect(result.imagePath).toBe('/path/to/image.iso')
      expect(result.pollerId).toBe(2)
      expect(result.metadata).toEqual({ arch: 'x86' })
      expect(result.displayName).toBe('Centos 8')
    })

    it('falls back to name when displayName not provided', () => {
      const data = { imagePath: '/p', pollerId: 1, name: 'image-name' }
      const result = transformImageForServer(data)
      expect(result.displayName).toBe('image-name')
    })

    it('defaults metadata to empty object when not provided', () => {
      const data = { imagePath: '/p', pollerId: 1, displayName: 'test' }
      const result = transformImageForServer(data)
      expect(result.metadata).toEqual({})
    })

    it('passes sharedDriveUsername through as plain text', () => {
      const data = {
        imagePath: '/p',
        pollerId: 1,
        pathType: 'private',
        sharedDriveUsername: 'CORP\\svc',
      }
      const result = transformImageForServer(data)
      expect(result.sharedDriveUsername).toBe('CORP\\svc')
    })

    it('encrypts sharedDrivePassword before sending', () => {
      const data = {
        imagePath: '/p',
        pollerId: 1,
        pathType: 'private',
        sharedDrivePassword: 'pw123',
      }
      const result = transformImageForServer(data)
      expect(getEncryptedPassword).toHaveBeenCalledWith('pw123')
      expect(result.sharedDrivePassword).toBe('encrypted_pw123')
    })

    it('omits sharedDrivePassword when not provided (no empty ciphertext)', () => {
      const data = {
        imagePath: '/p',
        pollerId: 1,
        pathType: 'private',
        sharedDriveUsername: 'CORP\\svc',
      }
      const result = transformImageForServer(data)
      expect('sharedDrivePassword' in result).toBe(false)
      expect(getEncryptedPassword).not.toHaveBeenCalled()
    })

    it('omits shared drive credentials entirely on a PUBLIC path', () => {
      const data = {
        imagePath: '/p',
        pollerId: 1,
        pathType: 'public',
        sharedDriveUsername: 'CORP\\svc',
        sharedDrivePassword: 'pw123',
      }
      const result = transformImageForServer(data)
      expect('sharedDriveUsername' in result).toBe(false)
      expect('sharedDrivePassword' in result).toBe(false)
      expect(getEncryptedPassword).not.toHaveBeenCalled()
    })
  })

  describe('transformInstallation', () => {
    const installData = {
      id: 1,
      refId: 'REF-001',
      name: 'install-1',
      imageId: 5,
      macAddress: 'AA:BB:CC:DD:EE:FF',
      installationStatus: 'IN_PROGRESS',
      deploymentStartTime: 1000,
      remarks: 'Test install',
      createdById: 10,
      createdTime: 2000,
      updatedById: 11,
      updatedTime: 3000,
      updatedByName: 'Admin',
      removed: false,
    }

    it('maps all fields correctly', () => {
      const result = transformInstallation(installData)
      expect(result.id).toBe(1)
      expect(result.refId).toBe('REF-001')
      expect(result.name).toBe('install-1')
      expect(result.imageId).toBe(5)
      expect(result.macAddress).toBe('AA:BB:CC:DD:EE:FF')
      expect(result.installationStatus).toBe('IN_PROGRESS')
      expect(result.deploymentStartTime).toBe(1000)
      expect(result.remarks).toBe('Test install')
      expect(result.createdById).toBe(10)
      expect(result.updatedByName).toBe('Admin')
      expect(result.removed).toBe(false)
    })
  })

  describe('transformInstallationForServer', () => {
    it('maps fields for server format', () => {
      const data = {
        name: 'install-1',
        macAddress: 'AA:BB:CC:DD:EE:FF',
        installationStatus: 'FAILED',
        deploymentStartTime: 1000,
        remarks: 'Failed install',
      }
      const result = transformInstallationForServer(data)
      expect(result.name).toBe('install-1')
      expect(result.macAddress).toBe('AA:BB:CC:DD:EE:FF')
      expect(result.installationStatus).toBe('FAILED')
      expect(result.deploymentStartTime).toBe(1000)
      expect(result.remarks).toBe('Failed install')
    })

    it('defaults installationStatus to IN_PROGRESS when not provided', () => {
      const data = { name: 'inst', macAddress: 'AA:BB' }
      const result = transformInstallationForServer(data)
      expect(result.installationStatus).toBe(INSTALLATION_STATUS.IN_PROGRESS)
    })

    it('does not include fields beyond defined mapping', () => {
      const data = {
        name: 'inst',
        macAddress: 'AA:BB',
        installationStatus: 'IN_PROGRESS',
        deploymentStartTime: 0,
        remarks: '',
        extraField: 'should_not_appear',
      }
      const result = transformInstallationForServer(data)
      expect(result.extraField).toBeUndefined()
    })
  })
})
