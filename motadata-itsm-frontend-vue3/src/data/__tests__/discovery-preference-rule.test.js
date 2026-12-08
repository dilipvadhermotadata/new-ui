import { describe, it, expect } from 'vitest'
import { transformDiscoveryPreferenceRule, transformDiscoveryPreferenceRuleForServer } from '@data/discovery-preference-rule'

describe('discovery-preference-rule.js', () => {
  describe('transformDiscoveryPreferenceRule', () => {
    it('maps all fields correctly', () => {
      expect(transformDiscoveryPreferenceRule({
        id: 1,
        name: 'Rule 1',
        assetTypeId: 10,
        ciTypeId: 20,
        preference: 'high',
        createdById: 5,
        createdTime: 1000,
        deleteableOob: true,
        updatebleOob: false,
      })).toEqual({
        id: 1,
        name: 'Rule 1',
        assetTypeId: 10,
        ciTypeId: 20,
        preference: 'high',
        createdBy: 5,
        createdAt: 1000,
        canDelete: true,
        canEdit: false,
      })
    })
  })

  describe('transformDiscoveryPreferenceRuleForServer', () => {
    it('maps only name, assetTypeId, ciTypeId, preference', () => {
      expect(transformDiscoveryPreferenceRuleForServer({
        name: 'Rule 1',
        assetTypeId: 10,
        ciTypeId: 20,
        preference: 'high',
      })).toEqual({
        name: 'Rule 1',
        assetTypeId: 10,
        ciTypeId: 20,
        preference: 'high',
      })
    })
  })
})
