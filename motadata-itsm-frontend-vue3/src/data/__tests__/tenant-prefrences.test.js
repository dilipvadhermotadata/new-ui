import { describe, it, expect } from 'vitest'

import {
  transformTenant,
  transformTenantForCreate,
  transformTenantForUpdate,
  transformCount,
  transformTenantPrefrences,
  transformTenantPrefrencesForServer,
} from '@data/tenant-prefrences'

describe('tenant-prefrences.js', () => {
  describe('transformTenant', () => {
    it('transforms tenant', () => {
      const result = transformTenant({
        id: 1,
        userFullName: 'Admin',
        userEmail: 'admin@test.com',
        companyName: 'Company',
        contantNumber: '123',
        tenantIdentifier: 'tenant1',
        location: 'NYC',
        registrationDate: 1000,
        activationDate: 2000,
        expiryDate: 3000,
        statusChangeDate: 4000,
        disabled: false,
        timezone: 'UTC',
        lastActiveDate: 5000,
        isDefault: true,
        namedTechnicianCount: 10,
        hwAssetCount: 100,
        otherAssetCount: 50,
        endpointScopeCount: 200,
        subdomain: 'sub1',
        password: 'pass',
        preferredUrl: 'https://test.com',
        ciCount: 30,
        usedCiCount: 20,
        usedConcurrentTechnicianCount: 5,
        maxConcurrentTechnicianCount: 15,
        concurrentTechnicianCount: 8,
      })
      expect(result.id).toBe(1)
      expect(result.enabled).toBe(true)
      expect(result.hardwareAssetCount).toBe(100)
      expect(result.otherAssetCount).toBe(50)
      expect(result.endPointScopeCount).toBe(200)
    })

    it('sets enabled to false when disabled is true', () => {
      const result = transformTenant({ disabled: true })
      expect(result.enabled).toBe(false)
    })
  })

  describe('transformTenantForCreate', () => {
    it('transforms tenant for create', () => {
      const result = transformTenantForCreate({
        userFullName: 'Admin',
        userEmail: 'admin@test.com',
        companyName: 'Company',
        hardwareAssetCount: 100,
        otherAssetCount: 50,
        endPointScopeCount: 200,
        subdomain: 'sub1',
        password: 'pass',
        ciCount: 30,
        concurrentTechnicianCount: 8,
        maxConcurrentTechnicianCount: 15,
      })
      expect(result.userFullName).toBe('Admin')
      expect(result.hwAssetCount).toBe(100)
      expect(result.otherAssetCount).toBe(50)
      expect(result.endpointScopeCount).toBe(200)
    })
  })

  describe('transformTenantForUpdate', () => {
    it('transforms tenant for update', () => {
      const result = transformTenantForUpdate({
        namedTechnicianCount: 10,
        concurrentTechnicianCount: 8,
        hardwareAssetCount: 100,
        otherAssetCount: 50,
        endPointScopeCount: 200,
        preferredUrl: 'https://test.com',
        ciCount: 30,
        maxConcurrentTechnicianCount: 15,
      })
      expect(result.hwAssetCount).toBe(100)
      expect(result.endpointScopeCount).toBe(200)
      expect(result.namedTechnicianCount).toBe(10)
    })
  })

  describe('transformCount', () => {
    it('transforms count data', () => {
      const result = transformCount({
        totalNamedTechnicianCount: 10,
        availableNamedTechnicianCount: 5,
        totalHwAssetCount: 100,
        availableHwAssetCount: 80,
        totalCiCount: 30,
        availableCiCount: 20,
      })
      expect(result.totalNamedTechnicianCount).toBe(10)
      expect(result.availableNamedTechnicianCount).toBe(5)
      expect(result.totalHwAssetCount).toBe(100)
    })
  })

  describe('transformTenantPrefrences', () => {
    it('transforms tenant preferences', () => {
      const result = transformTenantPrefrences({
        sendUserActivationMail: true,
        baseUrl: 'https://test.com',
        qrCodeSupport: true,
        enableAssignmentRule: true,
        attachmentURLExpiryTimeUnit: 'hours',
        acceptancePeriodTimeUnit: 'minutes',
        reminderIntervalTimeUnit: 'days',
      })
      expect(result.sendUserActivationMail).toBe(true)
      expect(result.baseUrl).toBe('https://test.com')
      expect(result.attachmentURLExpiryTimeUnit).toBe('hours')
      expect(result.acceptancePeriodTimeUnit).toBe('minutes')
      expect(result.reminderIntervalTimeUnit).toBe('days')
    })

    it('defaults time units', () => {
      const result = transformTenantPrefrences({})
      expect(result.attachmentURLExpiryTimeUnit).toBe('days')
      expect(transformTenantPrefrences({ enableEmailToRequest: true })).not.toHaveProperty(
        'enableEmailToRequest'
      )
      expect(result.acceptancePeriodTimeUnit).toBe('days')
      expect(result.reminderIntervalTimeUnit).toBe('hours')
    })
  })

  describe('transformTenantPrefrencesForServer', () => {
    it('passes through all config keys', () => {
      const result = transformTenantPrefrencesForServer({
        sendUserActivationMail: true,
        baseUrl: 'https://test.com',
      })
      expect(result.sendUserActivationMail).toBe(true)
      expect(result.baseUrl).toBe('https://test.com')
    })

    it('passes through all keys without filtering', () => {
      const config = {
        key1: 'val1',
        key2: 123,
        key3: true,
        key4: null,
      }
      const result = transformTenantPrefrencesForServer(config)
      expect(result.key1).toBe('val1')
      expect(result.key2).toBe(123)
      expect(result.key3).toBe(true)
      expect(result.key4).toBeNull()
    })

    it('returns empty object for empty config', () => {
      const result = transformTenantPrefrencesForServer({})
      expect(result).toEqual({})
    })
  })

  describe('transformTenant - additional branches', () => {
    it('maps all fields correctly', () => {
      const result = transformTenant({
        id: 5,
        disabled: false,
        hwAssetCount: 200,
        otherAssetCount: 100,
        endpointScopeCount: 300,
      })
      expect(result.enabled).toBe(true)
      expect(result.hardwareAssetCount).toBe(200)
      expect(result.otherAssetCount).toBe(100)
      expect(result.endPointScopeCount).toBe(300)
    })
  })

  describe('transformTenantPrefrences - additional branches', () => {
    it('uses custom attachmentURLExpiryTimeUnit when provided', () => {
      const result = transformTenantPrefrences({ attachmentURLExpiryTimeUnit: 'hours' })
      expect(result.attachmentURLExpiryTimeUnit).toBe('hours')
    })

    it('uses custom acceptancePeriodTimeUnit when provided', () => {
      const result = transformTenantPrefrences({ acceptancePeriodTimeUnit: 'minutes' })
      expect(result.acceptancePeriodTimeUnit).toBe('minutes')
    })

    it('uses custom reminderIntervalTimeUnit when provided', () => {
      const result = transformTenantPrefrences({ reminderIntervalTimeUnit: 'days' })
      expect(result.reminderIntervalTimeUnit).toBe('days')
    })
  })

  describe('transformCount - additional branches', () => {
    it('maps all count fields', () => {
      const result = transformCount({
        totalNamedTechnicianCount: 10,
        availableNamedTechnicianCount: 8,
        availableConcurrentTechnicianCount: 3,
        totalConcurrentTechnicianCount: 5,
        totalHwAssetCount: 100,
        availableHwAssetCount: 80,
        totalOtherAssetCount: 50,
        availableOtherAssetCount: 40,
        totalEndpointScopeCount: 200,
        availableEndpointScopeCount: 150,
        totalCiCount: 30,
        availableCiCount: 20,
        totalMaxConcurrentTechnicianCount: 10,
        availableMaxConcurrentTechnicianCount: 7,
      })
      expect(result.availableConcurrentTechnicianCount).toBe(3)
      expect(result.totalEndpointScopeCount).toBe(200)
      expect(result.totalMaxConcurrentTechnicianCount).toBe(10)
      expect(result.availableMaxConcurrentTechnicianCount).toBe(7)
    })
  })
})
