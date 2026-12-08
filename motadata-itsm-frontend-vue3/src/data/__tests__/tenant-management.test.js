import { describe, it, expect } from 'vitest'
import {
  transformTenant,
  transformTenantForCreate,
  transformTenantForUpdate,
  transformCount,
} from '../tenant-management'

describe('tenant-management', () => {
  describe('transformTenant', () => {
    it('transforms all fields', () => {
      const input = {
        id: 1,
        userFullName: 'Admin',
        userEmail: 'admin@test.com',
        companyName: 'Acme Corp',
        contantNumber: '555-1234',
        tenantIdentifier: 'acme',
        location: 'US',
        registrationDate: '2025-01-01',
        activationDate: '2025-01-02',
        expiryDate: '2026-01-01',
        statusChangeDate: '2025-01-02',
        disabled: false,
        timezone: 'UTC',
        lastActiveDate: '2025-06-01',
        isDefault: false,
        technicianCount: 10,
        hwAssetCount: 100,
        otherAssetCount: 50,
        endpointScopeCount: 200,
        subdomain: 'acme',
        usedTechnicianCount: 5,
        usedHardwareAssetCount: 40,
        usedOtherAssetCount: 20,
        usedEndpointScopeCount: 80,
        password: 'secret',
        preferredUrl: 'https://acme.test.com',
        ciCount: 300,
        usedCiCount: 150,
      }
      const result = transformTenant(input)
      expect(result.enabled).toBe(true)
      expect(result.hardwareAssetCount).toBe(100)
      expect(result.otherAssetCount).toBe(50)
      expect(result.endPointScopeCount).toBe(200)
    })

    it('inverts disabled to enabled', () => {
      const input = { disabled: true }
      expect(transformTenant(input).enabled).toBe(false)
    })
  })

  describe('transformTenantForCreate', () => {
    it('maps client field names to server field names', () => {
      const input = {
        hardwareAssetCount: 100,
        otherAssetCount: 50,
        endPointScopeCount: 200,
        userFullName: 'Admin',
      }
      const result = transformTenantForCreate(input)
      expect(result.hwAssetCount).toBe(100)
      expect(result.otherAssetCount).toBe(50)
      expect(result.endpointScopeCount).toBe(200)
    })
  })

  describe('transformTenantForUpdate', () => {
    it('returns only editable count fields', () => {
      const input = {
        technicianCount: 15,
        hardwareAssetCount: 150,
        otherAssetCount: 75,
        endPointScopeCount: 300,
        preferredUrl: 'https://new.test.com',
        ciCount: 400,
      }
      const result = transformTenantForUpdate(input)
      expect(result).toEqual({
        namedTechnicianCount: input.namedTechnicianCount,
        concurrentTechnicianCount: input.concurrentTechnicianCount,
        hwAssetCount: 150,
        otherAssetCount: 75,
        endpointScopeCount: 300,
        preferredUrl: 'https://new.test.com',
        ciCount: 400,
        maxConcurrentTechnicianCount: input.maxConcurrentTechnicianCount,
        vulnEndPointsCount: input.vulnEndPointsCount,
      })
    })
  })

  describe('transformCount', () => {
    it('transforms count data', () => {
      const input = {
        totalNamedTechnicianCount: 50,
        availableNamedTechnicianCount: 20,
        availableConcurrentTechnicianCount: 10,
        totalConcurrentTechnicianCount: 30,
        totalHwAssetCount: 500,
        availableHwAssetCount: 200,
        totalOtherAssetCount: 100,
        availableOtherAssetCount: 50,
        totalEndpointScopeCount: 1000,
        availableEndpointScopeCount: 500,
        totalCiCount: 2000,
        availableCiCount: 1000,
        totalMaxConcurrentTechnicianCount: 40,
        availableMaxConcurrentTechnicianCount: 15,
        availableVulnEndpointCount: 25,
        totalVulnEndpointCount: 60,
      }
      expect(transformCount(input)).toEqual(input)
    })
  })
})
