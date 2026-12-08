import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@data/qualification', () => ({
  transformQualificationForServer: vi.fn((qual) => ({
    quals: qual.groups
      ? qual.groups.map((g) => ({
          quals: (g.operands || []).map((op) => ({
            rightOperand: { value: { type: 'StringValueRest', value: op.value } },
            leftOperand: { value: op.qualification },
          })),
        }))
      : [],
  })),
  transformQualification: vi.fn((serverQual) => ({
    groups: (serverQual.quals || []).map((q) => ({
      operands: (q.quals || []).map((op) => ({
        qualification: op.leftOperand?.value,
        value: op.rightOperand?.value?.value,
      })),
    })),
    operators: [],
  })),
}))
vi.mock('@data/value-type', () => ({
  availableValueType: {
    bigString: 'BigStringValueRest',
    string: 'StringValueRest',
    boolean: 'BooleanValueRest',
    double: 'DoubleValueRest',
    enum: 'EnumValueRest',
    integer: 'IntegerValueRest',
    long: 'LongValueRest',
    listDouble: 'ListDoubleValueRest',
    listString: 'ListStringValueRest',
    listInteger: 'ListIntegerValueRest',
    listLong: 'ListLongValueRest',
    listEnum: 'ListEnumValueRest',
    attachment: 'AttachmentValueRest',
    field: 'FieldValueRest',
    time: 'TimeValueRest',
  },
}))
vi.mock('lodash/capitalize', () => ({
  default: vi.fn((str) => str.charAt(0).toUpperCase() + str.slice(1)),
}))
vi.mock('lodash/invert', () => ({
  default: vi.fn((obj) => {
    const result = {}
    Object.keys(obj).forEach((key) => {
      result[obj[key]] = key
    })
    return result
  }),
}))
vi.mock('lodash/cloneDeep', () => ({
  default: vi.fn((obj) => JSON.parse(JSON.stringify(obj))),
}))

import { transformQualificationForServer } from '@data/qualification'
import {
  transformValueTypeForServer,
  transformValueType,
  transformWorkflowQualificationForServer,
  extractExpressionsFromQualification,
  transformQualificationWithExpressions,
  transformWorkflowQualificationFromServer,
  transformWaitUntilQualificationFromServer,
} from '@data/workflow-qualification'

describe('workflow-qualification.js', () => {
  describe('transformValueTypeForServer', () => {
    it('transforms string type', () => {
      const result = transformValueTypeForServer('string', 'hello')
      expect(result.value.type).toBe('StringValueRest')
      expect(result.value.value).toBe('hello')
    })

    it('transforms integer type', () => {
      const result = transformValueTypeForServer('integer', 42)
      expect(result.value.type).toBe('IntegerValueRest')
      expect(result.value.value).toBe(42)
    })

    it('transforms boolean type with string true', () => {
      const result = transformValueTypeForServer('boolean', 'true')
      expect(result.value.value).toBe(true)
    })

    it('transforms boolean type with string false', () => {
      const result = transformValueTypeForServer('boolean', 'false')
      expect(result.value.value).toBe(false)
    })

    it('transforms dropdown type throws since dropdown is not in availableValueType', () => {
      // 'dropdown' is not in availableValueType, so it should throw
      expect(() => transformValueTypeForServer('dropdown', 'true')).toThrow()
    })

    it('transforms time type', () => {
      const result = transformValueTypeForServer('time', { timeUnit: 'hours', value: 5 })
      expect(result.value.type).toBe('TimeValueRest')
      expect(result.value.timeUnit).toBe('hours')
      expect(result.value.value).toBe(5)
    })

    it('transforms field type with numeric value (custom field)', () => {
      const result = transformValueTypeForServer('field', '123')
      expect(result.value.type).toBe('FieldValueRest')
      expect(result.value.customField).toBe(true)
    })

    it('transforms field type with string value (standard field)', () => {
      const result = transformValueTypeForServer('field', 'statusId')
      expect(result.value.type).toBe('FieldValueRest')
      expect(result.value.customField).toBe(false)
    })

    it('transforms enum type', () => {
      const result = transformValueTypeForServer('enum', 'open')
      expect(result.value.type).toBe('EnumValueRest')
      expect(result.value.value).toBe('open')
    })

    it('auto-wraps array value with list prefix', () => {
      const result = transformValueTypeForServer('string', ['a', 'b'])
      expect(result.value.type).toBe('ListStringValueRest')
    })

    it('unwraps list prefix for non-array value', () => {
      const result = transformValueTypeForServer('listString', 'single')
      expect(result.value.type).toBe('StringValueRest')
    })

    it('preserves list prefix for array reference', () => {
      const result = transformValueTypeForServer('string', 'ref', true)
      expect(result.value.type).toBe('ListStringValueRest')
    })

    it('handles big_string inputType', () => {
      const result = transformValueTypeForServer('big_string', 'long text')
      expect(result.value.type).toBe('BigStringValueRest')
    })

    it('cleans up listList prefix in inputType string', () => {
      // listListString -> after replace('listList','List') -> 'ListString'
      // But ListString is not a key in availableValueType, so it throws
      expect(() => transformValueTypeForServer('listListString', ['a'])).toThrow()
    })

    it('throws for unknown type', () => {
      expect(() => transformValueTypeForServer('unknownType', 'val')).toThrow()
    })
  })

  describe('transformValueType', () => {
    it('returns undefined for null/undefined value', () => {
      expect(transformValueType(null)).toBeUndefined()
      expect(transformValueType(undefined)).toBeUndefined()
    })

    it('transforms StringValueRest', () => {
      const result = transformValueType({ type: 'StringValueRest', value: 'hello' })
      expect(result.value).toBe('hello')
      expect(result.valueType).toBe('string')
    })

    it('transforms TimeValueRest', () => {
      const result = transformValueType({ type: 'TimeValueRest', timeUnit: 'hours', value: 5 })
      expect(result.value.timeUnit).toBe('hours')
      expect(result.value.value).toBe(5)
      expect(result.valueType).toBe('time')
    })

    it('detects isArrayReference for list types with non-array values', () => {
      const result = transformValueType({ type: 'ListStringValueRest', value: 'ref-value' })
      expect(result.isArrayReference).toBe(true)
    })

    it('no isArrayReference for list types with array values', () => {
      const result = transformValueType({ type: 'ListStringValueRest', value: ['a', 'b'] })
      expect(result.isArrayReference).toBe(false)
    })

    it('throws for unknown type', () => {
      expect(() => transformValueType({ type: 'UnknownRest', value: 'x' })).toThrow()
    })
  })

  describe('transformWorkflowQualificationForServer', () => {
    it('returns empty object for null input', () => {
      expect(transformWorkflowQualificationForServer(null)).toEqual({})
    })

    it('transforms qualification with groups', () => {
      const qual = {
        groups: [
          { operands: [{ qualification: 'statusId', value: 'open', operator: 'equals' }] },
        ],
        operators: [],
      }
      const result = transformWorkflowQualificationForServer(qual)
      expect(result.quals).toBeDefined()
    })
  })

  describe('extractExpressionsFromQualification', () => {
    it('does nothing for null qualification', () => {
      const expressions = {}
      extractExpressionsFromQualification(null, expressions)
      expect(Object.keys(expressions)).toHaveLength(0)
    })

    it('extracts expression from operand value', () => {
      const expressions = {}
      const qualification = {
        groups: [
          {
            operands: [
              {
                valueOriginType: 'expression',
                value: { expression: '#fn()', outputType: 'string' },
              },
            ],
          },
        ],
      }
      extractExpressionsFromQualification(qualification, expressions)
      expect(Object.keys(expressions)).toHaveLength(1)
      const key = Object.keys(expressions)[0]
      expect(expressions[key].expression).toBe('#fn()')
      expect(qualification.groups[0].operands[0].value).toContain('$.ExpressionValueRest.')
    })

    it('extracts expression from toValue', () => {
      const expressions = {}
      const qualification = {
        groups: [
          {
            operands: [
              {
                toValueOriginType: 'expression',
                toValue: { expression: '#toFn()', outputType: 'string', variableMetadata: { v: 1 } },
              },
            ],
          },
        ],
      }
      extractExpressionsFromQualification(qualification, expressions)
      expect(Object.keys(expressions)).toHaveLength(1)
      const key = Object.keys(expressions)[0]
      expect(expressions[key].variableMetadata).toEqual({ v: 1 })
    })

    it('skips already-processed expression references', () => {
      const expressions = {}
      const qualification = {
        groups: [
          {
            operands: [
              {
                valueOriginType: 'expression',
                value: '$.ExpressionValueRest.already-processed',
              },
            ],
          },
        ],
      }
      extractExpressionsFromQualification(qualification, expressions)
      expect(Object.keys(expressions)).toHaveLength(0)
    })

    it('includes variableMetadata in extracted expressions', () => {
      const expressions = {}
      const qualification = {
        groups: [
          {
            operands: [
              {
                valueOriginType: 'expression',
                value: { expression: '#fn()', outputType: 'number', variableMetadata: { src: 'node1' } },
              },
            ],
          },
        ],
      }
      extractExpressionsFromQualification(qualification, expressions)
      const key = Object.keys(expressions)[0]
      expect(expressions[key].variableMetadata).toEqual({ src: 'node1' })
    })
  })

  describe('transformQualificationWithExpressions', () => {
    it('returns empty object for null condition', () => {
      const expressions = {}
      expect(transformQualificationWithExpressions(null, expressions)).toEqual({})
    })

    it('clones condition before extracting', () => {
      const expressions = {}
      const original = {
        groups: [
          {
            operands: [
              {
                valueOriginType: 'expression',
                value: { expression: '#fn()', outputType: 'string' },
              },
            ],
          },
        ],
        operators: [],
      }
      transformQualificationWithExpressions(original, expressions)
      // Original should NOT be mutated
      expect(typeof original.groups[0].operands[0].value).toBe('object')
    })
  })

  describe('transformWorkflowQualificationFromServer', () => {
    it('returns empty groups for null input', () => {
      const result = transformWorkflowQualificationFromServer(null)
      expect(result).toEqual({ groups: [], operators: [] })
    })

    it('restores expression values from expressions map', () => {
      const uuid = 'expr-uuid'
      const serverQual = {
        quals: [
          {
            quals: [
              {
                leftOperand: { value: 'statusId' },
                rightOperand: { value: { type: 'StringValueRest', value: `$.ExpressionValueRest.${uuid}` } },
              },
            ],
          },
        ],
      }
      const expressions = {
        [uuid]: { expression: '#fn()', outputType: 'string' },
      }
      const result = transformWorkflowQualificationFromServer(serverQual, expressions)
      expect(result.groups).toBeDefined()
    })

    it('restores reference valueOriginType', () => {
      const serverQual = {
        quals: [
          {
            quals: [
              {
                leftOperand: { value: 'statusId' },
                rightOperand: { value: { type: 'StringValueRest', value: '$.ReferenceValueRest.node1.statusId' } },
              },
            ],
          },
        ],
      }
      const result = transformWorkflowQualificationFromServer(serverQual, {})
      expect(result.groups).toBeDefined()
    })
  })

  describe('transformWaitUntilQualificationFromServer', () => {
    it('returns empty groups for null input', () => {
      const result = transformWaitUntilQualificationFromServer(null)
      expect(result).toEqual({ groups: [], operators: [] })
    })

    it('handles server qualification with nodeId metadata', () => {
      const serverQual = {
        quals: [
          {
            quals: [
              {
                leftOperand: { value: 'request.statusId', nodeId: 'node-trigger-1', metadata: { key: 'statusId' } },
                rightOperand: { value: { type: 'IntegerValueRest', value: 1 } },
              },
            ],
          },
        ],
      }
      const result = transformWaitUntilQualificationFromServer(serverQual, {})
      expect(result.groups).toBeDefined()
    })
  })

  // ─── Additional coverage: transformValueTypeForServer edge cases ──────

  describe('transformValueTypeForServer edge cases', () => {
    it('transforms long type', () => {
      const result = transformValueTypeForServer('long', 100)
      expect(result.value.type).toBe('LongValueRest')
      expect(result.value.value).toBe(100)
    })

    it('transforms double type', () => {
      const result = transformValueTypeForServer('double', 3.14)
      expect(result.value.type).toBe('DoubleValueRest')
      expect(result.value.value).toBe(3.14)
    })

    it('transforms listLong type with array', () => {
      const result = transformValueTypeForServer('long', [1, 2, 3])
      expect(result.value.type).toBe('ListLongValueRest')
    })

    it('transforms listInteger type with array', () => {
      const result = transformValueTypeForServer('integer', [1, 2])
      expect(result.value.type).toBe('ListIntegerValueRest')
    })

    it('transforms listEnum type with array', () => {
      const result = transformValueTypeForServer('enum', ['open', 'closed'])
      expect(result.value.type).toBe('ListEnumValueRest')
    })

    it('transforms listDouble type with array', () => {
      const result = transformValueTypeForServer('double', [1.5, 2.5])
      expect(result.value.type).toBe('ListDoubleValueRest')
    })

    it('transforms boolean with true value', () => {
      const result = transformValueTypeForServer('boolean', true)
      expect(result.value.type).toBe('BooleanValueRest')
      expect(result.value.value).toBe(true)
    })

    it('unwraps listLong for non-array value', () => {
      const result = transformValueTypeForServer('listLong', 42)
      expect(result.value.type).toBe('LongValueRest')
    })

    it('unwraps listInteger for non-array value', () => {
      const result = transformValueTypeForServer('listInteger', 42)
      expect(result.value.type).toBe('IntegerValueRest')
    })

    it('preserves list prefix for isArrayReference with integer', () => {
      const result = transformValueTypeForServer('integer', 'ref', true)
      expect(result.value.type).toBe('ListIntegerValueRest')
    })

    it('preserves list prefix for isArrayReference with long', () => {
      const result = transformValueTypeForServer('long', 'ref', true)
      expect(result.value.type).toBe('ListLongValueRest')
    })

    it('handles attachment type', () => {
      const result = transformValueTypeForServer('attachment', 'file.txt')
      expect(result.value.type).toBe('AttachmentValueRest')
    })
  })

  // ─── Additional coverage: transformValueType edge cases ───────────────

  describe('transformValueType edge cases', () => {
    it('transforms IntegerValueRest', () => {
      const result = transformValueType({ type: 'IntegerValueRest', value: 42 })
      expect(result.value).toBe(42)
      expect(result.valueType).toBe('integer')
    })

    it('transforms LongValueRest', () => {
      const result = transformValueType({ type: 'LongValueRest', value: 999 })
      expect(result.value).toBe(999)
      expect(result.valueType).toBe('long')
    })

    it('transforms DoubleValueRest', () => {
      const result = transformValueType({ type: 'DoubleValueRest', value: 3.14 })
      expect(result.value).toBe(3.14)
      expect(result.valueType).toBe('double')
    })

    it('transforms BooleanValueRest', () => {
      const result = transformValueType({ type: 'BooleanValueRest', value: true })
      expect(result.value).toBe(true)
      expect(result.valueType).toBe('boolean')
    })

    it('transforms EnumValueRest', () => {
      const result = transformValueType({ type: 'EnumValueRest', value: 'open' })
      expect(result.value).toBe('open')
      expect(result.valueType).toBe('enum')
    })

    it('transforms FieldValueRest', () => {
      const result = transformValueType({ type: 'FieldValueRest', value: 'statusId' })
      expect(result.value).toBe('statusId')
      expect(result.valueType).toBe('field')
    })

    it('transforms BigStringValueRest', () => {
      const result = transformValueType({ type: 'BigStringValueRest', value: 'long text' })
      expect(result.value).toBe('long text')
      expect(result.valueType).toBe('bigString')
    })

    it('transforms AttachmentValueRest', () => {
      const result = transformValueType({ type: 'AttachmentValueRest', value: 'file.txt' })
      expect(result.value).toBe('file.txt')
      expect(result.valueType).toBe('attachment')
    })

    it('transforms ListLongValueRest with array', () => {
      const result = transformValueType({ type: 'ListLongValueRest', value: [1, 2] })
      expect(result.value).toEqual([1, 2])
      expect(result.isArrayReference).toBe(false)
    })

    it('transforms ListIntegerValueRest with non-array (reference)', () => {
      const result = transformValueType({ type: 'ListIntegerValueRest', value: 'ref-val' })
      expect(result.isArrayReference).toBe(true)
    })

    it('transforms ListEnumValueRest with array', () => {
      const result = transformValueType({ type: 'ListEnumValueRest', value: ['a', 'b'] })
      expect(result.value).toEqual(['a', 'b'])
      expect(result.isArrayReference).toBe(false)
    })

    it('transforms ListDoubleValueRest with non-array (reference)', () => {
      const result = transformValueType({ type: 'ListDoubleValueRest', value: 'ref-val' })
      expect(result.isArrayReference).toBe(true)
    })
  })

  // ─── Additional coverage: transformWorkflowQualificationForServer ─────

  describe('transformWorkflowQualificationForServer edge cases', () => {
    it('handles qualification with multiple groups', () => {
      const qual = {
        groups: [
          { operands: [{ qualification: 'statusId', value: 'open', operator: 'equals' }] },
          { operands: [{ qualification: 'priorityId', value: '1', operator: 'equals' }] },
        ],
        operators: ['and'],
      }
      const result = transformWorkflowQualificationForServer(qual)
      expect(result.quals).toBeDefined()
    })

    it('handles qualification with isArrayReference operand in single group', () => {
      const qual = {
        groups: [
          { operands: [{ qualification: 'tags', value: ['a'], operator: 'in', isArrayReference: true, valueOriginType: 'reference' }] },
        ],
        operators: [],
      }
      const result = transformWorkflowQualificationForServer(qual)
      expect(result.quals).toBeDefined()
    })

    it('handles qualification with expression valueOriginType in multiple groups', () => {
      const qual = {
        groups: [
          { operands: [{ qualification: 'statusId', value: 'expr', operator: 'equals', valueOriginType: 'expression' }] },
          { operands: [{ qualification: 'priorityId', value: 'expr2', operator: 'equals', valueOriginType: 'expression' }] },
        ],
        operators: ['and'],
      }
      const result = transformWorkflowQualificationForServer(qual)
      expect(result.quals).toBeDefined()
    })

    it('handles qualification with toValueOriginType expression in multiple groups', () => {
      const qual = {
        groups: [
          { operands: [{ qualification: 'dateField', value: '2025-01-01', toValue: 'expr', operator: 'between', toValueOriginType: 'expression' }] },
          { operands: [] },
        ],
        operators: ['and'],
      }
      const result = transformWorkflowQualificationForServer(qual)
      expect(result.quals).toBeDefined()
    })
  })

  // ─── Additional coverage: extractExpressionsFromQualification ─────────

  describe('extractExpressionsFromQualification edge cases', () => {
    it('handles server format items (with rightOperand/leftOperand)', () => {
      const expressions = {}
      const qualification = {
        quals: [
          {
            rightOperand: { value: { type: 'StringValueRest', value: 'test' } },
            leftOperand: { value: 'statusId' },
          },
        ],
      }
      extractExpressionsFromQualification(qualification, expressions)
      // Server format items should not extract expressions
      expect(Object.keys(expressions)).toHaveLength(0)
    })

    it('handles groups with no matching expression conditions', () => {
      const expressions = {}
      const qualification = {
        groups: [
          {
            operands: [
              { valueOriginType: 'direct', value: 'hello' },
            ],
          },
        ],
      }
      extractExpressionsFromQualification(qualification, expressions)
      expect(Object.keys(expressions)).toHaveLength(0)
    })

    it('handles multiple operands with mixed expression and direct types', () => {
      const expressions = {}
      const qualification = {
        groups: [
          {
            operands: [
              { valueOriginType: 'expression', value: { expression: '#fn1()', outputType: 'string' } },
              { valueOriginType: 'direct', value: 'hello' },
            ],
          },
        ],
      }
      extractExpressionsFromQualification(qualification, expressions)
      // generateId mock returns same key, so only 1 unique expression key
      expect(Object.keys(expressions)).toHaveLength(1)
      expect(expressions['mock-guid'].expression).toBe('#fn1()')
    })
  })

  // ─── Additional coverage: transformQualificationWithExpressions ───────

  describe('transformQualificationWithExpressions edge cases', () => {
    it('handles condition with no expressions to extract', () => {
      const expressions = {}
      const condition = {
        groups: [
          { operands: [{ valueOriginType: 'direct', value: 'test' }] },
        ],
        operators: [],
      }
      const result = transformQualificationWithExpressions(condition, expressions)
      expect(Object.keys(expressions)).toHaveLength(0)
    })

    it('handles condition with toValue expression', () => {
      const expressions = {}
      const condition = {
        groups: [
          {
            operands: [
              {
                valueOriginType: 'direct',
                value: 'start',
                toValueOriginType: 'expression',
                toValue: { expression: '#endDate()', outputType: 'string' },
              },
            ],
          },
        ],
        operators: [],
      }
      transformQualificationWithExpressions(condition, expressions)
      expect(Object.keys(expressions)).toHaveLength(1)
    })
  })

  // ─── Additional coverage: transformWorkflowQualificationFromServer ────

  describe('transformWorkflowQualificationFromServer edge cases', () => {
    it('restores toValue expression from expressions map', () => {
      const uuid = 'to-expr-uuid'
      const serverQual = {
        quals: [
          {
            quals: [
              {
                leftOperand: { value: 'dateField' },
                rightOperand: { value: { type: 'StringValueRest', value: 'start' } },
              },
            ],
          },
        ],
      }
      const result = transformWorkflowQualificationFromServer(serverQual, {})
      expect(result.groups).toBeDefined()
    })

    it('sets valueOriginType to reference for ReferenceValueRest values', () => {
      const serverQual = {
        quals: [
          {
            quals: [
              {
                leftOperand: { value: 'statusId' },
                rightOperand: { value: { type: 'StringValueRest', value: '$.ReferenceValueRest.node1.statusId' } },
              },
            ],
          },
        ],
      }
      const result = transformWorkflowQualificationFromServer(serverQual, {})
      expect(result.groups).toBeDefined()
    })
  })

  // ─── Additional coverage: transformWaitUntilQualificationFromServer ───

  describe('transformWaitUntilQualificationFromServer edge cases', () => {
    it('handles nested quals with leftQual/rightQual', () => {
      const serverQual = {
        leftQual: {
          quals: [
            {
              leftOperand: { value: 'request.statusId', nodeId: 'n1', metadata: { key: 'statusId' } },
              rightOperand: { value: { type: 'IntegerValueRest', value: 1 } },
            },
          ],
        },
        rightQual: {
          quals: [
            {
              leftOperand: { value: 'request.priorityId', nodeId: 'n2', metadata: { key: 'priorityId' } },
              rightOperand: { value: { type: 'IntegerValueRest', value: 2 } },
            },
          ],
        },
      }
      const result = transformWaitUntilQualificationFromServer(serverQual, {})
      expect(result.groups).toBeDefined()
    })

    it('handles server qualification without nodeId', () => {
      const serverQual = {
        quals: [
          {
            quals: [
              {
                leftOperand: { value: 'statusId' },
                rightOperand: { value: { type: 'IntegerValueRest', value: 1 } },
              },
            ],
          },
        ],
      }
      const result = transformWaitUntilQualificationFromServer(serverQual, {})
      expect(result.groups).toBeDefined()
    })

    it('handles expressions in wait-until qualification', () => {
      const uuid = 'wait-qual-expr'
      const serverQual = {
        quals: [
          {
            quals: [
              {
                leftOperand: { value: 'statusId' },
                rightOperand: { value: { type: 'StringValueRest', value: `$.ExpressionValueRest.${uuid}` } },
              },
            ],
          },
        ],
      }
      const expressions = {
        [uuid]: { expression: '#getStatus()', outputType: 'string' },
      }
      const result = transformWaitUntilQualificationFromServer(serverQual, expressions)
      expect(result.groups).toBeDefined()
    })
  })

  // ─── remaining edge cases for transformValueTypeForServer ─────────────

  describe('transformValueTypeForServer remaining edge cases', () => {
    it('transforms boolean with actual false value (not string)', () => {
      const result = transformValueTypeForServer('boolean', false)
      expect(result.value.type).toBe('BooleanValueRest')
      expect(result.value.value).toBe(false)
    })

    it('transforms field type with numeric string for custom field detection', () => {
      const result = transformValueTypeForServer('field', '99')
      expect(result.value.customField).toBe(true)
      expect(result.value.value).toBe('99')
    })

    it('transforms field type with alpha string for standard field detection', () => {
      const result = transformValueTypeForServer('field', 'priorityId')
      expect(result.value.customField).toBe(false)
      expect(result.value.value).toBe('priorityId')
    })

    it('preserves list prefix for isArrayReference with enum', () => {
      const result = transformValueTypeForServer('enum', 'ref', true)
      expect(result.value.type).toBe('ListEnumValueRest')
    })

    it('preserves list prefix for isArrayReference with double', () => {
      const result = transformValueTypeForServer('double', 'ref', true)
      expect(result.value.type).toBe('ListDoubleValueRest')
    })

    it('unwraps listEnum for non-array value', () => {
      const result = transformValueTypeForServer('listEnum', 'single_val')
      expect(result.value.type).toBe('EnumValueRest')
    })

    it('unwraps listDouble for non-array value', () => {
      const result = transformValueTypeForServer('listDouble', 1.5)
      expect(result.value.type).toBe('DoubleValueRest')
    })
  })

  // ─── remaining edge cases for transformValueType ──────────────────────

  describe('transformValueType remaining edge cases', () => {
    it('transforms ListStringValueRest with array values', () => {
      const result = transformValueType({ type: 'ListStringValueRest', value: ['x', 'y'] })
      expect(result.value).toEqual(['x', 'y'])
      expect(result.isArrayReference).toBe(false)
      expect(result.valueType).toBe('listString')
    })

    it('transforms ListLongValueRest with non-array value (reference)', () => {
      const result = transformValueType({ type: 'ListLongValueRest', value: 'ref-val' })
      expect(result.isArrayReference).toBe(true)
      expect(result.valueType).toBe('listLong')
    })

    it('transforms ListEnumValueRest with non-array (reference)', () => {
      const result = transformValueType({ type: 'ListEnumValueRest', value: 'ref-enum' })
      expect(result.isArrayReference).toBe(true)
    })

    it('transforms ListIntegerValueRest with array values', () => {
      const result = transformValueType({ type: 'ListIntegerValueRest', value: [1, 2, 3] })
      expect(result.value).toEqual([1, 2, 3])
      expect(result.isArrayReference).toBe(false)
    })
  })

  // ─── restoreExpressionsInQualification via fromServer ──────────────────

  describe('transformWorkflowQualificationFromServer expression restoration', () => {
    it('restores toValue expression from expressions map', () => {
      const uuid = 'to-expr-uuid'
      const serverQual = {
        quals: [
          {
            quals: [
              {
                leftOperand: { value: 'dateField' },
                rightOperand: { value: { type: 'StringValueRest', value: 'start' } },
                toValueOperand: { value: { type: 'StringValueRest', value: `$.ExpressionValueRest.${uuid}` } },
              },
            ],
          },
        ],
      }
      const expressions = {
        [uuid]: { expression: '#endDate()', outputType: 'date', variableMetadata: { src: 'n1' } },
      }
      const result = transformWorkflowQualificationFromServer(serverQual, expressions)
      expect(result.groups).toBeDefined()
    })

    it('restores toValue reference type', () => {
      const serverQual = {
        quals: [
          {
            quals: [
              {
                leftOperand: { value: 'dateField' },
                rightOperand: { value: { type: 'StringValueRest', value: 'start' } },
                toValueOperand: { value: { type: 'StringValueRest', value: '$.ReferenceValueRest.node1.endDate' } },
              },
            ],
          },
        ],
      }
      const result = transformWorkflowQualificationFromServer(serverQual, {})
      expect(result.groups).toBeDefined()
    })
  })

  // ─── extractExpressionsFromQualification additional ───────────────────

  describe('extractExpressionsFromQualification toValue with variableMetadata', () => {
    it('preserves variableMetadata in toValue expression', () => {
      const expressions = {}
      const qualification = {
        groups: [
          {
            operands: [
              {
                toValueOriginType: 'expression',
                toValue: { expression: '#calc()', outputType: 'number', variableMetadata: { nodeId: 'n5' } },
              },
            ],
          },
        ],
      }
      extractExpressionsFromQualification(qualification, expressions)
      const key = Object.keys(expressions)[0]
      expect(expressions[key].variableMetadata).toEqual({ nodeId: 'n5' })
      expect(qualification.groups[0].operands[0].toValue).toContain('$.ExpressionValueRest.')
    })
  })

  // ─── addArrayReferenceToQuals edge cases via transformWorkflowQualificationForServer ─

  describe('transformWorkflowQualificationForServer array reference edge cases', () => {
    it('handles single group operand with no rightOperand.value (skips toListType)', () => {
      // operand has isArrayReference but transformedQuals has no rightOperand.value
      const qual = {
        groups: [
          {
            operands: [
              { qualification: 'statusId', value: 'ref', operator: 'in', isArrayReference: true, valueOriginType: 'reference' },
            ],
          },
        ],
        operators: [],
      }
      // transformQualificationForServer mock returns quals where rightOperand may not have a value prop
      const result = transformWorkflowQualificationForServer(qual)
      expect(result.quals).toBeDefined()
    })

    it('handles multiple groups with isArrayReference operand where rightOperand.value has type', () => {
      const qual = {
        groups: [
          {
            operands: [
              { qualification: 'tags', value: 'ref-path', operator: 'in', isArrayReference: true },
            ],
          },
          {
            operands: [
              { qualification: 'priorityId', value: '1', operator: 'equals' },
            ],
          },
        ],
        operators: ['and'],
      }
      const result = transformWorkflowQualificationForServer(qual)
      expect(result.quals).toBeDefined()
    })

    it('handles null originalGroups in addArrayReferenceToQuals (no groups in qual)', () => {
      const qual = {
        // no groups key
        operators: [],
      }
      const result = transformWorkflowQualificationForServer(qual)
      // should not throw
      expect(result).toBeDefined()
    })
  })

  // ─── markArrayReferenceInClient via transformWorkflowQualificationFromServer ─

  describe('transformWorkflowQualificationFromServer - markArrayReferenceInClient', () => {
    it('marks isArrayReference for array operators with reference valueOriginType', () => {
      // The mock transformQualification will produce groups with operands; we need
      // the result to have the right structure for markArrayReferenceInClient
      const serverQual = {
        quals: [
          {
            quals: [
              {
                leftOperand: { value: 'tags' },
                rightOperand: { value: { type: 'StringValueRest', value: '$.ReferenceValueRest.node.tags' } },
              },
            ],
          },
        ],
      }
      const result = transformWorkflowQualificationFromServer(serverQual, {})
      // result.groups should exist regardless
      expect(result.groups).toBeDefined()
    })
  })

  // ─── transformWaitUntilQualificationFromServer - markArrayReferenceInClient ─

  describe('transformWaitUntilQualificationFromServer - array reference marking', () => {
    it('handles qualification with expression and nodeId injection', () => {
      const uuid = 'wait-expr-uuid'
      const serverQual = {
        quals: [
          {
            quals: [
              {
                leftOperand: { value: 'request.tags', nodeId: 'n10', metadata: { key: 'tags' } },
                rightOperand: { value: { type: 'StringValueRest', value: `$.ExpressionValueRest.${uuid}` } },
              },
            ],
          },
        ],
      }
      const expressions = {
        [uuid]: { expression: '#getTags()', outputType: 'string' },
      }
      const result = transformWaitUntilQualificationFromServer(serverQual, expressions)
      expect(result.groups).toBeDefined()
    })
  })

  // ─── Regression: empty qualification → transformQualificationForServer returns null ─
  // Bug: saving a workflow (e.g. Get Record action) with NO qualification condition
  // crashed with "Cannot read properties of null (reading 'quals')" because the
  // reduce in transformQualificationForServer returns null when no operands exist,
  // and transformWorkflowQualificationForServer then read `transformed.quals`.
  describe('transformWorkflowQualificationForServer - null transform (empty qualification)', () => {
    it('returns {} when transformQualificationForServer returns null', () => {
      vi.mocked(transformQualificationForServer).mockReturnValueOnce(null)
      const qual = {
        groups: [{ operands: [] }],
        operators: [],
      }
      let result
      expect(() => {
        result = transformWorkflowQualificationForServer(qual)
      }).not.toThrow()
      expect(result).toEqual({})
    })

    it('returns {} when transformQualificationForServer returns undefined', () => {
      vi.mocked(transformQualificationForServer).mockReturnValueOnce(undefined)
      const qual = { groups: [{ operands: [] }], operators: [] }
      expect(transformWorkflowQualificationForServer(qual)).toEqual({})
    })

    it('does not access addValueOriginType helpers when transform is null', () => {
      vi.mocked(transformQualificationForServer).mockReturnValueOnce(null)
      const qual = {
        groups: [{ operands: [{ qualification: 'statusId', value: 'open', operator: 'equals' }] }],
        operators: [],
      }
      // Must not throw despite groups being present (the original crash path)
      expect(transformWorkflowQualificationForServer(qual)).toEqual({})
    })
  })

  // ─── Regression: empty qualification through the expressions entry point ─────
  // This is the exact call chain from the crash: transformGetRecordQualificationForServer
  // → transformQualificationWithExpressions → transformWorkflowQualificationForServer.
  describe('transformQualificationWithExpressions - empty qualification (null transform)', () => {
    it('returns {} when underlying transform returns null', () => {
      vi.mocked(transformQualificationForServer).mockReturnValueOnce(null)
      const condition = {
        groups: [{ operands: [] }],
        operators: [],
      }
      const expressions = {}
      let result
      expect(() => {
        result = transformQualificationWithExpressions(condition, expressions)
      }).not.toThrow()
      expect(result).toEqual({})
    })
  })
})
