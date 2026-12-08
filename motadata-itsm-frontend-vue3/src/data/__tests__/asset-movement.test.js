import { describe, it, expect } from 'vitest'
import {
  transformAddress,
  transformAddressForServer,
  transformAssetMovement,
  transformAssetMovementForServer,
  transformAsset,
  transformMovementAndRepairHistory,
} from '@data/asset-movement'

describe('asset-movement.js', () => {
  describe('transformAddress', () => {
    it('transforms address fields', () => {
      const result = transformAddress({
        streetLine1: '123 Main',
        streetLine2: 'Suite 4',
        city: 'NYC',
        state: 'NY',
        country: 'US',
        zipCode: '10001',
      })
      expect(result).toEqual({
        streetLine1: '123 Main',
        streetLine2: 'Suite 4',
        city: 'NYC',
        state: 'NY',
        country: 'US',
        zipCode: '10001',
      })
    })
  })

  describe('transformAddressForServer', () => {
    it('transforms address for server', () => {
      const result = transformAddressForServer({
        streetLine1: '123 Main',
        city: 'NYC',
        state: 'NY',
        country: 'US',
        zipCode: '10001',
      })
      expect(result.streetLine1).toBe('123 Main')
      expect(result.zipCode).toBe('10001')
    })
  })

  describe('transformAssetMovement', () => {
    it('transforms movement with address mapping', () => {
      const result = transformAssetMovement({
        id: 1,
        name: 'Movement-01',
        movementType: 'transfer',
        streetLine1: '123 Main',
        streetLine2: 'Apt 5',
        city: 'NYC',
        zipCode: '10001',
        state: 'NY',
        country: 'US',
        status: 5,
        previousStatus: 3,
        createdById: 10,
        createdTime: 1000,
        updatedTime: 2000,
      })
      expect(result.id).toBe(1)
      expect(result.address.street).toBe('123 Main')
      expect(result.address.landmark).toBe('Apt 5')
      expect(result.address.city).toBe('NYC')
      expect(result.address.pinCode).toBe('10001')
      expect(result.statusId).toBe(5)
      expect(result.prevStatusId).toBe(3)
    })
  })

  describe('transformAssetMovementForServer', () => {
    it('maps address back to flat fields', () => {
      const result = transformAssetMovementForServer({
        name: 'Movement-01',
        address: {
          street: '123 Main',
          landmark: 'Apt 5',
          city: 'NYC',
          pinCode: '10001',
          state: 'NY',
          country: 'US',
        },
        statusId: 5,
      })
      expect(result.streetLine1).toBe('123 Main')
      expect(result.streetLine2).toBe('Apt 5')
      expect(result.city).toBe('NYC')
      expect(result.zipCode).toBe('10001')
      expect(result.status).toBe(5)
    })

    it('collects numeric keys into fieldValueDetails', () => {
      const result = transformAssetMovementForServer({
        name: 'Movement',
        1001: 'val1',
        1002: 'val2',
        address: { street: '' },
      })
      expect(result.fieldValueDetails['1001']).toBe('val1')
      expect(result.fieldValueDetails['1002']).toBe('val2')
    })

    it('defaults description to empty string', () => {
      const result = transformAssetMovementForServer({
        description: null,
        address: {},
      })
      expect(result.description).toBe('')
    })
  })

  describe('transformAsset', () => {
    it('maps asset fields', () => {
      const result = transformAsset({
        id: 1,
        name: 'Laptop-01',
        assetCondition: 'good',
        displayName: 'Laptop 01',
        statusId: 3,
        barCode: 'BC-001',
      })
      expect(result.id).toBe(1)
      expect(result.name).toBe('Laptop-01')
      expect(result.assetCondition).toBe('good')
    })
  })

  describe('transformMovementAndRepairHistory', () => {
    it('maps history fields with status rename', () => {
      const result = transformMovementAndRepairHistory({
        id: 1,
        name: 'History-01',
        fromLocation: 10,
        toLocation: 20,
        movementType: 'repair',
        status: 5,
        repairCost: 100,
      })
      expect(result.id).toBe(1)
      expect(result.statusId).toBe(5)
      expect(result.repairCost).toBe(100)
    })
  })

  describe('transformAssetMovementForServer - additional branches', () => {
    it('does not add address fields when address key is absent', () => {
      const result = transformAssetMovementForServer({ name: 'Movement' })
      expect(result).not.toHaveProperty('streetLine1')
      expect(result).not.toHaveProperty('city')
    })

    it('does not set status when statusId key is absent', () => {
      const result = transformAssetMovementForServer({ name: 'Movement' })
      expect(result).not.toHaveProperty('status')
    })

    it('sets status when statusId key is present', () => {
      const result = transformAssetMovementForServer({ statusId: 3 })
      expect(result.status).toBe(3)
    })

    it('creates fieldValueDetails from numeric keys when no existing fieldValueDetails', () => {
      const result = transformAssetMovementForServer({ 500: 'newval' })
      expect(result.fieldValueDetails['500']).toBe('newval')
    })

    it('merges numeric keys into existing fieldValueDetails', () => {
      const result = transformAssetMovementForServer({
        fieldValueDetails: { '100': 'existing' },
        500: 'new',
      })
      expect(result.fieldValueDetails['100']).toBe('existing')
      expect(result.fieldValueDetails['500']).toBe('new')
    })

    it('skips empty address fields', () => {
      const result = transformAssetMovementForServer({
        address: { street: '', city: 'NYC', pinCode: '' },
      })
      expect(result).not.toHaveProperty('streetLine1')
      expect(result.city).toBe('NYC')
      expect(result).not.toHaveProperty('zipCode')
    })

    it('preserves truthy description', () => {
      const result = transformAssetMovementForServer({ description: 'desc' })
      expect(result.description).toBe('desc')
    })
  })

  describe('transformAssetMovement - additional branches', () => {
    it('spreads fieldValueDetails into result', () => {
      const result = transformAssetMovement({
        fieldValueDetails: { custom: 'value' },
      })
      expect(result.custom).toBe('value')
    })

    it('handles missing fieldValueDetails gracefully', () => {
      const result = transformAssetMovement({ id: 1 })
      expect(result.fieldValueDetails).toBeUndefined()
    })
  })
})
