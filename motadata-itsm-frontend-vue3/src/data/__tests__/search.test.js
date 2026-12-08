import { describe, it, expect, vi } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    PURCHASE: 'purchase',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
  },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/operator', () => ({
  transformOperator: vi.fn((op) => op),
  transformOperatorForServer: vi.fn((op) => op),
  unaryOperators: ['is_null', 'is_not_null'],
  betweenOperators: ['between'],
  fieldValueOperators: ['field_equal'],
}))
vi.mock('@data/value-type', () => ({
  transformValueType: vi.fn((v) => ({ value: v.value, valueType: 'string' })),
  transformValueTypeForServer: vi.fn((type, val) => ({
    value: { type: 'StringValueRest', value: val },
  })),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({
    type: 'BatchQualificationRest',
    quals,
  })),
  OperandTypeMap: {
    property: 'PropertyOperandRest',
    variable: 'VariableOperandRest',
  },
  buildSubQueryQualificationStructure: vi.fn((...args) => ({
    type: 'FlotoSubQueryRest',
    args,
  })),
  buildRelationalQualificationStructure: vi.fn((...args) => ({
    type: 'RelationalQualificationRest',
    args,
  })),
}))

import {
  isArchivedQualExist,
  isSpamQualExist,
  transformSearchForServer,
  transformSearch,
  transformSearchCriteria,
  transformSearchCriteriasForServer,
  transformKeywordCriteriaForServer,
  transformSearchCriteriaForServer,
  transformSubQueryCriteriaForServer,
  transformSubQuery,
} from '@data/search'

describe('search.js', () => {
  describe('isArchivedQualExist', () => {
    it('returns true when removed qual exists', () => {
      expect(isArchivedQualExist([{ paramName: 'removed' }])).toBe(true)
    })

    it('returns false when no removed qual', () => {
      expect(isArchivedQualExist([{ paramName: 'statusId' }])).toBe(false)
    })

    it('returns false for null', () => {
      expect(isArchivedQualExist(null)).toBe(false)
    })
  })

  describe('isSpamQualExist', () => {
    it('returns true when spam qual exists', () => {
      expect(isSpamQualExist([{ paramName: 'spam' }])).toBe(true)
    })

    it('returns false when no spam qual', () => {
      expect(isSpamQualExist([{ paramName: 'statusId' }])).toBe(false)
    })
  })

  describe('transformSearchForServer', () => {
    it('transforms search for server', () => {
      const result = transformSearchForServer('request', {
        name: 'My Search',
        scope: 'global',
        qualification: [],
        attributes: { key: 'val' },
      })
      expect(result.model).toBe('request')
      expect(result.name).toBe('My Search')
      expect(result.visibleTo).toBe('global')
      expect(result.groupId).toBeNull()
    })

    it('includes groupId for technician_in_group scope', () => {
      const result = transformSearchForServer('request', {
        name: 'Search',
        scope: 'technician_in_group',
        group: 5,
        qualification: [],
      })
      expect(result.groupId).toBe(5)
    })
  })

  describe('transformSearch', () => {
    it('transforms search', () => {
      const result = transformSearch('request', {
        id: 1,
        name: 'My Search',
        systemName: 'My_Search',
        visibleTo: 'global',
        groupId: null,
        updatebleOob: true,
        deleteableOob: true,
        createdTime: 1000,
        qualification: { quals: [] },
        attributes: { key: 'val' },
      })
      expect(result.id).toBe(1)
      expect(result.key).toBe(1)
      expect(result.name).toBe('My Search')
      expect(result.systemName).toBe('my_search')
      expect(result.canUpdate).toBe(true)
      expect(result.canDelete).toBe(true)
      expect(result.createdAt).toBe(1000)
    })

    it('handles missing qualification', () => {
      const result = transformSearch('request', {
        id: 1,
        qualification: null,
      })
      expect(result.qualifications).toEqual([])
    })
  })

  describe('transformSearchCriteria', () => {
    it('handles keyword qualification', () => {
      const result = transformSearchCriteria('request', {
        type: 'KeywordQualificationRest',
        keywordSet: ['test', 'hello'],
      })
      expect(result).toHaveLength(2)
      expect(result[0].valueType).toBe('keyword')
      expect(result[0].keyword).toBe('test')
    })

    it('handles relational qualification', () => {
      const result = transformSearchCriteria('request', {
        type: 'RelationalQualificationRest',
        operator: 'equal',
        leftOperand: { key: 'request.statusId', type: 'PropertyOperandRest' },
        rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 1 } },
      })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('statusId')
    })
  })

  describe('transformKeywordCriteriaForServer', () => {
    it('wraps keywords', () => {
      const result = transformKeywordCriteriaForServer(['test', 'hello'])
      expect(result.type).toBe('KeywordQualificationRest')
      expect(result.keywordSet).toEqual(['test', 'hello'])
    })
  })

  describe('transformSearchCriteriaForServer', () => {
    it('handles unary operator', () => {
      const result = transformSearchCriteriaForServer('request', {
        paramName: 'statusId',
        paramType: 'property',
        operator: { value: 'is_null' },
      })
      expect(result.type).toBe('UnaryQualificationRest')
    })

    it('handles relational operator', () => {
      const result = transformSearchCriteriaForServer('request', {
        paramName: 'statusId',
        paramType: 'property',
        operator: { value: 'equal' },
        value: '1',
        valueType: 'long',
      })
      expect(result.type).toBe('RelationalQualificationRest')
    })

    it('builds CustomFieldOperandRest for numeric paramName', () => {
      const result = transformSearchCriteriaForServer('request', {
        paramName: '12345',
        paramType: 'property',
        operator: { value: 'equal' },
        value: 'test',
        valueType: 'string',
      })
      expect(result.leftOperand.type).toBe('CustomFieldOperandRest')
      expect(result.leftOperand.key).toBe(12345)
    })

    it('builds PropertyOperandRest for non-numeric paramName with property type', () => {
      const result = transformSearchCriteriaForServer('request', {
        paramName: 'statusId',
        paramType: 'property',
        operator: { value: 'equal' },
        value: '1',
        valueType: 'long',
      })
      expect(result.leftOperand.type).toBe('PropertyOperandRest')
      expect(result.leftOperand.key).toBe('request.statusId')
    })

    it('builds VariableOperandRest for variable paramType', () => {
      const result = transformSearchCriteriaForServer('request', {
        paramName: 'currentUser',
        paramType: 'variable',
        operator: { value: 'is_null' },
      })
      expect(result.leftOperand.type).toBe('VariableOperandRest')
      expect(result.leftOperand.value).toBe('currentUser')
      expect(result.leftOperand).not.toHaveProperty('key')
    })

    it('includes leftOperandAdditionalParams for dependentField on custom field', () => {
      const result = transformSearchCriteriaForServer('request', {
        paramName: '12345',
        paramType: 'property',
        operator: { value: 'is_null' },
        leftOperandAdditionalParams: { dependentField: true },
      })
      expect(result.leftOperand.dependentField).toBe(true)
      expect(result.leftOperand.type).toBe('CustomFieldOperandRest')
    })

    it('creates VariableOperandRest right operand for long valueType with alpha prefix', () => {
      const result = transformSearchCriteriaForServer('request', {
        paramName: 'statusId',
        paramType: 'property',
        operator: { value: 'equal' },
        value: 'currentStatus',
        valueType: 'long',
      })
      expect(result.rightOperand.type).toBe('VariableOperandRest')
      expect(result.rightOperand.value).toBe('currentStatus')
    })

    it('creates ValueOperandRest for between operator', () => {
      const result = transformSearchCriteriaForServer('request', {
        paramName: 'createdTime',
        paramType: 'property',
        operator: { value: 'between' },
        value: '1000',
        toValue: '2000',
        valueType: 'long',
      })
      expect(result.rightOperand.type).toBe('ValueOperandRest')
    })

    it('overrides valueType to field for fieldValueOperators', () => {
      const result = transformSearchCriteriaForServer('request', {
        paramName: 'statusId',
        paramType: 'property',
        operator: { value: 'field_equal' },
        value: 'anotherField',
        valueType: 'string',
      })
      expect(result.rightOperand.type).toBe('ValueOperandRest')
    })

    it('includes description and qualContext', () => {
      const result = transformSearchCriteriaForServer('request', {
        paramName: 'statusId',
        paramType: 'property',
        operator: { value: 'is_null' },
        description: 'test desc',
        qualContext: 'test context',
      })
      expect(result.description).toBe('test desc')
      expect(result.qualContext).toBe('test context')
    })
  })

  describe('transformSearchCriteriasForServer', () => {
    it('handles non-array input gracefully', () => {
      const result = transformSearchCriteriasForServer('request', null)
      expect(result).toBeDefined()
      expect(result.type).toBe('BatchQualificationRest')
    })

    it('separates keywords from regular criterias', () => {
      const result = transformSearchCriteriasForServer('request', [
        { valueType: 'keyword', value: 'test' },
        {
          paramName: 'statusId',
          paramType: 'property',
          operator: { value: 'equal' },
          value: '1',
          valueType: 'long',
        },
      ])
      expect(result.type).toBe('BatchQualificationRest')
      expect(result.quals).toHaveLength(2) // regular + keyword
    })

    it('filters out hidden_search_value_selector descriptions', () => {
      const result = transformSearchCriteriasForServer('request', [
        {
          paramName: 'statusId',
          paramType: 'property',
          operator: { value: 'equal' },
          value: '1',
          valueType: 'long',
          description: 'hidden_search_value_selector',
        },
      ])
      expect(result.quals).toHaveLength(0)
    })

    it('handles subquery criterias', () => {
      const result = transformSearchCriteriasForServer('request', [
        {
          type: 'FlotoSubQueryRest',
          paramName: 'subQuery|task|name',
          sourceModel: 'task',
          operator: { value: 'equal' },
          value: 'test',
        },
      ])
      expect(result.type).toBe('BatchQualificationRest')
      // subquery items should be included
      expect(result.quals.length).toBeGreaterThan(0)
    })
  })

  describe('transformSubQueryCriteriaForServer', () => {
    it('transforms task name subquery', () => {
      const result = transformSubQueryCriteriaForServer('request', [
        {
          paramName: 'subQuery|task|name',
          sourceModel: 'task',
          operator: { value: 'equal' },
          value: 'My Task',
        },
      ])
      expect(result).toHaveLength(2) // subquery + hidden relation
    })
  })

  describe('transformSearchCriteria - additional branches', () => {
    it('handles FlotoSubQueryRest type', () => {
      const result = transformSearchCriteria('request', {
        type: 'FlotoSubQueryRest',
        description: 'subQuery|task|name',
        operator: 'equal',
        childQualification: {
          rightOperand: { value: { type: 'StringValueRest', value: 'Task name' } },
        },
      })
      expect(result).toHaveLength(1)
      expect(result[0].type).toBe('FlotoSubQueryRest')
    })

    it('handles unary operator in relational qualification', () => {
      const result = transformSearchCriteria('request', {
        type: 'UnaryQualificationRest',
        operator: 'is_null',
        leftOperand: { key: 'request.statusId', type: 'PropertyOperandRest' },
      })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('statusId')
    })

    it('handles VariableOperandRest right operand', () => {
      const result = transformSearchCriteria('request', {
        type: 'RelationalQualificationRest',
        operator: 'equal',
        leftOperand: { key: 'request.statusId', type: 'PropertyOperandRest' },
        rightOperand: { type: 'VariableOperandRest', value: 'currentUser' },
      })
      expect(result[0].value).toBe('currentUser')
      expect(result[0].valueType).toBe('long')
    })

    it('handles between operator with value array', () => {
      const result = transformSearchCriteria('request', {
        type: 'RelationalQualificationRest',
        operator: 'between',
        leftOperand: { key: 'request.createdTime', type: 'PropertyOperandRest' },
        rightOperand: {
          type: 'ValueOperandRest',
          value: { type: 'LongRangeValueRest', value: [1000, 2000] },
        },
      })
      expect(result[0].toValue).toBe(2000)
    })

    it('handles leftOperand with dependentField', () => {
      const result = transformSearchCriteria('request', {
        type: 'RelationalQualificationRest',
        operator: 'equal',
        leftOperand: {
          key: 'request.statusId',
          type: 'PropertyOperandRest',
          dependentField: true,
        },
        rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 1 } },
      })
      expect(result[0].leftOperandAdditionalParams).toEqual({ dependentField: true })
    })

    it('handles leftOperand with value instead of key', () => {
      const result = transformSearchCriteria('request', {
        type: 'RelationalQualificationRest',
        operator: 'equal',
        leftOperand: { value: 'statusId', type: 'PropertyOperandRest' },
        rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 1 } },
      })
      expect(result[0].paramName).toBe('statusId')
    })
  })

  describe('transformSearch - qualifications with data', () => {
    it('transforms search with keyword and relational qualifications', () => {
      const result = transformSearch('request', {
        id: 1,
        name: 'Search',
        qualification: {
          quals: [
            { type: 'KeywordQualificationRest', keywordSet: ['test'] },
            {
              type: 'RelationalQualificationRest',
              operator: 'equal',
              leftOperand: { key: 'request.statusId', type: 'PropertyOperandRest' },
              rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 1 } },
            },
          ],
        },
      })
      expect(result.qualifications).toHaveLength(2)
    })

    it('handles missing systemName', () => {
      const result = transformSearch('request', {
        id: 1,
        systemName: null,
      })
      expect(result.systemName).toBe('')
    })
  })

  describe('transformSubQuery', () => {
    it('transforms task name sub query', () => {
      const result = transformSubQuery('request', {
        type: 'FlotoSubQueryRest',
        description: 'subQuery|task|name',
        operator: 'equal',
        childQualification: {
          rightOperand: { value: { type: 'StringValueRest', value: 'Task 1' } },
        },
      })
      expect(result).toBeDefined()
      expect(result.type).toBe('FlotoSubQueryRest')
      expect(result.paramName).toBe('subQuery|task|name')
    })

    it('returns undefined for unknown sub query type', () => {
      const result = transformSubQuery('request', {
        type: 'FlotoSubQueryRest',
        description: 'unknown|sub|query',
        operator: 'equal',
      })
      expect(result).toBeUndefined()
    })
  })

  describe('transformSubQueryCriteriaForServer - additional approval branches', () => {
    it('handles subQuery|approval|name with nested subqueries', () => {
      const result = transformSubQueryCriteriaForServer('request', [
        {
          paramName: 'subQuery|approval|name',
          sourceModel: 'request',
          operator: { value: 'equal' },
          value: 'My Approval',
        },
      ])
      expect(result).toHaveLength(1)
      expect(result[0].type).toBe('FlotoSubQueryRest')
    })

    it('handles subQuery|approval|displayName for purchase module (displayName field)', () => {
      const result = transformSubQueryCriteriaForServer('approval', [
        {
          paramName: 'subQuery|approval|displayName',
          sourceModel: 'purchase',
          operator: { value: 'equal' },
          value: 'PO-001',
        },
      ])
      expect(result).toHaveLength(1)
      expect(result[0].type).toBe('FlotoSubQueryRest')
    })

    it('handles subQuery|approval|displayName for non-purchase module (subject field)', () => {
      const result = transformSubQueryCriteriaForServer('approval', [
        {
          paramName: 'subQuery|approval|displayName',
          sourceModel: 'request',
          operator: { value: 'equal' },
          value: 'My Request',
        },
      ])
      expect(result).toHaveLength(1)
    })

    it('handles subQuery|approval|type', () => {
      const result = transformSubQueryCriteriaForServer('request', [
        {
          paramName: 'subQuery|approval|type',
          sourceModel: 'request',
          operator: { value: 'equal' },
          value: 'request',
        },
      ])
      expect(result).toHaveLength(1)
      expect(result[0].type).toBe('FlotoSubQueryRest')
    })

    it('handles subQuery|approval|subject', () => {
      const result = transformSubQueryCriteriaForServer('request', [
        {
          paramName: 'subQuery|approval|subject',
          sourceModel: 'approval_stage',
          operator: { value: 'equal' },
          value: 'Approve',
        },
      ])
      expect(result).toHaveLength(1)
      expect(result[0].type).toBe('FlotoSubQueryRest')
    })

    it('returns null for unknown subquery paramName', () => {
      const result = transformSubQueryCriteriaForServer('request', [
        {
          paramName: 'unknown|subquery|type',
          sourceModel: 'request',
          operator: { value: 'equal' },
          value: 'test',
        },
      ])
      // Unknown paramName returns null which gets concatenated
      expect(result).toContain(null)
    })

    it('handles asset_hardware module in displayName subquery', () => {
      const result = transformSubQueryCriteriaForServer('approval', [
        {
          paramName: 'subQuery|approval|displayName',
          sourceModel: 'asset_hardware',
          operator: { value: 'equal' },
          value: 'Asset-001',
        },
      ])
      expect(result).toHaveLength(1)
    })
  })
})
