import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
}))

import {
  requesterEmailField,
  requesterField,
  requestStatusField,
  changeExteranSystemField,
  assetExteranSystemField,
  externalFormRulesQualificationsForAsset,
  passwordConfirmPasswordSystemFiled,
  linkAssetIdsField,
  linkCiIdsField,
} from '../requester-field-data.js'
import { transformOperator } from '@/data/operator'

describe('requester-field-data utils', () => {
  describe('requesterEmailField', () => {
    it('returns an object with required fields', () => {
      const result = requesterEmailField()
      expect(result).toMatchObject({
        id: 5,
        type: 'SystemFieldRest',
        isSystemField: true,
        paramName: 'requester',
        inputType: 'requester',
        required: true,
        useOnPortal: true,
        requesterRequired: true,
      })
    })

    it('has the correct guid', () => {
      const result = requesterEmailField()
      expect(result.guid).toBe('ef44f47a-7f88-409c-a7a0-f18d53ccf6cb')
    })

    it('has order 2', () => {
      const result = requesterEmailField()
      expect(result.order).toBe(2)
    })

    it('is not hidden', () => {
      const result = requesterEmailField()
      expect(result.hidden).toBe(false)
    })

    it('can be updated', () => {
      const result = requesterEmailField()
      expect(result.canUpdate).toBe(true)
    })

    it('cannot be deleted', () => {
      const result = requesterEmailField()
      expect(result.canDelete).toBe(false)
    })
  })

  describe('requesterField', () => {
    it('returns an object with requesterId paramName', () => {
      const result = requesterField()
      expect(result.paramName).toBe('requesterId')
      expect(result.inputType).toBe('requesterid')
    })

    it('has id 5', () => {
      const result = requesterField()
      expect(result.id).toBe(5)
    })

    it('is a system field', () => {
      const result = requesterField()
      expect(result.isSystemField).toBe(true)
    })

    it('is required', () => {
      const result = requesterField()
      expect(result.required).toBe(true)
    })
  })

  describe('requestStatusField', () => {
    it('returns a status field for request module', () => {
      const result = requestStatusField()
      expect(result.moduleName).toBe('request')
      expect(result.paramName).toBe('statusId')
      expect(result.inputType).toBe('status')
    })

    it('is not required', () => {
      const result = requestStatusField()
      expect(result.required).toBe(false)
    })

    it('has id 99999', () => {
      const result = requestStatusField()
      expect(result.id).toBe(99999)
    })
  })

  describe('changeExteranSystemField', () => {
    it('returns an array', () => {
      const result = changeExteranSystemField()
      expect(Array.isArray(result)).toBe(true)
    })

    it('returns at least one item with moduleName change', () => {
      const result = changeExteranSystemField()
      expect(result.length).toBeGreaterThan(0)
      expect(result[0].moduleName).toBe('change')
    })

    it('has statusId field', () => {
      const result = changeExteranSystemField()
      expect(result[0].paramName).toBe('statusId')
    })
  })

  describe('assetExteranSystemField', () => {
    it('returns an array', () => {
      const result = assetExteranSystemField()
      expect(Array.isArray(result)).toBe(true)
    })

    it('contains items with moduleName asset', () => {
      const result = assetExteranSystemField()
      expect(result.every((f) => f.moduleName === 'asset')).toBe(true)
    })

    it('includes description field', () => {
      const result = assetExteranSystemField()
      const descField = result.find((f) => f.paramName === 'description')
      expect(descField).toBeDefined()
      expect(descField.inputType).toBe('description')
    })

    it('excludes ip_range (qualification-only, not a form field)', () => {
      const result = assetExteranSystemField()
      expect(result.find((f) => f.paramName === 'ip_range')).toBeUndefined()
    })

    it('includes fileAttachments field', () => {
      const result = assetExteranSystemField()
      const attachField = result.find((f) => f.paramName === 'fileAttachments')
      expect(attachField).toBeDefined()
    })

    // WAR_002: warranty + manufacturer must be available as ACTION fields
    // (auto-derived from the condition qualification list).
    it('includes warranty and manufacturer as action fields', () => {
      const result = assetExteranSystemField()
      const start = result.find((f) => f.paramName === 'warrantyStartDate')
      const expiration = result.find((f) => f.paramName === 'warrentyExpirationDate')
      const manufacturer = result.find((f) => f.paramName === 'manufacturerId')
      expect(start).toBeDefined()
      expect(start.inputType).toBe('date')
      expect(expiration).toBeDefined()
      expect(expiration.inputType).toBe('date')
      expect(manufacturer).toBeDefined()
      expect(manufacturer.inputType).toBe('manufacturer')
    })
  })

  // WAR_002: warranty + manufacturer must be available as CONDITION fields.
  describe('externalFormRulesQualificationsForAsset', () => {
    it('includes warranty start date as a date-only condition', () => {
      const field = externalFormRulesQualificationsForAsset().find(
        (f) => f.key === 'warrantyStartDate'
      )
      expect(field).toBeDefined()
      // Datetime operands serialise to LongValueRest; primitiveType must be
      // 'long' or transformValueTypeForServer throws "undefined is not allowed".
      expect(field.primitiveType).toBe('long')
      // Date-only picker (no time) in the rule value input.
      expect(field.inputTypes).toBe('date')
    })

    it('includes warranty expiration date as a date-only condition', () => {
      const field = externalFormRulesQualificationsForAsset().find(
        (f) => f.key === 'warrentyExpirationDate'
      )
      expect(field).toBeDefined()
      expect(field.primitiveType).toBe('long')
      expect(field.inputTypes).toBe('date')
    })

    it('includes manufacturer as a reference condition with in/not_in operators', () => {
      const field = externalFormRulesQualificationsForAsset().find(
        (f) => f.key === 'manufacturerId'
      )
      expect(field).toBeDefined()
      expect(field.inputTypes).toBe('manufacturer')
      expect(field.relOperatorsSupport).toEqual(['in', 'not_in'])
    })

    // Improvement 42500 — Vendor system field on assets
    it('includes vendor as a reference condition with in/not_in operators', () => {
      const field = externalFormRulesQualificationsForAsset().find((f) => f.key === 'vendorId')
      expect(field).toBeDefined()
      expect(field.inputTypes).toBe('vendor')
      expect(field.primitiveType).toBe('long')
      expect(field.relOperatorsSupport).toEqual(['in', 'not_in'])
      expect(field.operandType).toBe('PropertyOperandRest')
      expect(field.group).toBe('asset_fields')
    })

    it('includes vendor as an action field (auto-derived system field)', () => {
      const field = assetExteranSystemField().find((f) => f.paramName === 'vendorId')
      expect(field).toBeDefined()
      expect(field.inputType).toBe('vendor')
      expect(field.isSystemField).toBe(true)
    })

    // Task 50436 — attachment presence is the only question a form rule can ask of a file list.
    it('includes attachment as an is_empty / is_not_empty condition', () => {
      const field = externalFormRulesQualificationsForAsset().find(
        (f) => f.key === 'fileAttachments'
      )
      expect(field).toBeDefined()
      expect(field.unaryOperatorSupport).toEqual(['is_empty', 'is_not_empty'])
      expect(field.group).toBe('asset_fields')
    })

    // One unknown operator key makes transformOperator throw and blanks the whole asset form-rules page.
    it('uses only operator keys the client recognises', () => {
      externalFormRulesQualificationsForAsset().forEach((f) => {
        ;[...(f.relOperatorsSupport || []), ...(f.unaryOperatorSupport || [])].forEach((op) =>
          expect(() => transformOperator(op), `${f.key}: ${op}`).not.toThrow()
        )
      })
    })
  })

  describe('passwordConfirmPasswordSystemFiled', () => {
    it('returns an array of 2 fields', () => {
      const result = passwordConfirmPasswordSystemFiled()
      expect(Array.isArray(result)).toBe(true)
      expect(result).toHaveLength(2)
    })

    it('first field is password field for user module', () => {
      const result = passwordConfirmPasswordSystemFiled()
      expect(result[0].paramName).toBe('password')
      expect(result[0].inputType).toBe('password')
      expect(result[0].moduleName).toBe('user')
    })

    it('second field is confirmPassword field', () => {
      const result = passwordConfirmPasswordSystemFiled()
      expect(result[1].paramName).toBe('confirmPassword')
      expect(result[1].inputType).toBe('confirmPassword')
    })

    it('both fields are required', () => {
      const result = passwordConfirmPasswordSystemFiled()
      expect(result[0].required).toBe(true)
      expect(result[1].required).toBe(true)
    })
  })

  describe('linkAssetIdsField', () => {
    it('returns a linkAssetIds field', () => {
      const result = linkAssetIdsField()
      expect(result.paramName).toBe('linkAssetIds')
      expect(result.inputType).toBe('linkAssetIds')
    })

    it('has id 99934', () => {
      const result = linkAssetIdsField()
      expect(result.id).toBe(99934)
    })

    it('belongs to request module', () => {
      const result = linkAssetIdsField()
      expect(result.moduleName).toBe('request')
    })

    it('is not required', () => {
      const result = linkAssetIdsField()
      expect(result.required).toBe(false)
    })
  })

  describe('linkCiIdsField', () => {
    it('returns a linkCiIds field', () => {
      const result = linkCiIdsField()
      expect(result.paramName).toBe('linkCiIds')
      expect(result.inputType).toBe('linkCiIds')
    })

    it('has id 99935', () => {
      const result = linkCiIdsField()
      expect(result.id).toBe(99935)
    })

    it('belongs to request module', () => {
      const result = linkCiIdsField()
      expect(result.moduleName).toBe('request')
    })
  })
})
