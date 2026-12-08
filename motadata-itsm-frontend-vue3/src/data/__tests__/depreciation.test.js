import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

import {
  transformDepreciation,
  transformDepreciationForServer,
  transformCostInfo,
  transformCost,
  transformCostForServer,
  transformAssetDepreciationForList,
} from '../depreciation'

describe('depreciation', () => {
  describe('transformDepreciation', () => {
    it('transforms all fields', () => {
      const input = {
        id: 1,
        name: 'Straight Line',
        salvageAmount: 100,
        depreciationDerivation: 'cost',
        depreciationMethod: 'straight_line',
        depreciationType: 'monthly',
        usefulLife: 60,
        refModel: 'asset',
        refId: 10,
        purchaseCost: 5000,
        productName: 'Laptop',
        deleteableOob: true,
        updatebleOob: false,
        currencyId: 1,
      }
      const result = transformDepreciation(input)
      expect(result.id).toBe(1)
      expect(result.moduleName).toBe('asset')
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
    })
  })

  describe('transformDepreciationForServer', () => {
    it('transforms for server', () => {
      const input = {
        name: 'Straight Line',
        salvageAmount: 100,
        depreciationDerivation: 'cost',
        depreciationMethod: 'straight_line',
        depreciationType: 'monthly',
        usefulLife: 60,
        currencyId: 1,
      }
      const result = transformDepreciationForServer(input)
      expect(result).toEqual(input)
      expect(result).not.toHaveProperty('id')
      expect(result).not.toHaveProperty('canDelete')
    })
  })

  describe('transformCostInfo', () => {
    it('transforms cost info fields', () => {
      const input = {
        bookValue: 4000,
        disposalAmount: 0,
        operationalAmount: 500,
        othersAmount: 100,
        purchaseAmount: 5000,
        totalAmount: 5600,
        currencyId: 1,
        upgradeAmount: 200,
        repairAmount: 300,
      }
      expect(transformCostInfo(input)).toEqual(input)
    })
  })

  describe('transformCost', () => {
    it('transforms cost fields', () => {
      const input = {
        id: 1,
        acquireDate: '2025-01-01',
        description: 'Purchase',
        amount: 5000,
        costFactor: 'purchase',
        refModel: 'asset',
        refId: 10,
        deleteableOob: true,
        updatebleOob: false,
        currencyId: 1,
      }
      const result = transformCost(input)
      expect(result.moduleName).toBe('asset')
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
    })
  })

  describe('transformCostForServer', () => {
    it('transforms for server', () => {
      const input = {
        name: 'Purchase',
        acquireDate: '2025-01-01',
        description: 'desc',
        amount: 5000,
        costFactor: 'purchase',
        currencyId: 1,
      }
      expect(transformCostForServer(input)).toEqual(input)
    })
  })

  describe('transformAssetDepreciationForList', () => {
    it('transforms with generated id', () => {
      const input = {
        depreciationDate: '2025-06-01',
        amount: 83.33,
        accumulatedAmount: 500,
        bookValue: 4500,
        remainingLife: 54,
        productName: 'Laptop',
        currencyId: 1,
      }
      const result = transformAssetDepreciationForList(input)
      expect(result.id).toBe('gen-id')
      expect(result.depreciationDate).toBe('2025-06-01')
      expect(result.bookValue).toBe(4500)
    })

    it('maps all fields including amount and accumulatedAmount', () => {
      const input = {
        depreciationDate: '2025-07-01',
        amount: 100,
        accumulatedAmount: 600,
        bookValue: 4400,
        remainingLife: 53,
        productName: 'Desktop',
        currencyId: 2,
      }
      const result = transformAssetDepreciationForList(input)
      expect(result.amount).toBe(100)
      expect(result.accumulatedAmount).toBe(600)
      expect(result.remainingLife).toBe(53)
      expect(result.productName).toBe('Desktop')
      expect(result.currencyId).toBe(2)
    })
  })

  describe('transformDepreciation - additional field coverage', () => {
    it('maps salvagePercentage and salvageValueType', () => {
      const input = {
        id: 1,
        salvagePercentage: 10,
        salvageValueType: 'percentage',
        deleteableOob: false,
        updatebleOob: true,
      }
      const result = transformDepreciation(input)
      expect(result.salvagePercentage).toBe(10)
      expect(result.salvageValueType).toBe('percentage')
    })

    it('maps purchaseCost and productName', () => {
      const input = {
        purchaseCost: 5000,
        productName: 'Monitor',
        deleteableOob: false,
        updatebleOob: false,
      }
      const result = transformDepreciation(input)
      expect(result.purchaseCost).toBe(5000)
      expect(result.productName).toBe('Monitor')
    })
  })

  describe('transformDepreciationForServer - additional coverage', () => {
    it('maps salvagePercentage and salvageValueType', () => {
      const input = {
        name: 'DDB',
        salvageAmount: 0,
        depreciationDerivation: 'rate',
        depreciationMethod: 'ddb',
        depreciationType: 'yearly',
        usefulLife: 36,
        currencyId: 1,
        salvagePercentage: 5,
        salvageValueType: 'percentage',
      }
      const result = transformDepreciationForServer(input)
      expect(result.salvagePercentage).toBe(5)
      expect(result.salvageValueType).toBe('percentage')
    })
  })
})
