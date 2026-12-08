import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('../qualification', () => ({
  transformQualification: vi.fn((q) => ({ ...q, qualTransformed: true })),
  transformQualificationForServer: vi.fn((q) => ({ ...q, qualForServer: true })),
}))
vi.mock('../action', () => ({
  transformAction: vi.fn((a) => ({ ...a, actionTransformed: true })),
  transformActionForServer: vi.fn((a) => ({ ...a, actionForServer: true })),
}))

import {
  transformSla,
  transformSlaForServer,
  transformSlaForList,
  transformSLASettings,
  transformSLASettingsForServer,
} from '@data/sla'

describe('sla.js', () => {
  describe('transformSla', () => {
    it('maps all basic fields', () => {
      const result = transformSla({
        id: 1,
        name: 'Gold SLA',
        description: 'Premium support',
        refModel: 'request',
        refId: 10,
        operationHourType: '24x7',
        slaType: 'sla',
        technicianId: 5,
        vendorId: 6,
        slaAttachments: [{ id: 1 }],
        minRespondTime: 30,
        minRespondTimeUnit: 'minutes',
        minResolutionTime: 240,
        minResolutionTimeUnit: 'minutes',
        qualification: { groups: [], operators: [] },
        responseTimeEscalationList: [],
        resolutionTimeEscalationList: [],
        olaEnabled: false,
        olaConfigSet: [],
        olaTimeEscalationList: [],
        responsePenalty: [],
        resolutionPenalty: [],
        olaPenalty: [],
        updatebleOob: true,
        removed: false,
      })
      expect(result.id).toBe(1)
      expect(result.name).toBe('Gold SLA')
      expect(result.moduleName).toBe('request')
      expect(result.parentId).toBe(10)
      expect(result.operational_hours_type).toBe('24x7')
      expect(result.responseTime).toBe(30)
      expect(result.resolutionTime).toBe(240)
      expect(result.canEdit).toBe(true)
      expect(result.archived).toBe(false)
    })

    it('excludes parentId when refId is falsy', () => {
      const result = transformSla({
        qualification: { groups: [], operators: [] },
      })
      expect(result).not.toHaveProperty('parentId')
    })

    it('includes businessHour only when slaType is uc', () => {
      const result = transformSla({
        slaType: 'uc',
        bizHourId: 99,
        qualification: { groups: [], operators: [] },
      })
      expect(result.businessHour).toBe(99)

      const result2 = transformSla({
        slaType: 'sla',
        bizHourId: 99,
        qualification: { groups: [], operators: [] },
      })
      expect(result2).not.toHaveProperty('businessHour')
    })

    it('transforms escalations with guid and durationType', () => {
      const result = transformSla({
        qualification: { groups: [], operators: [] },
        responseTimeEscalationList: [
          {
            id: 1,
            escalationOrder: 1,
            duration: -30,
            escalationUnit: 'time',
            timeUnit: 'minutes',
            actions: [],
          },
        ],
        resolutionTimeEscalationList: [
          {
            escalationOrder: 1,
            duration: 60,
            escalationUnit: 'time',
            timeUnit: 'minutes',
            actions: [],
          },
        ],
      })
      expect(result.responseEscalations[0].guid).toBe('mock-guid')
      expect(result.responseEscalations[0].durationType).toBe('before')
      expect(result.responseEscalations[0].time).toBe(30)
      expect(result.resolutionEscalations[0].durationType).toBe('after')
      expect(result.resolutionEscalations[0].time).toBe(60)
    })

    it('handles percentage escalation unit', () => {
      const result = transformSla({
        qualification: { groups: [], operators: [] },
        responseTimeEscalationList: [
          {
            escalationOrder: 1,
            duration: 50,
            escalationUnit: 'percentage',
            timeUnit: 'minutes',
            actions: [],
          },
        ],
      })
      expect(result.responseEscalations[0].timeUnit).toBe('percentage')
    })

    it('transforms penalties with guid', () => {
      const result = transformSla({
        qualification: { groups: [], operators: [] },
        responsePenalty: [
          {
            id: 1,
            penaltyOrder: 1,
            penaltyType: 'fixed',
            durationFrom: 0,
            fromUnit: 'minutes',
            durationTo: 60,
            toUnit: 'minutes',
            penaltyAmount: 100,
            currencyId: 1,
            penaltyPerUnit: 10,
            applyFullPenaltyOnEachUnit: false,
          },
        ],
      })
      expect(result.responsePenalty[0].guid).toBe('mock-guid')
      expect(result.responsePenalty[0].order).toBe(1)
      expect(result.responsePenalty[0].penaltyType).toBe('fixed')
    })

    it('transforms OLA configs with guid', () => {
      const result = transformSla({
        qualification: { groups: [], operators: [] },
        olaEnabled: true,
        olaConfigSet: [
          { id: 1, olaOrder: 1, olaTime: 120, timeUnit: 'minutes', groupIds: [1] },
        ],
      })
      expect(result.olaConfigs[0].guid).toBe('mock-guid')
      expect(result.olaConfigs[0].order).toBe(1)
      expect(result.olaConfigs[0].time).toBe(120)
      expect(result.olaConfigs[0].groupIds).toEqual([1])
    })
  })

  describe('transformSlaForServer', () => {
    it('maps all basic fields', () => {
      const result = transformSlaForServer({
        name: 'Gold SLA',
        description: 'Premium',
        operational_hours_type: '24x7',
        slaType: 'sla',
        technicianId: 5,
        vendorId: 6,
        fileAttachments: [],
        responseTime: 30,
        responseTimeUnit: 'minutes',
        resolutionTime: 240,
        resolutionTimeUnit: 'minutes',
        qualifications: { groups: [] },
        responseEscalations: [],
        resolutionEscalations: [],
        olaEnabled: false,
        olaConfigs: [],
        olaEscalations: [],
        responsePenalty: [],
        resolutionPenalty: [],
        olaPenalty: [],
      })
      expect(result.name).toBe('Gold SLA')
      expect(result.operationHourType).toBe('24x7')
      expect(result.minRespondTime).toBe(30)
      expect(result.minResolutionTime).toBe(240)
      expect(result.slaAttachments).toEqual([])
    })

    it('includes bizHourId only when slaType is uc', () => {
      const ucResult = transformSlaForServer({
        slaType: 'uc',
        businessHour: 99,
        qualifications: {},
      })
      expect(ucResult.bizHourId).toBe(99)

      const slaResult = transformSlaForServer({
        slaType: 'sla',
        businessHour: 99,
        qualifications: {},
      })
      expect(slaResult).not.toHaveProperty('bizHourId')
    })

    it('transforms escalation duration with before/after semantics', () => {
      const result = transformSlaForServer({
        qualifications: {},
        responseEscalations: [
          { durationType: 'before', time: 30, timeUnit: 'minutes', actions: [] },
        ],
        resolutionEscalations: [
          { durationType: 'after', time: 60, timeUnit: 'minutes', actions: [] },
        ],
      })
      expect(result.responseTimeEscalationList[0].duration).toBe(-30)
      expect(result.resolutionTimeEscalationList[0].duration).toBe(60)
    })

    it('sets percentage escalation unit correctly', () => {
      const result = transformSlaForServer({
        qualifications: {},
        responseEscalations: [
          { durationType: 'after', time: 50, timeUnit: 'percentage', actions: [] },
        ],
      })
      expect(result.responseTimeEscalationList[0].timeUnit).toBeUndefined()
      expect(result.responseTimeEscalationList[0].escalationUnit).toBe('percentage')
    })

    it('sets olaTimeEscalationList to null when olaEnabled is false', () => {
      const result = transformSlaForServer({
        qualifications: {},
        olaEnabled: false,
        olaEscalations: [{ time: 10 }],
      })
      expect(result.olaTimeEscalationList).toBeNull()
    })

    it('transforms olaTimeEscalationList when olaEnabled is true', () => {
      const result = transformSlaForServer({
        qualifications: {},
        olaEnabled: true,
        olaEscalations: [
          { durationType: 'after', time: 30, timeUnit: 'minutes', actions: [] },
        ],
      })
      expect(result.olaTimeEscalationList).toHaveLength(1)
    })

    it('sets olaPenalty to null when olaEnabled is false', () => {
      const result = transformSlaForServer({
        qualifications: {},
        olaEnabled: false,
        olaPenalty: [{ order: 1 }],
      })
      expect(result.olaPenalty).toBeNull()
    })
  })

  describe('transformSlaForList', () => {
    it('maps all fields correctly', () => {
      const result = transformSlaForList({
        id: 1,
        name: 'Gold SLA',
        refId: 10,
        operationHourType: '24x7',
        slaType: 'sla',
        refModel: 'request',
        minRespondTime: 30,
        minRespondTimeUnit: 'minutes',
        minResolutionTime: 240,
        minResolutionTimeUnit: 'minutes',
        deleteableOob: true,
        disabled: false,
        updatebleOob: true,
        olaEnabled: false,
        relationId: 99,
      })
      expect(result.id).toBe(1)
      expect(result.parentId).toBe(10)
      expect(result.responseTime).toBe(30)
      expect(result.canDelete).toBe(true)
      expect(result.enabled).toBe(true)
      expect(result.canEdit).toBe(true)
    })

    it('excludes parentId when refId is falsy', () => {
      const result = transformSlaForList({})
      expect(result).not.toHaveProperty('parentId')
    })
  })

  describe('transformSLASettings', () => {
    it('maps allowToEditDueBy', () => {
      expect(transformSLASettings({ allowToEditDueBy: true })).toEqual({
        allowToEditDueBy: true,
      })
    })
  })

  describe('transformSLASettingsForServer', () => {
    it('maps allowToEditDueBy', () => {
      expect(transformSLASettingsForServer({ allowToEditDueBy: false })).toEqual({
        allowToEditDueBy: false,
      })
    })
  })

  describe('transformSla - additional branches', () => {
    it('escalation without id does not include id key', () => {
      const result = transformSla({
        qualification: { groups: [], operators: [] },
        responseTimeEscalationList: [
          {
            escalationOrder: 1,
            duration: 10,
            escalationUnit: 'time',
            timeUnit: 'minutes',
            actions: [],
          },
        ],
      })
      expect(result.responseEscalations[0]).not.toHaveProperty('id')
      expect(result.responseEscalations[0].guid).toBe('mock-guid')
    })

    it('penalty without id does not include id key', () => {
      const result = transformSla({
        qualification: { groups: [], operators: [] },
        responsePenalty: [
          {
            penaltyOrder: 1,
            penaltyType: 'fixed',
            durationFrom: 0,
            fromUnit: 'hours',
            durationTo: 1,
            toUnit: 'hours',
            penaltyAmount: 50,
          },
        ],
      })
      expect(result.responsePenalty[0]).not.toHaveProperty('id')
    })

    it('OLA config without id does not include id key', () => {
      const result = transformSla({
        qualification: { groups: [], operators: [] },
        olaConfigSet: [
          { olaOrder: 1, olaTime: 60, timeUnit: 'minutes', groupIds: [] },
        ],
      })
      expect(result.olaConfigs[0]).not.toHaveProperty('id')
    })

    it('OLA config with null olaTime defaults time to 0', () => {
      const result = transformSla({
        qualification: { groups: [], operators: [] },
        olaConfigSet: [{ olaOrder: 1, olaTime: null, groupIds: null }],
      })
      expect(result.olaConfigs[0].time).toBe(0)
      expect(result.olaConfigs[0].groupIds).toEqual([])
    })

    it('uses default empty qualification when undefined', () => {
      const result = transformSla({})
      expect(result.qualifications).toBeDefined()
    })

    it('defaults all list fields to empty arrays when absent', () => {
      const result = transformSla({ qualification: { groups: [], operators: [] } })
      expect(result.responseEscalations).toEqual([])
      expect(result.resolutionEscalations).toEqual([])
      expect(result.olaConfigs).toEqual([])
      expect(result.responsePenalty).toEqual([])
      expect(result.resolutionPenalty).toEqual([])
      expect(result.olaPenalty).toEqual([])
    })
  })

  describe('transformSlaForServer - additional branches', () => {
    it('transforms olaPenalty when olaEnabled is true', () => {
      const result = transformSlaForServer({
        qualifications: {},
        olaEnabled: true,
        olaPenalty: [
          {
            penaltyType: 'fixed',
            durationFrom: 0,
            fromUnit: 'hours',
            durationTo: 1,
            toUnit: 'hours',
            penaltyAmount: 100,
          },
        ],
      })
      expect(result.olaPenalty).toHaveLength(1)
      expect(result.olaPenalty[0].penaltyOrder).toBe(1)
    })

    it('defaults olaConfigs to empty array when absent', () => {
      const result = transformSlaForServer({ qualifications: {}, olaEnabled: false })
      expect(result.olaConfigSet).toEqual([])
    })

    it('escalation order is set correctly for multiple escalations', () => {
      const result = transformSlaForServer({
        qualifications: {},
        responseEscalations: [
          { durationType: 'after', time: 10, timeUnit: 'minutes', actions: [] },
          { durationType: 'before', time: 20, timeUnit: 'minutes', actions: [] },
        ],
      })
      expect(result.responseTimeEscalationList[0].escalationOrder).toBe(1)
      expect(result.responseTimeEscalationList[1].escalationOrder).toBe(2)
    })

    it('non-percentage timeUnit is passed through', () => {
      const result = transformSlaForServer({
        qualifications: {},
        responseEscalations: [
          { durationType: 'after', time: 30, timeUnit: 'hours', actions: [] },
        ],
      })
      expect(result.responseTimeEscalationList[0].timeUnit).toBe('hours')
      expect(result.responseTimeEscalationList[0].escalationUnit).toBe('time')
    })
  })

  describe('transformSlaForList - additional branches', () => {
    it('sets enabled to false when disabled is true', () => {
      const result = transformSlaForList({ disabled: true })
      expect(result.enabled).toBe(false)
    })
  })
})
