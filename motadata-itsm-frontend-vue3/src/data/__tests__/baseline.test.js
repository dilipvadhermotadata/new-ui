import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@data/qualification', () => ({
  transformQualification: vi.fn((q) => ({ mocked: true, input: q })),
  transformQualificationForServer: vi.fn((q) => ({ mockedServer: true, input: q })),
}))
vi.mock('@data/report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => ({ mockedScheduleServer: true })),
  transformFlotoSchedule: vi.fn((s) => ({ mockedSchedule: true })),
}))

import {
  NUMBER_TYPE_ATTRIBUTES,
  BOOLEAN_TYPE_ATTRIBUTES,
  transformRuleValue,
  transformRules,
  transformRulesForServer,
  transformBaseline,
  transformBaselineForServer,
  transformScheduleForServer,
  transformSchedule,
  transformAvailableColumn,
} from '@data/baseline'

describe('baseline.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // =========================================================================
  // Constants
  // =========================================================================
  describe('NUMBER_TYPE_ATTRIBUTES', () => {
    it('is an array containing known number attributes', () => {
      expect(Array.isArray(NUMBER_TYPE_ATTRIBUTES)).toBe(true)
      expect(NUMBER_TYPE_ATTRIBUTES).toContain('locationId')
      expect(NUMBER_TYPE_ATTRIBUTES).toContain('assignedDepartmentId')
      expect(NUMBER_TYPE_ATTRIBUTES).toContain('productId')
      expect(NUMBER_TYPE_ATTRIBUTES).toContain('vendorId')
      expect(NUMBER_TYPE_ATTRIBUTES).toContain('companyId')
      expect(NUMBER_TYPE_ATTRIBUTES).toContain('RamComponent.size')
      expect(NUMBER_TYPE_ATTRIBUTES).toContain('ProcessorComponent.cpuSpeed')
      expect(NUMBER_TYPE_ATTRIBUTES).toContain('ComputerPropertyGroup.memorySize')
    })
  })

  describe('BOOLEAN_TYPE_ATTRIBUTES', () => {
    it('is an array containing known boolean attributes', () => {
      expect(Array.isArray(BOOLEAN_TYPE_ATTRIBUTES)).toBe(true)
      expect(BOOLEAN_TYPE_ATTRIBUTES).toContain('ComputerPropertyGroup.partOfDomain')
      expect(BOOLEAN_TYPE_ATTRIBUTES).toContain('ComputerSystemComponent.partOfDomain')
      expect(BOOLEAN_TYPE_ATTRIBUTES).toContain('NetworkAdapterComponent.dhcpEnable')
    })
  })

  // =========================================================================
  // transformRuleValue
  // =========================================================================
  describe('transformRuleValue', () => {
    it('converts to number for NUMBER_TYPE_ATTRIBUTES', () => {
      expect(transformRuleValue('42', 'locationId')).toBe(42)
      expect(transformRuleValue('0', 'vendorId')).toBe(0)
      expect(transformRuleValue('3.14', 'RamComponent.size')).toBeCloseTo(3.14)
    })

    it('converts to boolean for BOOLEAN_TYPE_ATTRIBUTES', () => {
      expect(transformRuleValue('true', 'ComputerPropertyGroup.partOfDomain')).toBe(true)
      expect(transformRuleValue('false', 'ComputerPropertyGroup.partOfDomain')).toBe(false)
    })

    it('returns value as-is for unknown keys', () => {
      expect(transformRuleValue('hello', 'unknownKey')).toBe('hello')
      expect(transformRuleValue(42, 'unknownKey')).toBe(42)
    })

    it('handles all NUMBER_TYPE_ATTRIBUTES correctly', () => {
      for (const attr of NUMBER_TYPE_ATTRIBUTES) {
        expect(typeof transformRuleValue('1', attr)).toBe('number')
      }
    })

    it('handles all BOOLEAN_TYPE_ATTRIBUTES correctly', () => {
      for (const attr of BOOLEAN_TYPE_ATTRIBUTES) {
        expect(typeof transformRuleValue('true', attr)).toBe('boolean')
      }
    })
  })

  // =========================================================================
  // transformRules / transformRulesForServer
  // =========================================================================
  describe('transformRules', () => {
    it('transforms rule with guid and converted value', () => {
      const result = transformRules({ value: '10', propKey: 'locationId' })
      expect(result).toEqual({ guid: 'mock-guid', value: 10, key: 'locationId' })
    })

    it('transforms rule with string value for unknown key', () => {
      const result = transformRules({ value: 'hello', propKey: 'customKey' })
      expect(result).toEqual({ guid: 'mock-guid', value: 'hello', key: 'customKey' })
    })

    it('transforms rule with boolean value', () => {
      const result = transformRules({ value: 'true', propKey: 'ComputerPropertyGroup.partOfDomain' })
      expect(result).toEqual({ guid: 'mock-guid', value: true, key: 'ComputerPropertyGroup.partOfDomain' })
    })
  })

  describe('transformRulesForServer', () => {
    it('converts value to string and maps key to propKey', () => {
      const result = transformRulesForServer({ value: 42, key: 'locationId' })
      expect(result).toEqual({ value: '42', propKey: 'locationId' })
    })

    it('converts boolean value to string', () => {
      const result = transformRulesForServer({ value: true, key: 'ComputerPropertyGroup.partOfDomain' })
      expect(result).toEqual({ value: 'true', propKey: 'ComputerPropertyGroup.partOfDomain' })
    })

    it('handles string value', () => {
      const result = transformRulesForServer({ value: 'hello', key: 'custom' })
      expect(result).toEqual({ value: 'hello', propKey: 'custom' })
    })
  })

  // =========================================================================
  // transformBaseline / transformBaselineForServer
  // =========================================================================
  describe('transformBaseline', () => {
    const fullBaseline = {
      id: 1,
      name: 'BL',
      displayName: 'Baseline 1',
      description: 'desc',
      assetTypeId: 10,
      status: 'active',
      execludeAssetIds: [1, 2],
      technicianIds: [3],
      publishedDate: 1000,
      underChangeControl: true,
      varianceDetected: false,
      totalAssociatedAssetCount: 50,
      enableAutomation: true,
      qualification: { groups: ['g1'], operators: ['op1'] },
      rules: [{ value: '10', propKey: 'locationId' }],
      schedule: { type: 'daily' },
      createdById: 5,
      createdTime: 1000,
      updatedTime: 2000,
      deleteableOob: true,
      updatebleOob: false,
    }

    it('transforms server baseline to client format', () => {
      const result = transformBaseline(fullBaseline)
      expect(result.id).toBe(1)
      expect(result.name).toBe('BL')
      expect(result.displayName).toBe('Baseline 1')
      expect(result.description).toBe('desc')
      expect(result.assetTypeId).toBe(10)
      expect(result.status).toBe('active')
      expect(result.execludeAssetIds).toEqual([1, 2])
      expect(result.technicianIds).toEqual([3])
      expect(result.publishedDate).toBe(1000)
      expect(result.underChangeControl).toBe(true)
      expect(result.varianceDetected).toBe(false)
      expect(result.totalAssociatedAssetCount).toBe(50)
      expect(result.enableAutomation).toBe(true)
      expect(result.createdAt).toBe(1000)
      expect(result.updatedAt).toBe(2000)
      expect(result.createdById).toBe(5)
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.rules).toHaveLength(1)
      expect(result.qualifications.mocked).toBe(true)
      expect(result.schedule).toEqual({ type: 'daily' })
    })

    it('uses default qualification when null', () => {
      const result = transformBaseline({
        id: 1,
        rules: [],
        qualification: null,
      })
      expect(result.qualifications.input).toEqual({ groups: [], operators: [] })
    })

    it('uses default qualification when undefined', () => {
      const result = transformBaseline({
        id: 1,
        rules: [],
      })
      expect(result.qualifications.input).toEqual({ groups: [], operators: [] })
    })

    it('transforms multiple rules', () => {
      const result = transformBaseline({
        id: 1,
        qualification: null,
        rules: [
          { value: '10', propKey: 'locationId' },
          { value: 'hello', propKey: 'custom' },
          { value: 'true', propKey: 'ComputerPropertyGroup.partOfDomain' },
        ],
      })
      expect(result.rules).toHaveLength(3)
      expect(result.rules[0].value).toBe(10)
      expect(result.rules[1].value).toBe('hello')
      expect(result.rules[2].value).toBe(true)
    })
  })

  describe('transformBaselineForServer', () => {
    it('transforms client baseline to server format', () => {
      const result = transformBaselineForServer({
        id: 1,
        name: 'BL',
        displayName: 'Baseline 1',
        description: 'desc',
        assetTypeId: 10,
        status: 'active',
        execludeAssetIds: [1],
        technicianIds: [3],
        publishedDate: 1000,
        underChangeControl: true,
        enableAutomation: true,
        qualifications: { mocked: true },
        varianceDetected: false,
        totalAssociatedAssetCount: 50,
        rules: [{ value: 42, key: 'locationId' }],
        schedule: { type: 'daily' },
        createdTime: 1000,
        updatedTime: 2000,
      })
      expect(result.qualification.mockedServer).toBe(true)
      expect(result.rules).toEqual([{ value: '42', propKey: 'locationId' }])
      expect(result.id).toBe(1)
      expect(result.enableAutomation).toBe(true)
      expect(result.schedule).toEqual({ type: 'daily' })
    })

    it('transforms multiple rules for server', () => {
      const result = transformBaselineForServer({
        qualifications: {},
        rules: [
          { value: 42, key: 'locationId' },
          { value: true, key: 'flag' },
        ],
      })
      expect(result.rules).toHaveLength(2)
      expect(result.rules[0]).toEqual({ value: '42', propKey: 'locationId' })
      expect(result.rules[1]).toEqual({ value: 'true', propKey: 'flag' })
    })
  })

  // =========================================================================
  // Schedule Transformers
  // =========================================================================
  describe('transformScheduleForServer', () => {
    it('transforms schedule', () => {
      const result = transformScheduleForServer({ enableSchedule: true })
      expect(result.enableSchedule).toBe(true)
      expect(result.flotoSchedule.mockedScheduleServer).toBe(true)
    })

    it('handles enableSchedule false', () => {
      const result = transformScheduleForServer({ enableSchedule: false })
      expect(result.enableSchedule).toBe(false)
    })
  })

  describe('transformSchedule', () => {
    it('transforms schedule with enableSchedule', () => {
      const result = transformSchedule({ enableSchedule: false, flotoSchedule: {} })
      expect(result.enableSchedule).toBe(false)
      expect(result.mockedSchedule).toBe(true)
    })

    it('transforms schedule with enableSchedule true', () => {
      const result = transformSchedule({ enableSchedule: true })
      expect(result.enableSchedule).toBe(true)
    })
  })

  // =========================================================================
  // transformAvailableColumn
  // =========================================================================
  describe('transformAvailableColumn', () => {
    it('transforms column', () => {
      const result = transformAvailableColumn({
        displayName: 'Host Name',
        propKey: 'hostName',
        groupName: 'General',
      })
      expect(result).toEqual({ text: 'Host Name', key: 'hostName', groupName: 'General' })
    })

    it('handles undefined fields', () => {
      const result = transformAvailableColumn({})
      expect(result).toEqual({ text: undefined, key: undefined, groupName: undefined })
    })
  })
})
