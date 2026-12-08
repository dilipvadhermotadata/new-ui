import { describe, it, expect } from 'vitest'
import { transformSoftwareLicense, transformSoftwareLicenseForServer } from '../software-license'

describe('software-license', () => {
  describe('transformSoftwareLicense', () => {
    it('transforms all fields and spreads fieldValueDetails', () => {
      const input = {
        id: 1,
        name: 'Office 365',
        displayName: 'Microsoft Office 365',
        productId: 10,
        licenceTypeId: 2,
        softwareAssetIds: [100],
        allocatedAssetIds: [200],
        allocationCount: 50,
        licenseKeys: ['KEY-001'],
        purchaseCount: 100,
        purchaseDate: '2025-01-01',
        expiryDate: '2026-01-01',
        ignoreVersion: false,
        cost: 999.99,
        currencyId: 1,
        version: '2024',
        description: 'Office suite',
        totalInstallation: 45,
        userAllocationCount: 30,
        userIds: [1, 2],
        licenseAttachment: [{ id: 1 }],
        invoiceDate: '2025-01-01',
        invoiceAttachment: [{ id: 2 }],
        purchaseOrderDate: '2024-12-01',
        purchaseOrderAttachment: [{ id: 3 }],
        underUtilizationLimit: 20,
        overUtilizationLimit: 80,
        compliance: 'compliant',
        inActive: false,
        removed: false,
        createdById: 5,
        createdTime: 1704067200000,
        deleteableOob: true,
        updatebleOob: false,
        isSuite: false,
        fieldValueDetails: { 1001: 'custom-value' },
      }
      const result = transformSoftwareLicense(input)
      expect(result.id).toBe(1)
      expect(result.disabled).toBe(false)
      expect(result.archived).toBe(false)
      expect(result.createdBy).toBe(5)
      expect(result.canDelete).toBe(true)
      expect(result[1001]).toBe('custom-value')
      expect(result.fieldValueDetails).toEqual({ 1001: 'custom-value' })
    })

    it('defaults attachments to empty arrays', () => {
      const input = {
        licenseAttachment: null,
        invoiceAttachment: undefined,
        purchaseOrderAttachment: null,
        inActive: false,
        removed: false,
        deleteableOob: false,
        updatebleOob: false,
      }
      const result = transformSoftwareLicense(input)
      expect(result.licenseAttachment).toEqual([])
      expect(result.invoiceAttachment).toEqual([])
      expect(result.purchaseOrderAttachment).toEqual([])
    })
  })

  describe('transformSoftwareLicenseForServer', () => {
    it('collects numeric keys into fieldValueDetails', () => {
      const input = {
        name: 'Office',
        1001: 'val1',
        1002: 'val2',
        fieldValueDetails: { 999: 'existing' },
      }
      const result = transformSoftwareLicenseForServer(input)
      expect(result.fieldValueDetails[1001]).toBe('val1')
      expect(result.fieldValueDetails[1002]).toBe('val2')
      expect(result.fieldValueDetails[999]).toBe('existing')
      expect(result.name).toBe('Office')
    })

    it('defaults description to empty string', () => {
      const input = { description: null }
      const result = transformSoftwareLicenseForServer(input)
      expect(result.description).toBe('')
    })

    it('wraps non-array softwareAssetIds into array', () => {
      const input = { softwareAssetIds: 100 }
      const result = transformSoftwareLicenseForServer(input)
      expect(result.softwareAssetIds).toEqual([100])
    })

    it('keeps array softwareAssetIds as-is', () => {
      const input = { softwareAssetIds: [100, 200] }
      const result = transformSoftwareLicenseForServer(input)
      expect(result.softwareAssetIds).toEqual([100, 200])
    })

    it('creates fieldValueDetails from numeric keys when no existing fieldValueDetails', () => {
      const input = { name: 'License', 999: 'standalone' }
      const result = transformSoftwareLicenseForServer(input)
      expect(result.fieldValueDetails['999']).toBe('standalone')
    })

    it('preserves description when truthy', () => {
      const input = { description: 'License description' }
      const result = transformSoftwareLicenseForServer(input)
      expect(result.description).toBe('License description')
    })

    it('does not set description when key is absent', () => {
      const input = { name: 'License' }
      const result = transformSoftwareLicenseForServer(input)
      expect(result.description).toBeUndefined()
    })

    it('does not add softwareAssetIds when key is absent', () => {
      const input = { name: 'License' }
      const result = transformSoftwareLicenseForServer(input)
      expect(result.softwareAssetIds).toBeUndefined()
    })
  })

  describe('transformSoftwareLicense - additional branches', () => {
    it('defaults fieldValueDetails to empty object when absent', () => {
      const result = transformSoftwareLicense({ inActive: false, removed: false })
      expect(result.fieldValueDetails).toEqual({})
    })

    it('maps inActive to disabled and removed to archived', () => {
      const result = transformSoftwareLicense({ inActive: true, removed: true })
      expect(result.disabled).toBe(true)
      expect(result.archived).toBe(true)
    })
  })

  describe('location / department / vendor / company', () => {
    it('maps the four ids from the server payload', () => {
      const result = transformSoftwareLicense({
        locationId: 7,
        departmentId: 2,
        vendorId: 5,
        companyId: 9,
      })
      expect(result).toMatchObject({ locationId: 7, departmentId: 2, vendorId: 5, companyId: 9 })
    })

    it('keeps the four ids (including unset 0) when sending to the server', () => {
      const result = transformSoftwareLicenseForServer({
        locationId: 7,
        departmentId: 0,
        vendorId: 5,
        companyId: 0,
      })
      expect(result).toMatchObject({ locationId: 7, departmentId: 0, vendorId: 5, companyId: 0 })
      expect(result.fieldValueDetails).toBeUndefined()
    })
  })
})
