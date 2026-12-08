import { describe, it, expect, vi } from 'vitest'

vi.mock('../user', () => ({
  transformUserForVuex: vi.fn((u) => ({ id: u.id, name: u.name })),
}))

import {
  transformContractTypeForServer,
  transformContractTypeForClient,
  transformContract,
  transformContractForServer,
} from '@data/contract'

describe('contract.js', () => {
  describe('transformContractTypeForServer', () => {
    it('maps id, name, and description', () => {
      expect(transformContractTypeForServer({ id: 1, name: 'License', description: 'Desc' })).toEqual({
        id: 1,
        name: 'License',
        description: 'Desc',
      })
    })
  })

  describe('transformContractTypeForClient', () => {
    it('maps fields including canEdit and canDelete', () => {
      const result = transformContractTypeForClient({
        id: 10,
        name: 'Maintenance',
        description: 'Annual',
        updatebleOob: true,
        deleteableOob: false,
      })
      expect(result).toEqual({
        id: 10,
        name: 'Maintenance',
        description: 'Annual',
        canEdit: true,
        canDelete: false,
      })
    })
  })

  describe('transformContract', () => {
    const full = {
      id: 100,
      parentId: 50,
      name: 'Main',
      displayName: 'Main Display',
      description: 'Full desc',
      contractNumber: 'CN-001',
      technicianId: 5,
      contractStatus: 1,
      contractTypeId: 2,
      vendorId: 10,
      activationStartTime: 1700000000,
      activationEndTime: 1710000000,
      renewalDate: 1720000000,
      maintainceCost: 5000,
      currencyId: 1,
      tags: ['tag1'],
      renewalParentId: 0,
      userIds: [1, 2],
      notifyEmails: ['a@b.com'],
      notifyBeforeDays: 30,
      notifyReminderDays: 7,
      renewedStatus: 0,
      renewed: false,
      fileAttachments: [{ id: 1 }],
      departmentId: 3,
      shoulCancelChildContracts: false,
      childCancelDescription: '',
      removed: false,
      createdTime: 1690000000,
      updatedTime: 1695000000,
      createdById: 1,
      updatedById: 2,
      updatedByName: 'Admin',
      fieldValueDetails: { 1001: 'val1' },
      relationId: 55,
      vendorInfo: { id: 10 },
    }

    it('maps displayName to subject', () => {
      expect(transformContract(full).subject).toBe('Main Display')
    })

    it('maps removed to archived', () => {
      expect(transformContract({ ...full, removed: true }).archived).toBe(true)
    })

    it('maps createdTime to createdAt', () => {
      expect(transformContract(full).createdAt).toBe(1690000000)
    })

    it('maps updatedTime to updatedAt', () => {
      expect(transformContract(full).updatedAt).toBe(1695000000)
    })

    it('maps createdById to createdBy', () => {
      expect(transformContract(full).createdBy).toBe(1)
    })

    it('spreads fieldValueDetails into the result', () => {
      const result = transformContract(full)
      expect(result[1001]).toBe('val1')
      expect(result.fieldValueDetails).toEqual({ 1001: 'val1' })
    })

    it('defaults fieldValueDetails to empty object when null', () => {
      expect(transformContract({ ...full, fieldValueDetails: null }).fieldValueDetails).toEqual({})
    })

    it('calls transformUserForVuex for lastUpdatedByData', () => {
      const result = transformContract(full)
      expect(result.lastUpdatedByData).toEqual({ id: 2, name: 'Admin' })
    })
  })

  describe('transformContractForServer', () => {
    it('copies non-numeric, non-excluded keys', () => {
      const result = transformContractForServer({ id: 100, name: 'Test' })
      expect(result.id).toBe(100)
      expect(result.name).toBe('Test')
    })

    it('collects numeric keys into fieldValueDetails', () => {
      const result = transformContractForServer({ 1001: 'v1', 1002: 'v2' })
      expect(result.fieldValueDetails).toEqual({ 1001: 'v1', 1002: 'v2' })
    })

    it('merges existing fieldValueDetails with numeric keys', () => {
      const result = transformContractForServer({ fieldValueDetails: { 999: 'e' }, 1001: 'n' })
      expect(result.fieldValueDetails).toEqual({ 999: 'e', 1001: 'n' })
    })

    it('excludes vendorInfo from direct copy', () => {
      expect(transformContractForServer({ vendorInfo: { id: 10 } })).not.toHaveProperty('vendorInfo')
    })

    it('sets description to empty string when falsy but present', () => {
      expect(transformContractForServer({ description: null }).description).toBe('')
      expect(transformContractForServer({ description: '' }).description).toBe('')
    })

    it('preserves description when it has a value', () => {
      expect(transformContractForServer({ description: 'Desc' }).description).toBe('Desc')
    })

    it('does not add description when absent', () => {
      expect(transformContractForServer({ name: 'X' })).not.toHaveProperty('description')
    })

    it('creates fieldValueDetails when absent and numeric key present', () => {
      const result = transformContractForServer({ 2001: 'val' })
      expect(result.fieldValueDetails).toEqual({ 2001: 'val' })
    })
  })

  describe('transformContract - optional fields', () => {
    it('handles missing fieldValueDetails and returns empty spread', () => {
      const result = transformContract({
        id: 1,
        displayName: 'Test',
        fieldValueDetails: null,
        updatedById: 1,
        updatedByName: 'Admin',
      })
      expect(result.fieldValueDetails).toEqual({})
    })

    it('maps vendorInfo', () => {
      const result = transformContract({
        id: 1,
        vendorInfo: { id: 10, name: 'Vendor' },
        fieldValueDetails: {},
        updatedById: 1,
        updatedByName: 'Admin',
      })
      expect(result.vendorInfo).toEqual({ id: 10, name: 'Vendor' })
    })

    it('maps relationId', () => {
      const result = transformContract({
        id: 1,
        relationId: 99,
        fieldValueDetails: {},
        updatedById: 1,
        updatedByName: 'Admin',
      })
      expect(result.relationId).toBe(99)
    })
  })
})
