import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@constants', () => ({
  default: { CURRENT_DATE_VALUE: 'CURRENT_DATE', CURRENT_DATE_TODAY: 'CURRENT_DATE_TODAY' },
}))
vi.mock('@data/form-rules', () => ({
  actionOptions: vi.fn(() => [
    { key: 'hide', type: 'attribute' },
    { key: 'show', type: 'attribute' },
    { key: 'disable', type: 'attribute' },
    { key: 'enable', type: 'attribute' },
    { key: 'mandate', type: 'attribute' },
    { key: 'non_mendate', type: 'attribute' },
    { key: 'set_value', type: 'value' },
    { key: 'clear_value', type: 'value' },
    { key: 'show_options', type: 'option' },
    { key: 'hide_options', type: 'option' },
    { key: 'filter_data', type: 'filter_data' },
    { key: 'run_custom_script', type: 'script' },
  ]),
  formRulesTabMap: vi.fn(() => ({})),
}))
vi.mock('@data/value-type', () => ({
  clearValueForCustomField: vi.fn(() => null),
}))
vi.mock('@composables/useQualificationExecution', () => ({
  useQualificationExecution: vi.fn(() => ({
    departmentOptions: { value: [] },
    locationOptions: { value: [] },
    assetTypeOptions: { value: [] },
    getCategoryOptionsByModule: vi.fn(() => []),
    getCurrentUserWithDetails: vi.fn(() => ({})),
    currentUser: { value: { id: 1, groupId: 2 } },
  })),
}))
vi.mock('@data/recursive', () => ({
  findValuePath: vi.fn(() => null),
}))

import {
  groupNameMap,
  getFinalResult,
  fieldValueParamName,
  ReferencedSystemFieldValue,
  getParamName,
  setResourceFieldValueForNoneQualificaionExecution,
  getResourceValue,
  getValue,
  getStoreData,
  executeOperand,
  executeGroup,
  executeQualification,
  systemFieldMap,
  clearValueMapForSystemField,
  clearValueForField,
  fieldInputTypeConverter,
  performAction,
  performActions,
  resolveFromSourceValue,
} from '@data/qualification-execution'

describe('qualification-execution.js', () => {
  describe('groupNameMap', () => {
    it('maps group names', () => {
      expect(groupNameMap.request_fields).toBe('request')
      expect(groupNameMap.requester_fields).toBe('user')
      expect(groupNameMap.logged_in_user_fields).toBe('logged_in_user')
    })
  })

  describe('getFinalResult', () => {
    it('returns true for OR when any true', () => {
      expect(getFinalResult([false, true, false], 'or')).toBe(true)
    })

    it('returns false for OR when all false', () => {
      expect(getFinalResult([false, false], 'or')).toBe(false)
    })

    it('returns true for AND when all true', () => {
      expect(getFinalResult([true, true], 'and')).toBe(true)
    })

    it('returns false for AND when any false', () => {
      expect(getFinalResult([true, false], 'and')).toBe(false)
    })

    it('returns true for unknown operator', () => {
      expect(getFinalResult([], 'unknown')).toBe(true)
    })
  })

  describe('fieldValueParamName', () => {
    it('has 19 referenced system fields', () => {
      expect(fieldValueParamName).toHaveLength(19)
      expect(fieldValueParamName[0]).toBe('ReferencedSystemField.1')
    })
  })

  describe('ReferencedSystemFieldValue', () => {
    it('returns locationId for field 1', () => {
      expect(ReferencedSystemFieldValue('ReferencedSystemField.1', {}, { locationId: 10 })).toBe(10)
    })

    it('returns technicianId for field 3', () => {
      expect(ReferencedSystemFieldValue('ReferencedSystemField.3', { technicianId: 5 }, {})).toBe(5)
    })

    it('returns undefined for unknown field', () => {
      expect(ReferencedSystemFieldValue('ReferencedSystemField.999', {}, {})).toBeUndefined()
    })
  })

  describe('getParamName', () => {
    it('returns qualification for non-property operand', () => {
      expect(getParamName({ operandType: 'value', qualification: 'test' })).toBe('test')
    })

    it('returns last segment for property operand', () => {
      expect(getParamName({ operandType: 'property', qualification: 'request.statusId' })).toBe(
        'statusId'
      )
    })

    it('leaves other variable operands untouched', () => {
      expect(
        getParamName({ operandType: 'variable', qualification: 'departmentId', operator: 'equal' })
      ).toBe('departmentId')
    })
  })

  describe('setResourceFieldValueForNoneQualificaionExecution', () => {
    it('returns empty string for string types', () => {
      expect(setResourceFieldValueForNoneQualificaionExecution('string')).toBe('')
      expect(setResourceFieldValueForNoneQualificaionExecution('bigString')).toBe('')
    })

    it('returns false for boolean', () => {
      expect(setResourceFieldValueForNoneQualificaionExecution('boolean')).toBe(false)
    })

    it('returns 0 for numeric types', () => {
      expect(setResourceFieldValueForNoneQualificaionExecution('integer')).toBe(0)
      expect(setResourceFieldValueForNoneQualificaionExecution('double')).toBe(0)
    })

    it('returns [0] for list numeric types', () => {
      expect(setResourceFieldValueForNoneQualificaionExecution('listLong')).toEqual([0])
    })

    it('returns undefined for unknown type', () => {
      expect(setResourceFieldValueForNoneQualificaionExecution('unknown')).toBeUndefined()
    })
  })

  describe('systemFieldMap', () => {
    it('maps system fields', () => {
      expect(systemFieldMap.statusId).toBe('status')
      expect(systemFieldMap.priorityId).toBe('priority')
    })
  })

  describe('clearValueMapForSystemField', () => {
    it('has expected clear values', () => {
      expect(clearValueMapForSystemField.locationId).toBe(0)
      expect(clearValueMapForSystemField.tags).toEqual([])
    })
  })

  describe('clearValueForField', () => {
    it('returns 0 for system field locationId', () => {
      expect(clearValueForField('locationId', {})).toBe(0)
    })

    it('returns null for unknown system field', () => {
      expect(clearValueForField('unknownField', {})).toBeNull()
    })
  })

  describe('fieldInputTypeConverter', () => {
    it('returns mapped name for system field', () => {
      expect(fieldInputTypeConverter('statusId')).toBe('status')
    })

    it('returns key as-is for numeric (custom field) key', () => {
      expect(fieldInputTypeConverter('123')).toBe('123')
    })
  })

  describe('getResourceValue', () => {
    it('returns resource field value with storeData', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.statusId',
        valueType: 'integer',
      }
      const resource = { statusId: 5 }
      const storeData = {
        departmentOptions: [],
        locationOptions: [],
        assetTypeOptions: [],
        getCategoryOptionsByModule: vi.fn(() => []),
        getCurrentUserWithDetails: vi.fn(() => ({})),
      }
      const result = getResourceValue(operand, resource, {}, storeData)
      expect(result).toBe(5)
    })

    it('normalizes knownError string to boolean', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.knownError',
        valueType: 'boolean',
      }
      const resource = { knownError: 'true' }
      const storeData = {
        departmentOptions: [],
        locationOptions: [],
        assetTypeOptions: [],
        getCategoryOptionsByModule: vi.fn(() => []),
        getCurrentUserWithDetails: vi.fn(() => ({})),
      }
      const result = getResourceValue(operand, resource, {}, storeData)
      expect(result).toBe(true)
    })

    it('uses requester details when qualContext is requester_fields', () => {
      const operand = {
        operandType: 'property',
        qualification: 'user.locationId',
        qualContext: 'requester_fields',
        valueType: 'integer',
      }
      const resource = { locationId: 1 }
      const requester = { locationId: 99 }
      const storeData = {
        departmentOptions: [],
        locationOptions: [],
        assetTypeOptions: [],
        getCategoryOptionsByModule: vi.fn(() => []),
        getCurrentUserWithDetails: vi.fn(() => ({})),
      }
      const result = getResourceValue(operand, resource, requester, storeData)
      expect(result).toBe(99)
    })

    it('returns fallback for missing resource field', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.statusId',
        valueType: 'string',
      }
      const resource = {}
      const storeData = {
        departmentOptions: [],
        locationOptions: [],
        assetTypeOptions: [],
        getCategoryOptionsByModule: vi.fn(() => []),
        getCurrentUserWithDetails: vi.fn(() => ({})),
      }
      const result = getResourceValue(operand, resource, {}, storeData)
      expect(result).toBe('')
    })
  })

  describe('getValue', () => {
    it('returns operand value for non-variable type', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.statusId',
        valueType: 'long',
        value: 5,
      }
      expect(getValue(operand, {}, {})).toBe(5)
    })

    it('returns current user id for technicianId current_user variable', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.technicianId',
        valueType: 'variable',
        value: 'current_user',
      }
      const result = getValue(operand, {}, {})
      expect(result).toBe(1)
    })

    it('returns current user groupId for groupId my_group variable', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.groupId',
        valueType: 'variable',
        value: 'my_group',
      }
      const result = getValue(operand, {}, {})
      expect(result).toBe(2)
    })
  })

  describe('getStoreData', () => {
    it('returns store data object', () => {
      const data = getStoreData()
      expect(data).toHaveProperty('departmentOptions')
      expect(data).toHaveProperty('locationOptions')
      expect(data).toHaveProperty('assetTypeOptions')
      expect(data).toHaveProperty('getCategoryOptionsByModule')
      expect(data).toHaveProperty('getCurrentUserWithDetails')
    })
  })

  describe('executeOperand', () => {
    const storeData = {
      departmentOptions: [],
      locationOptions: [],
      assetTypeOptions: [],
      getCategoryOptionsByModule: vi.fn(() => []),
      getCurrentUserWithDetails: vi.fn(() => ({})),
    }

    it('handles equal operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.statusId',
        operator: 'equal',
        valueType: 'long',
        value: 5,
      }
      expect(executeOperand(operand, { statusId: 5 }, {}, storeData)).toBe(true)
      expect(executeOperand(operand, { statusId: 3 }, {}, storeData)).toBe(false)
    })

    it('handles not_equal operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.statusId',
        operator: 'not_equal',
        valueType: 'long',
        value: 5,
      }
      expect(executeOperand(operand, { statusId: 3 }, {}, storeData)).toBe(true)
    })

    it('handles in operator with array resourceValue', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.tags',
        operator: 'in',
        valueType: 'listString',
        value: ['tag1', 'tag2'],
      }
      expect(executeOperand(operand, { tags: ['tag1', 'tag3'] }, {}, storeData)).toBe(true)
    })

    it('handles not_in operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.statusId',
        operator: 'not_in',
        valueType: 'long',
        value: [1, 2, 3],
      }
      expect(executeOperand(operand, { statusId: 5 }, {}, storeData)).toBe(true)
    })

    it('handles greater_than operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.priorityId',
        operator: 'greater_than',
        valueType: 'long',
        value: 3,
      }
      expect(executeOperand(operand, { priorityId: 5 }, {}, storeData)).toBe(true)
      expect(executeOperand(operand, { priorityId: 2 }, {}, storeData)).toBe(false)
    })

    it('handles less_than operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.priorityId',
        operator: 'less_than',
        valueType: 'long',
        value: 5,
      }
      expect(executeOperand(operand, { priorityId: 3 }, {}, storeData)).toBe(true)
    })

    it('handles between operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.priorityId',
        operator: 'between',
        valueType: 'long',
        value: 2,
        toValue: 8,
      }
      expect(executeOperand(operand, { priorityId: 5 }, {}, storeData)).toBe(true)
      expect(executeOperand(operand, { priorityId: 1 }, {}, storeData)).toBe(false)
    })

    describe('ip_range between operator', () => {
      const operand = {
        operandType: 'variable',
        qualification: 'ip_range',
        operator: 'between',
        valueType: 'string',
        value: '192.168.1.10',
        toValue: '192.168.10.20',
      }

      it('reads the asset ipAddress for the ip_range variable operand', () => {
        expect(executeOperand(operand, { ipAddress: '192.168.5.1' }, {}, storeData)).toBe(true)
        expect(executeOperand(operand, { ipAddress: '10.0.0.1' }, {}, storeData)).toBe(false)
        expect(executeOperand(operand, {}, {}, storeData)).toBe(false)
      })

      it('compares octet-wise, not lexically', () => {
        // '192.168.9.1' > '192.168.10.20' as a string, so a lexical compare rejects it
        expect(executeOperand(operand, { ipAddress: '192.168.9.1' }, {}, storeData)).toBe(true)
      })

      it('includes both endpoints', () => {
        expect(executeOperand(operand, { ipAddress: '192.168.1.10' }, {}, storeData)).toBe(true)
        expect(executeOperand(operand, { ipAddress: '192.168.10.20' }, {}, storeData)).toBe(true)
      })

      it('matches when any of several asset IPs falls in range', () => {
        expect(
          executeOperand(operand, { ipAddress: ['10.0.0.1', '192.168.2.2'] }, {}, storeData)
        ).toBe(true)
      })

      it('rejects rather than falling back to a string compare when the range is malformed', () => {
        const malformed = { ...operand, toValue: '192.168.10' }
        expect(executeOperand(malformed, { ipAddress: '192.168.5.1' }, {}, storeData)).toBe(false)
      })

      it('leaves between on other fields on the plain compare', () => {
        // IPv4-looking endpoints on a non-ip_range field must stay lexical and exclusive
        const other = { ...operand, qualification: 'hostName', operandType: 'property' }
        expect(executeOperand(other, { hostName: '192.168.9.1' }, {}, storeData)).toBe(false)
      })
    })

    it('handles contains operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.subject',
        operator: 'contains',
        valueType: 'string',
        value: 'error',
      }
      expect(executeOperand(operand, { subject: 'Server error occurred' }, {}, storeData)).toBe(
        true
      )
    })

    it('handles start_with operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.subject',
        operator: 'start_with',
        valueType: 'string',
        value: 'Server',
      }
      expect(executeOperand(operand, { subject: 'Server error' }, {}, storeData)).toBe(true)
      expect(executeOperand(operand, { subject: 'Client error' }, {}, storeData)).toBe(false)
    })

    it('handles end_with operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.subject',
        operator: 'end_with',
        valueType: 'string',
        value: 'error',
      }
      expect(executeOperand(operand, { subject: 'Server error' }, {}, storeData)).toBe(true)
    })

    it('handles is_blank operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.subject',
        operator: 'is_blank',
        valueType: 'string',
        value: '',
      }
      expect(executeOperand(operand, { subject: '' }, {}, storeData)).toBe(true)
      expect(executeOperand(operand, { subject: 'text' }, {}, storeData)).toBe(false)
    })

    it('handles is_not_blank operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.subject',
        operator: 'is_not_blank',
        valueType: 'string',
        value: '',
      }
      expect(executeOperand(operand, { subject: 'text' }, {}, storeData)).toBeTruthy()
      expect(executeOperand(operand, { subject: '' }, {}, storeData)).toBeFalsy()
    })

    it('handles equal_case_insensitive operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.subject',
        operator: 'equal_case_insensitive',
        valueType: 'string',
        value: 'Hello',
      }
      expect(executeOperand(operand, { subject: 'HELLO' }, {}, storeData)).toBe(true)
    })

    it('handles not_equal_case_insensitive operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.subject',
        operator: 'not_equal_case_insensitive',
        valueType: 'string',
        value: 'Hello',
      }
      expect(executeOperand(operand, { subject: 'World' }, {}, storeData)).toBe(true)
    })

    it('handles is_null operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.tags',
        operator: 'is_null',
        valueType: 'listString',
        value: '',
      }
      expect(executeOperand(operand, {}, {}, storeData)).toBe(true)
    })

    it('handles is_not_null operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.tags',
        operator: 'is_not_null',
        valueType: 'listString',
        value: '',
      }
      expect(executeOperand(operand, { tags: ['a'] }, {}, storeData)).toBe(true)
    })

    it('handles is_empty operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.tags',
        operator: 'is_empty',
        valueType: 'listString',
        value: '',
      }
      expect(executeOperand(operand, { tags: [] }, {}, storeData)).toBe(true)
    })

    it('handles is_not_empty operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.tags',
        operator: 'is_not_empty',
        valueType: 'listString',
        value: '',
      }
      expect(executeOperand(operand, { tags: ['a'] }, {}, storeData)).toBe(true)
    })

    it('handles all_members_exist operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.tags',
        operator: 'all_members_exist',
        valueType: 'listString',
        value: ['a', 'b'],
      }
      expect(executeOperand(operand, { tags: ['a', 'b', 'c'] }, {}, storeData)).toBe(true)
      expect(executeOperand(operand, { tags: ['a', 'c'] }, {}, storeData)).toBe(false)
    })

    it('handles any_member_or_all_members_exist operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.tags',
        operator: 'any_member_or_all_members_exist',
        valueType: 'listString',
        value: ['a', 'b'],
      }
      expect(executeOperand(operand, { tags: ['a', 'c'] }, {}, storeData)).toBe(true)
    })

    it('handles same_as operator for system field', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.technicianId',
        operator: 'same_as',
        valueType: 'string',
        value: 'ReferencedSystemField.3',
      }
      expect(executeOperand(operand, { technicianId: 5 }, {}, storeData)).toBe(true)
    })

    it('handles not_same_as operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.groupId',
        operator: 'not_same_as',
        valueType: 'string',
        value: 'ReferencedSystemField.3',
      }
      // groupId (resource.groupId = 10) !== ReferencedSystemFieldValue.3 (resource.technicianId = 5)
      expect(executeOperand(operand, { groupId: 10, technicianId: 5 }, {}, storeData)).toBe(true)
    })

    it('returns false for unknown operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.statusId',
        operator: 'unknown_op',
        valueType: 'long',
        value: 1,
      }
      expect(executeOperand(operand, { statusId: 1 }, {}, storeData)).toBe(false)
    })

    it('handles equal operator with array value', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.statusId',
        operator: 'equal',
        valueType: 'long',
        value: [1, 2, 3],
      }
      expect(executeOperand(operand, { statusId: 2 }, {}, storeData)).toBe(true)
      expect(executeOperand(operand, { statusId: 5 }, {}, storeData)).toBe(false)
    })

    it('handles not_equal operator with array value', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.statusId',
        operator: 'not_equal',
        valueType: 'long',
        value: [1, 2, 3],
      }
      expect(executeOperand(operand, { statusId: 5 }, {}, storeData)).toBe(true)
    })
  })

  describe('executeGroup', () => {
    const storeData = {
      departmentOptions: [],
      locationOptions: [],
      assetTypeOptions: [],
      getCategoryOptionsByModule: vi.fn(() => []),
      getCurrentUserWithDetails: vi.fn(() => ({})),
    }

    it('evaluates group with AND operator', () => {
      const group = {
        operator: 'and',
        operands: [
          {
            operandType: 'property',
            qualification: 'request.statusId',
            operator: 'equal',
            valueType: 'long',
            value: 5,
          },
          {
            operandType: 'property',
            qualification: 'request.priorityId',
            operator: 'equal',
            valueType: 'long',
            value: 1,
          },
        ],
      }
      expect(executeGroup(group, { statusId: 5, priorityId: 1 }, {}, storeData)).toBe(true)
      expect(executeGroup(group, { statusId: 5, priorityId: 2 }, {}, storeData)).toBe(false)
    })

    it('evaluates group with OR operator', () => {
      const group = {
        operator: 'or',
        operands: [
          {
            operandType: 'property',
            qualification: 'request.statusId',
            operator: 'equal',
            valueType: 'long',
            value: 5,
          },
          {
            operandType: 'property',
            qualification: 'request.statusId',
            operator: 'equal',
            valueType: 'long',
            value: 3,
          },
        ],
      }
      expect(executeGroup(group, { statusId: 3 }, {}, storeData)).toBe(true)
    })
  })

  describe('executeQualification', () => {
    const storeData = {
      departmentOptions: [],
      locationOptions: [],
      assetTypeOptions: [],
      getCategoryOptionsByModule: vi.fn(() => []),
      getCurrentUserWithDetails: vi.fn(() => ({})),
    }

    it('returns true for null qualification', () => {
      expect(executeQualification(null, {}, {}, storeData)).toBe(true)
    })

    it('returns true for empty groups', () => {
      expect(executeQualification({ groups: [], operators: [] }, {}, {}, storeData)).toBe(true)
    })

    it('evaluates qualification with single group', () => {
      const qual = {
        groups: [
          {
            operator: 'and',
            operands: [
              {
                operandType: 'property',
                qualification: 'request.statusId',
                operator: 'equal',
                valueType: 'long',
                value: 5,
              },
            ],
          },
        ],
        operators: [],
      }
      expect(executeQualification(qual, { statusId: 5 }, {}, storeData)).toBe(true)
    })
  })

  describe('performAction / performActions', () => {
    it('performActions applies multiple rules', () => {
      const rules = [
        {
          isQualified: true,
          actions: [{ action: 'hide', value: ['statusId'] }],
        },
      ]
      const formFields = [{ isSystemField: true, paramName: 'statusId', id: 1 }]
      const result = performActions('request', rules, formFields, {}, {})
      expect(result.statusId).toBeDefined()
      expect(result.statusId.hide).toBe(true)
      expect(result.statusId.isDirty).toBe(true)
    })

    it('performAction reverses actions when not qualified and reversible', () => {
      const rule = {
        isQualified: false,
        reversibleAction: true,
        actions: [{ action: 'hide', value: ['statusId'] }],
      }
      const formFields = [{ isSystemField: true, paramName: 'statusId', id: 1 }]
      const result = performAction('request', rule, formFields, {}, {})
      expect(result.statusId.hide).toBe(false)
    })
  })

  // Imp 50943 — Hide Tab via form rule.
  describe('performAction — hide tab (Imp 50943)', () => {
    beforeEach(async () => {
      const { formRulesTabMap } = await import('@data/form-rules')
      formRulesTabMap.mockImplementation((moduleName) => ({
        work_tab: 'work',
        task_tab: 'task',
        approval_tab: 'approval',
        relation_tab: 'relation',
        ...(moduleName === 'change'
          ? { impact: 'impact', rolloutPlan: 'rolloutPlan', backoutPlan: 'backoutPlan' }
          : {}),
      }))
    })

    afterEach(async () => {
      const { formRulesTabMap } = await import('@data/form-rules')
      formRulesTabMap.mockImplementation(() => ({}))
    })

    it('hides the targeted tab when the rule qualifies', () => {
      const rule = { isQualified: true, actions: [{ action: 'hide', value: ['work', 'task'] }] }
      const result = performAction('request', rule, [], {}, {})
      expect(result.work).toEqual({ hide: true, isDirty: true })
      expect(result.task).toEqual({ hide: true, isDirty: true })
      expect(result.approval).toBeUndefined()
    })

    it('shows the tab again when a reversible rule stops qualifying', () => {
      const rule = {
        isQualified: false,
        reversibleAction: true,
        actions: [{ action: 'hide', value: ['relation'] }],
      }
      const result = performAction('request', rule, [], { relation: { hide: true } }, {})
      expect(result.relation.hide).toBe(false)
    })

    it('leaves the hidden tab untouched when not qualified and not reversible', () => {
      const rule = { isQualified: false, actions: [{ action: 'hide', value: ['work'] }] }
      const result = performAction('request', rule, [], { work: { hide: true } }, {})
      expect(result.work.hide).toBe(true)
    })

    it('hides change planning sub-sections and keeps disable independent', () => {
      const rule = {
        isQualified: true,
        actions: [
          { action: 'hide', value: ['rolloutPlan'] },
          { action: 'disable', value: ['impact'] },
        ],
      }
      const result = performAction('change', rule, [], {}, {})
      expect(result.rolloutPlan.hide).toBe(true)
      expect(result.rolloutPlan.disable).toBeUndefined()
      expect(result.impact.disable).toBe(true)
      expect(result.impact.hide).toBeUndefined()
    })
  })

  // Imp 36607 — "Append Tags to Existing Tags": Set Value on the Tags system
  // field with appendTags=true unions the configured tags with the tags already on
  // the record (case-sensitive dedupe) instead of replacing them.
  describe('performAction — Append Tags to Existing Tags (Imp 36607)', () => {
    const tagsField = [{ isSystemField: true, paramName: 'tags', id: 20 }]
    const setTagsRule = (fieldValue, appendTags) => ({
      isQualified: true,
      actions: [{ action: 'set_value', fieldId: 'tags', fieldValue, appendTags }],
    })

    it('unions configured tags with existing record tags, preserving existing (appendTags=true)', () => {
      const result = performAction(
        'request',
        setTagsRule(['B', 'C'], true),
        tagsField,
        {},
        { tags: ['A', 'B'] }
      )
      expect(result.tags.setValue).toEqual(['A', 'B', 'C'])
      expect(result.tags.appendTags).toBe(true)
    })

    it('dedupes case-sensitively (mirrors bulk-update HashSet union)', () => {
      const result = performAction(
        'request',
        setTagsRule(['A'], true),
        tagsField,
        {},
        { tags: ['a'] }
      )
      expect(result.tags.setValue).toEqual(['a', 'A'])
    })

    it('replaces existing tags when appendTags=false (default behavior)', () => {
      const result = performAction(
        'request',
        setTagsRule(['B', 'C'], false),
        tagsField,
        {},
        { tags: ['A', 'B'] }
      )
      expect(result.tags.setValue).toEqual(['B', 'C'])
    })

    it('replaces when appendTags flag is absent (old rules, backward compat)', () => {
      const result = performAction(
        'request',
        setTagsRule(['B', 'C'], undefined),
        tagsField,
        {},
        { tags: ['A', 'B'] }
      )
      expect(result.tags.setValue).toEqual(['B', 'C'])
    })

    it('does NOT append for non-tags Set Value targets even when appendTags=true', () => {
      const customField = [{ isSystemField: false, id: 5, inputType: 'text' }]
      const rule = {
        isQualified: true,
        actions: [{ action: 'set_value', fieldId: '5', fieldValue: ['x'], appendTags: true }],
      }
      const result = performAction('request', rule, customField, {}, { 5: ['y'] })
      expect(result['5'].setValue).toEqual(['x'])
    })
  })

  // UFM_001 — User Field Mapping via Form Rules: set_value > from > requester
  describe('resolveFromSourceValue', () => {
    it('resolves requester.* paths against requesterDetails', () => {
      expect(resolveFromSourceValue('requester.locationId', {}, { locationId: 99 })).toBe(99)
    })

    it('resolves user.* paths against requesterDetails (qualContext alias)', () => {
      expect(resolveFromSourceValue('user.departmentId', {}, { departmentId: 5 })).toBe(5)
    })

    it('falls back to the resource for non-requester prefixes', () => {
      expect(resolveFromSourceValue('request.subject', { subject: 'hello' }, {})).toBe('hello')
    })

    it('prefers requester for bare custom-field ids when present', () => {
      // Requester custom field values are flattened onto requesterDetails by
      // the form-rules provider — bare numeric keys should resolve there first.
      expect(resolveFromSourceValue('42', { 42: 'resource-val' }, { 42: 'requester-val' })).toBe(
        'requester-val'
      )
    })

    it('returns undefined for empty/null source', () => {
      expect(resolveFromSourceValue(null)).toBeUndefined()
      expect(resolveFromSourceValue('')).toBeUndefined()
    })

    // Bug — System Field Mapping into Custom-System Dropdown: a module system
    // field mapped via Set Value > From stores a `ReferencedSystemField.N` key.
    // On the old code resolveFromSourceValue split it to paramName '3' and fell
    // back to resource['3'] (undefined), so the target field stayed empty.
    it('resolves a ReferencedSystemField.N system-field key (Assignee=.3) from the resource', () => {
      expect(resolveFromSourceValue('ReferencedSystemField.3', { technicianId: 42 }, {})).toBe(42)
    })

    it('resolves Technician Group (.4) from the resource', () => {
      expect(resolveFromSourceValue('ReferencedSystemField.4', { groupId: 7 }, {})).toBe(7)
    })

    it('resolves Requester (.8) from requesterDetails', () => {
      expect(resolveFromSourceValue('ReferencedSystemField.8', {}, { id: 99 })).toBe(99)
    })

    // LUM_001 — Logged-in User field mapping. The logged-in user is a THIRD
    // lookup context, distinct from the requester on the ticket.
    it('resolves logged_in_user.* paths against loggedInUserDetails', () => {
      expect(
        resolveFromSourceValue(
          'logged_in_user.locationId',
          {},
          { locationId: 11 },
          { locationId: 22 }
        )
      ).toBe(22)
    })

    it('resolves a logged_in_user system profile field (email)', () => {
      expect(
        resolveFromSourceValue('logged_in_user.email', {}, {}, { email: 'tech@corp.com' })
      ).toBe('tech@corp.com')
    })

    // The requester and the logged-in user are frequently DIFFERENT people —
    // a technician raising a ticket on a requester's behalf. Neither context
    // may bleed into the other.
    it('keeps requester.* and logged_in_user.* resolving to different people', () => {
      const requesterDetails = { locationId: 11, name: 'Requester Rita' }
      const loggedInUserDetails = { locationId: 22, name: 'Technician Tom' }
      expect(
        resolveFromSourceValue('requester.name', {}, requesterDetails, loggedInUserDetails)
      ).toBe('Requester Rita')
      expect(
        resolveFromSourceValue('logged_in_user.name', {}, requesterDetails, loggedInUserDetails)
      ).toBe('Technician Tom')
    })

    // REGRESSION GUARD. A logged-in-user CUSTOM field key is
    // `logged_in_user.<numericId>`, whose last '.'-segment is all digits. The
    // bare-custom-field-id branch below prefers requesterDetails for numeric
    // paramNames — so if the logged_in_user branch is ever moved after it, this
    // silently returns the REQUESTER's value for a Logged-in User mapping.
    it('resolves a logged_in_user custom field id from loggedInUserDetails, not the requester', () => {
      expect(
        resolveFromSourceValue(
          'logged_in_user.360',
          {},
          { 360: 'requester-val' },
          { 360: 'loggedin-val' }
        )
      ).toBe('loggedin-val')
    })

    it('returns undefined for a logged_in_user custom field the logged-in user lacks, never the requester value', () => {
      expect(
        resolveFromSourceValue('logged_in_user.360', {}, { 360: 'requester-val' }, {})
      ).toBeUndefined()
    })

    it('does not throw when the logged-in user context is missing or null', () => {
      expect(resolveFromSourceValue('logged_in_user.email', {}, {})).toBeUndefined()
      expect(resolveFromSourceValue('logged_in_user.email', {}, {}, null)).toBeUndefined()
    })
  })

  // LUM_001 — the logged-in user context must reach the resolver through
  // performActions → performAction → resolveFromSourceValue.
  describe('performAction / performActions — LUM_001 set_value from logged-in user', () => {
    const makeRule = (fieldValue) => ({
      isQualified: true,
      actions: [
        { action: 'set_value', fieldId: 'locationId', fieldValue, setFieldActionType: 'from' },
      ],
    })
    const formFields = [
      { isSystemField: true, paramName: 'locationId', id: 10, inputType: 'location' },
    ]

    it('writes the logged-in user value, NOT the source paramName string', () => {
      const result = performAction(
        'request',
        makeRule('logged_in_user.locationId'),
        formFields,
        {},
        { requesterId: 1 },
        { locationId: 77 },
        { locationId: 88 }
      )
      expect(result.locationId.setValue).toBe(88)
      expect(result.locationId.setValue).not.toBe('logged_in_user.locationId')
    })

    // The whole point of LUM_001: populate from whoever is logged in, even when
    // the ticket's requester is someone else entirely.
    it('prefers the logged-in user over the ticket requester for a logged_in_user mapping', () => {
      const result = performAction(
        'request',
        makeRule('logged_in_user.locationId'),
        formFields,
        {},
        { requesterId: 1 },
        { locationId: 77 },
        { locationId: 88 }
      )
      expect(result.locationId.setValue).toBe(88)
      expect(result.locationId.setValue).not.toBe(77)
    })

    it('performActions threads the logged-in user context through to the resolver', () => {
      const state = performActions(
        'request',
        [makeRule('logged_in_user.locationId')],
        formFields,
        {},
        { requesterId: 1 },
        { locationId: 77 },
        { locationId: 88 }
      )
      expect(state.locationId.setValue).toBe(88)
    })

    // Backward compatibility: every pre-LUM caller omits the new trailing
    // argument. A requester mapping must behave exactly as before.
    it('leaves requester mappings unchanged when no logged-in user context is passed', () => {
      const result = performAction(
        'request',
        makeRule('requester.locationId'),
        formFields,
        {},
        { requesterId: 1 },
        { locationId: 77 }
      )
      expect(result.locationId.setValue).toBe(77)
    })
  })

  describe('performAction — UFM_001 set_value with setFieldActionType=from', () => {
    // Bug repro: on the old code, a `from` mapping wrote action.fieldValue
    // (the source paramName as a string) into the target field. The fix
    // resolves the source key against requesterDetails first.
    it('writes the resolved requester value, NOT the source paramName string', () => {
      const rule = {
        isQualified: true,
        actions: [
          {
            action: 'set_value',
            fieldId: 'locationId',
            fieldValue: 'requester.locationId',
            setFieldActionType: 'from',
          },
        ],
      }
      const formFields = [
        { isSystemField: true, paramName: 'locationId', id: 10, inputType: 'location' },
      ]
      const requesterDetails = { locationId: 77 }
      const result = performAction(
        'request',
        rule,
        formFields,
        {},
        { requesterId: 1 },
        requesterDetails
      )
      expect(result.locationId.setValue).toBe(77)
      // Defensive — make sure we did not leak the raw paramName
      expect(result.locationId.setValue).not.toBe('requester.locationId')
    })

    it('resolves a bare custom-field id against requesterDetails', () => {
      const rule = {
        isQualified: true,
        actions: [
          {
            action: 'set_value',
            fieldId: '101',
            fieldValue: '202',
            setFieldActionType: 'from',
          },
        ],
      }
      const formFields = [{ isSystemField: false, id: 101, inputType: 'text' }]
      const requesterDetails = { 202: 'employee-id-99' }
      const result = performAction('request', rule, formFields, {}, {}, requesterDetails)
      expect(result['101'].setValue).toBe('employee-id-99')
    })

    // Bug — System Field Mapping into Custom-System Dropdown. A `from` mapping
    // whose source is a module system field (key `ReferencedSystemField.3` =
    // Assignee) into a custom-system-dropdown target (numeric field id) must
    // write the resolved system value, not undefined. Fails on the old code.
    it('resolves a ReferencedSystemField system source into a custom-system-dropdown target', () => {
      const rule = {
        isQualified: true,
        actions: [
          {
            action: 'set_value',
            fieldId: '348',
            fieldValue: 'ReferencedSystemField.3',
            setFieldActionType: 'from',
          },
        ],
      }
      const formFields = [{ isSystemField: false, id: 348, inputType: 'technician' }]
      const result = performAction('request', rule, formFields, {}, { technicianId: 42 }, {})
      expect(result['348'].setValue).toBe(42)
      expect(result['348'].setValue).not.toBe('ReferencedSystemField.3')
    })

    it('resolves a ReferencedSystemField Technician Group source into a system target', () => {
      const rule = {
        isQualified: true,
        actions: [
          {
            action: 'set_value',
            fieldId: 'groupId',
            fieldValue: 'ReferencedSystemField.4',
            setFieldActionType: 'from',
          },
        ],
      }
      const formFields = [
        { isSystemField: true, paramName: 'groupId', id: 5, inputType: 'technicianGroup' },
      ]
      const result = performAction('request', rule, formFields, {}, { groupId: 7 }, {})
      expect(result.groupId.setValue).toBe(7)
    })

    it('still writes literal fieldValue when setFieldActionType is `to`', () => {
      const rule = {
        isQualified: true,
        actions: [
          {
            action: 'set_value',
            fieldId: 'subject',
            fieldValue: 'Critical issue',
            setFieldActionType: 'to',
          },
        ],
      }
      const formFields = [{ isSystemField: true, paramName: 'subject', id: 1, inputType: 'text' }]
      const result = performAction('request', rule, formFields, {}, {}, { locationId: 1 })
      expect(result.subject.setValue).toBe('Critical issue')
    })

    it('performActions forwards requesterDetails through every rule', () => {
      const rules = [
        {
          isQualified: true,
          actions: [
            {
              action: 'set_value',
              fieldId: 'departmentId',
              fieldValue: 'requester.departmentId',
              setFieldActionType: 'from',
            },
          ],
        },
      ]
      const formFields = [
        { isSystemField: true, paramName: 'departmentId', id: 2, inputType: 'department' },
      ]
      const result = performActions('request', rules, formFields, {}, {}, { departmentId: 12 })
      expect(result.departmentId.setValue).toBe(12)
    })
  })

  describe('ReferencedSystemFieldValue - additional fields', () => {
    it('returns departmentId for field 2', () => {
      expect(ReferencedSystemFieldValue('ReferencedSystemField.2', {}, { departmentId: 20 })).toBe(
        20
      )
    })
    it('returns groupId for field 4', () => {
      expect(ReferencedSystemFieldValue('ReferencedSystemField.4', { groupId: 5 }, {})).toBe(5)
    })
    it('returns locationId for field 5', () => {
      expect(ReferencedSystemFieldValue('ReferencedSystemField.5', { locationId: 3 }, {})).toBe(3)
    })
    it('returns departmentId for field 6', () => {
      expect(ReferencedSystemFieldValue('ReferencedSystemField.6', { departmentId: 7 }, {})).toBe(7)
    })
    it('returns managerId for field 7', () => {
      expect(ReferencedSystemFieldValue('ReferencedSystemField.7', {}, { managerId: 8 })).toBe(8)
    })
    it('returns requester id for field 8', () => {
      expect(ReferencedSystemFieldValue('ReferencedSystemField.8', {}, { id: 99 })).toBe(99)
    })
    it('returns changeReviewer for field 9', () => {
      expect(
        ReferencedSystemFieldValue('ReferencedSystemField.9', { changeReviewer: 11 }, {})
      ).toBe(11)
    })
    it('returns changeImplementor for field 10', () => {
      expect(
        ReferencedSystemFieldValue('ReferencedSystemField.10', { changeImplementor: 12 }, {})
      ).toBe(12)
    })
    it('returns changeManager for field 11', () => {
      expect(
        ReferencedSystemFieldValue('ReferencedSystemField.11', { changeManager: 13 }, {})
      ).toBe(13)
    })
    it('returns releaseEngineer for field 12', () => {
      expect(
        ReferencedSystemFieldValue('ReferencedSystemField.12', { releaseEngineer: 14 }, {})
      ).toBe(14)
    })
    it('returns releaseManager for field 13', () => {
      expect(
        ReferencedSystemFieldValue('ReferencedSystemField.13', { releaseManager: 15 }, {})
      ).toBe(15)
    })
    it('returns qaManager for field 14', () => {
      expect(ReferencedSystemFieldValue('ReferencedSystemField.14', { qaManager: 16 }, {})).toBe(16)
    })
    it('returns releaseReviewer for field 15', () => {
      expect(
        ReferencedSystemFieldValue('ReferencedSystemField.15', { releaseReviewer: 17 }, {})
      ).toBe(17)
    })
    it('returns categoryId for field 19', () => {
      expect(ReferencedSystemFieldValue('ReferencedSystemField.19', { categoryId: 18 }, {})).toBe(
        18
      )
    })
  })

  describe('setResourceFieldValueForNoneQualificaionExecution - additional types', () => {
    it('returns empty string for enum', () => {
      expect(setResourceFieldValueForNoneQualificaionExecution('enum')).toBe('')
    })
    it('returns [0] for listInteger', () => {
      expect(setResourceFieldValueForNoneQualificaionExecution('listInteger')).toEqual([0])
    })
    it('returns [""] for listString', () => {
      expect(setResourceFieldValueForNoneQualificaionExecution('listString')).toEqual([''])
    })
    it('returns [""] for listEnum', () => {
      expect(setResourceFieldValueForNoneQualificaionExecution('listEnum')).toEqual([''])
    })
  })

  describe('executeOperand - date operators', () => {
    const storeData = {
      departmentOptions: [],
      locationOptions: [],
      assetTypeOptions: [],
      getCategoryOptionsByModule: vi.fn(() => []),
      getCurrentUserWithDetails: vi.fn(() => ({})),
    }

    it('returns false for before operator when resourceValue is 0', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.dueBy',
        operator: 'before',
        valueType: 'long',
        value: 1000,
      }
      expect(executeOperand(operand, { dueBy: 0 }, {}, storeData)).toBe(false)
    })

    it('returns false for after operator when resourceValue is 0', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.dueBy',
        operator: 'after',
        valueType: 'long',
        value: 1000,
      }
      expect(executeOperand(operand, { dueBy: 0 }, {}, storeData)).toBe(false)
    })

    it('handles same_as operator with numeric field reference (custom field)', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.customField',
        operator: 'same_as',
        valueType: 'long',
        value: '100', // numeric string: custom field key
      }
      // resource[100] is undefined so v === resourceValue if both undefined
      expect(
        executeOperand(operand, { customField: undefined, 100: undefined }, {}, storeData)
      ).toBe(true)
    })

    it('handles not_same_as operator', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.statusId',
        operator: 'not_same_as',
        valueType: 'long',
        value: '100',
      }
      expect(executeOperand(operand, { statusId: 5, 100: 3 }, {}, storeData)).toBe(true)
    })
  })

  describe('getParamName - simple qualification', () => {
    it('returns the qualification directly for non-property operand type', () => {
      expect(getParamName({ operandType: 'customField', qualification: 'myCustom' })).toBe(
        'myCustom'
      )
    })

    it('handles qualification without dot', () => {
      expect(getParamName({ operandType: 'property', qualification: 'statusId' })).toBe('statusId')
    })
  })

  describe('getValue - variable type edge cases', () => {
    it('returns value when currentUser is null for technicianId', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.technicianId',
        valueType: 'variable',
        value: 'current_user',
        qualContext: null,
      }
      // Mock returns currentUser with id=1, so will return 1
      const result = getValue(operand, {}, {})
      expect(result).toBeDefined()
    })

    it('returns raw value for non-matching variable keys', () => {
      const operand = {
        operandType: 'property',
        qualification: 'request.priorityId',
        valueType: 'variable',
        value: 'some_variable',
        qualContext: null,
      }
      const result = getValue(operand, {}, {})
      expect(result).toBe('some_variable')
    })
  })

  // Bug 41930 — a Set Value action that sets a date field (e.g. asset Warranty
  // Start/Expiration Date) to "Current Date" stores the CURRENT_DATE_VALUE
  // sentinel, which must be resolved to an actual timestamp at execution.
  // Asset date system fields carry inputType 'date' (NOT 'datetime' and NOT
  // 'start_date'/'end_date'), so the old isDateField check skipped resolution
  // and the raw sentinel leaked through unresolved.
  //
  // NOTE: this suite mocks @constants (top of file) so CURRENT_DATE_VALUE === the
  // literal 'CURRENT_DATE' string the rules below send. The assertions therefore
  // verify that, once a field qualifies as a date field, the matched sentinel is
  // replaced by a numeric timestamp — they do NOT assert against the production
  // numeric sentinel value (-919191) or its on-screen rendering.
  describe('performAction — set_value Current Date on plain date fields (Bug 41930)', () => {
    const currentDateRule = (fieldId) => ({
      isQualified: true,
      actions: [{ action: 'set_value', fieldId, fieldValue: 'CURRENT_DATE' }],
    })

    it("resolves Current Date to a numeric timestamp for an inputType 'date' field (warranty)", () => {
      const formFields = [
        { isSystemField: true, paramName: 'warrantyStartDate', id: 20, inputType: 'date' },
      ]
      const result = performAction(
        'asset',
        currentDateRule('warrantyStartDate'),
        formFields,
        {},
        {},
        {}
      )
      // With inputType 'date' now whitelisted, the matched sentinel resolves to a
      // numeric timestamp instead of leaking through unresolved.
      expect(typeof result.warrantyStartDate.setValue).toBe('number')
      expect(result.warrantyStartDate.setValue).not.toBe('CURRENT_DATE')
      expect(result.warrantyStartDate.setValue).toBeGreaterThan(0)
    })

    it("resolves Current Date for an inputType 'dateTime' field", () => {
      const formFields = [
        { isSystemField: true, paramName: 'warrantySyncLastDate', id: 21, inputType: 'dateTime' },
      ]
      const result = performAction(
        'asset',
        currentDateRule('warrantySyncLastDate'),
        formFields,
        {},
        {},
        {}
      )
      expect(typeof result.warrantySyncLastDate.setValue).toBe('number')
      expect(result.warrantySyncLastDate.setValue).not.toBe('CURRENT_DATE')
    })

    // Bug 41931 — Acquisition Date / Assignment Date are asset system fields with
    // inputType 'dateTime'. On the old code the unresolved Current Date sentinel
    // coerced to 0 downstream and the field displayed 01/01/1970 (Unix epoch).
    // Adding 'dateTime' to the whitelist lets these fields qualify, so the matched
    // sentinel resolves to a real (non-zero) timestamp.
    //
    // NOTE: these cases reach resolution via the mocked CURRENT_DATE_VALUE branch
    // (see suite note above); they do not exercise the production-only
    // CURRENT_DATE_TIME_VALUE / CURRENT_DATE_TIME sentinels, which this mock omits.
    it("resolves Current Date for Acquisition Date (inputType 'dateTime') — not 01/01/1970 (Bug 41931)", () => {
      const formFields = [
        { isSystemField: true, paramName: 'acquitionTime', id: 22, inputType: 'dateTime' },
      ]
      const result = performAction(
        'asset',
        currentDateRule('acquitionTime'),
        formFields,
        {},
        {},
        {}
      )
      expect(typeof result.acquitionTime.setValue).toBe('number')
      expect(result.acquitionTime.setValue).not.toBe(0)
      expect(result.acquitionTime.setValue).toBeGreaterThan(0)
    })

    it("resolves Current Date for Assignment Date (inputType 'dateTime') — not 01/01/1970 (Bug 41931)", () => {
      const formFields = [
        { isSystemField: true, paramName: 'assignmentTime', id: 23, inputType: 'dateTime' },
      ]
      const result = performAction(
        'asset',
        currentDateRule('assignmentTime'),
        formFields,
        {},
        {},
        {}
      )
      expect(typeof result.assignmentTime.setValue).toBe('number')
      expect(result.assignmentTime.setValue).not.toBe(0)
      expect(result.assignmentTime.setValue).toBeGreaterThan(0)
    })

    it("still resolves Current Date for a 'datetime'-typed custom field (no regression)", () => {
      const formFields = [{ isSystemField: false, id: 30, type: 'datetime', inputType: 'date' }]
      const result = performAction('asset', currentDateRule('30'), formFields, {}, {}, {})
      expect(typeof result['30'].setValue).toBe('number')
      expect(result['30'].setValue).not.toBe('CURRENT_DATE')
    })

    it('passes a custom (non-Current-Date) timestamp through unchanged on a date field', () => {
      const ts = 1700000000000
      const rule = {
        isQualified: true,
        actions: [{ action: 'set_value', fieldId: 'warrantyStartDate', fieldValue: ts }],
      }
      const formFields = [
        { isSystemField: true, paramName: 'warrantyStartDate', id: 20, inputType: 'date' },
      ]
      const result = performAction('asset', rule, formFields, {}, {}, {})
      // Only the Current Date sentinel is converted — explicit dates are untouched.
      expect(result.warrantyStartDate.setValue).toBe(ts)
    })

    it('leaves a non-date field value untouched (resolution is date-field scoped)', () => {
      const rule = {
        isQualified: true,
        actions: [{ action: 'set_value', fieldId: 'subject', fieldValue: 'CURRENT_DATE' }],
      }
      const formFields = [{ isSystemField: true, paramName: 'subject', id: 40, inputType: 'text' }]
      const result = performAction('asset', rule, formFields, {}, {}, {})
      // A text field named with the sentinel string must NOT be coerced to a date.
      expect(result.subject.setValue).toBe('CURRENT_DATE')
    })
  })
})
