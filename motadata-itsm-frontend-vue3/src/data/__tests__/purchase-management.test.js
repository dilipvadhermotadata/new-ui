import { describe, it, expect } from 'vitest'
import {
  transformGlCodeForServer,
  transformGlCodeForClient,
  transformCostCenterForServer,
  transformCostCenterForClient,
  transformAddressForClient,
  transformAddressForServer,
} from '../purchase-management'

describe('purchase-management', () => {
  describe('transformGlCodeForServer', () => {
    it('transforms GL code for server', () => {
      const input = { id: 1, name: 'GL-001', glCode: '4000', description: 'Revenue' }
      expect(transformGlCodeForServer(input)).toEqual(input)
    })
  })

  describe('transformGlCodeForClient', () => {
    it('transforms GL code for client with canEdit/canDelete', () => {
      const input = {
        id: 1, name: 'GL-001', glCode: '4000', description: 'Revenue',
        updatebleOob: true, deleteableOob: false,
      }
      const result = transformGlCodeForClient(input)
      expect(result.canEdit).toBe(true)
      expect(result.canDelete).toBe(false)
      expect(result.id).toBe(1)
    })
  })

  describe('transformCostCenterForServer', () => {
    it('transforms cost center for server', () => {
      const input = {
        id: 1, name: 'IT Dept', costCenterCode: 'CC-001',
        technicianId: 5, departmentId: 10, companyId: 1, description: 'IT',
      }
      expect(transformCostCenterForServer(input)).toEqual(input)
    })
  })

  describe('transformCostCenterForClient', () => {
    it('transforms cost center for client with canEdit/canDelete', () => {
      const input = {
        id: 1, name: 'IT Dept', costCenterCode: 'CC-001',
        technicianId: 5, departmentId: 10, companyId: 1, description: 'IT',
        updatebleOob: true, deleteableOob: true,
      }
      const result = transformCostCenterForClient(input)
      expect(result.canEdit).toBe(true)
      expect(result.canDelete).toBe(true)
    })
  })

  describe('transformAddressForClient', () => {
    it('transforms address for client', () => {
      const input = {
        id: 1, name: 'HQ', streetLine: '123 Main', city: 'NYC',
        state: 'NY', country: 'US', landmark: 'Near park', zipCode: '10001',
      }
      expect(transformAddressForClient(input)).toEqual(input)
    })
  })

  describe('transformAddressForServer', () => {
    it('transforms address for server', () => {
      const input = {
        id: 1, name: 'HQ', streetLine: '123 Main', city: 'NYC',
        state: 'NY', country: 'US', landmark: 'Near park', zipCode: '10001',
      }
      expect(transformAddressForServer(input)).toEqual(input)
    })
  })
})
