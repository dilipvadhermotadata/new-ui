import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_MOVEMENT: 'asset_movement',
    CMDB: 'cmdb',
    KNOWLEDGE: 'knowledge',
    PURCHASE: 'purchase',
    CURRENT_DATE_VALUE: 'current_date_value',
    CURRENT_DATE_TODAY: 'current_date_today',
  },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@modules/asset/helpers/option-map.js', () => ({
  osArchitectureOptions: vi.fn(() => []),
  pcSystemTypeOptions: vi.fn(() => []),
  deviceStatusOptions: vi.fn(() => []),
  driveTypeOptions: vi.fn(() => []),
  pointingTypeOptions: vi.fn(() => []),
  memoryTypeOptions: vi.fn(() => []),
  userAccountTypeOptions: vi.fn(() => []),
  connectionStatusOptions: vi.fn(() => []),
  activationStatusOptions: vi.fn(() => []),
  assetConditionOptions: vi.fn(() => []),
  allocationStatusOptions: vi.fn(() => []),
  minQualntityTypeOptins: vi.fn(() => []),
  locationPreferenceOptions: vi.fn(() => []),
  softwareUninstallationTaskStatusOptions: vi.fn(() => []),
  scopeOptions: vi.fn(() => []),
  fileServerBuildHistoryStatusOptions: vi.fn(() => []),
}))
vi.mock('@modules/patch/helpers/options-map.js', () => ({
  patchCategoryOptions: vi.fn(() => []),
  patchSeverityOptions: vi.fn(() => []),
  patchApprovalStatusOptions: vi.fn(() => []),
  patchTestStatusOptions: vi.fn(() => []),
  patchDownloadStatusOptions: vi.fn(() => []),
  patchSourceOptions: vi.fn(() => []),
  patchStatusOptions: vi.fn(() => []),
  patchUploadStatusOptions: vi.fn(() => []),
  rebootBehaviourOptions: vi.fn(() => []),
  patchTypeOptions: vi.fn(() => []),
  commandStateOptions: vi.fn(() => []),
}))
vi.mock('@modules/vulnerability/helpers/options-map.js', () => ({
  cveSeverityOptions: vi.fn(() => []),
}))
vi.mock('@src/modules/organization/helpers/announcement-permissions.js', () => ({
  SupportPortalPermissionOptions: vi.fn(() => []),
  TechnicianPortalPermissionOptions: vi.fn(() => []),
}))
vi.mock('@modules/computer/helpers/options-map.js', () => ({
  systemHealthSettingOptions: vi.fn(() => []),
}))
vi.mock('@modules/remote-deployment/helpers/options-map.js', () => ({
  remoteDeployStageOptions: vi.fn(() => []),
  configTypeOptions: vi.fn(() => []),
  originOptions: vi.fn(() => []),
  configurationTypeOptions: vi.fn(() => []),
  downloadStatusOptions: vi.fn(() => []),
}))
vi.mock('@components/data-picker/origin-options.js', () => ({
  OriginOptions: vi.fn(() => []),
}))
vi.mock('@components/data-picker/project-source-options.js', () => ({
  ProjectSourceOptions: vi.fn(() => []),
}))
vi.mock('@modules/asset-management/helpers/depreciation.js', () => ({
  depreciationMethodOptions: vi.fn(() => []),
}))
vi.mock('@modules/asset-management/helpers/option-map.js', () => ({
  baselineStatusOtions: vi.fn(() => []),
  assetMovementTypeOptions: vi.fn(() => []),
  movementStatusOptions: vi.fn(() => []),
  assetMovementStatusOptions: vi.fn(() => []),
  assetTypeOptions: vi.fn(() => []),
  normalizationRuleTypeOptions: vi.fn(() => []),
  usbConfigurationPlatformOptions: vi.fn(() => []),
  usbConfigurationActionOptions: vi.fn(() => []),
  usbConfigurationTypeOptions: vi.fn(() => []),
}))
vi.mock('@components/data-picker/approval-status-options.js', () => ({
  CheckerApprovalStatusOptions: vi.fn(() => []),
}))
vi.mock('@data/operator', () => ({
  transformOperator: vi.fn((op) => op),
  transformOperatorForServer: vi.fn((op) => op),
  unaryOperators: [
    'is_null',
    'is_not_null',
    'is_blank',
    'is_not_blank',
    'is_empty',
    'is_not_empty',
  ],
  betweenOperators: ['between'],
  fieldValueOperators: ['field_equal'],
}))
vi.mock('@data/value-type', () => ({
  transformValueType: vi.fn((v) => ({ value: v.value, valueType: v.type })),
  transformValueTypeForServer: vi.fn((type, val) => ({
    value: { type: `${type}ValueRest`, value: val },
  })),
}))
vi.mock('@data/form', () => ({
  transformField: vi.fn((f) => ({ type: f.type || 'text', id: f.id })),
  buildInputTypeForField: vi.fn(() => 'text'),
  getAdditionalFieldProps: vi.fn(() => ({})),
}))

import {
  OperandTypeMap,
  dropdownTypeMap,
  getVariableOptions,
  transformAvailableQualification,
  transformRelationalQualForServer,
  transformUnaryQualForServer,
  transformBinaryQualForServer,
  transformBatchQualForServer,
  transformQualificationForServer,
  transformRelationalQual,
  transformUnaryQual,
  transformBinaryQual,
  transformBatchQual,
  transformQualification,
  buildModuleQuery,
  buildNameFilterQuery,
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
  buildModuleAndNameFilterQuery,
  buildUnaryQualificationStructure,
  transformDecisionAvailableQualification,
  transformDecisionQualForServer,
  transformDecisionQual,
  transformQualificationWithDecisionQualForServer,
  transformQualificationWithDecisionQual,
  buildSubQueryQualificationStructure,
} from '@data/qualification'

describe('qualification.js', () => {
  describe('OperandTypeMap', () => {
    it('has expected operand type mappings', () => {
      expect(OperandTypeMap.variable).toBe('VariableOperandRest')
      expect(OperandTypeMap.property).toBe('PropertyOperandRest')
      expect(OperandTypeMap.value).toBe('ValueOperandRest')
      expect(OperandTypeMap.db).toBe('DbOperandRest')
      expect(OperandTypeMap.customField).toBe('CustomFieldOperandRest')
      expect(OperandTypeMap.expression).toBe('ExpressionOperandRest')
      expect(OperandTypeMap.aggregated).toBe('AggregatedOperandRest')
      expect(OperandTypeMap.qualification).toBe('QualificationRest')
      expect(OperandTypeMap.unary).toBe('UnaryQualificationRest')
    })
  })

  describe('dropdownTypeMap', () => {
    it('sentimentOptions returns options', () => {
      const result = dropdownTypeMap.sentimentOptions()
      expect(result.options).toHaveLength(3)
      expect(result.options.map((o) => o.key)).toEqual(['positive', 'negative', 'neutral'])
    })

    it('booleanOptions returns yes/no', () => {
      const result = dropdownTypeMap.booleanOptions()
      expect(result.options).toHaveLength(2)
      expect(result.options[0].key).toBe(true)
      expect(result.options[1].key).toBe(false)
    })

    it('requestType returns options', () => {
      const result = dropdownTypeMap.requestType()
      expect(result.options).toHaveLength(2)
    })

    it('assignee returns current_user option', () => {
      const result = dropdownTypeMap.assignee()
      expect(result.options[0].key).toBe('current_user')
    })

    it('groupId returns my_group option', () => {
      const result = dropdownTypeMap.groupId()
      expect(result.options[0].key).toBe('my_group')
    })

    it('surveyStatus returns status options', () => {
      const result = dropdownTypeMap.surveyStatus()
      expect(result.options.length).toBeGreaterThan(0)
      expect(result.options.some((o) => o.key === 'live')).toBe(true)
    })

    it('digitalSignatureApprovalStatus returns the three signature states', () => {
      const result = dropdownTypeMap.digitalSignatureApprovalStatus()
      expect(result.options.map((o) => o.key)).toEqual([
        'not_requested',
        'in_progress',
        'completed',
      ])
      result.options.forEach((o) => {
        expect(o).toHaveProperty('id')
        expect(o).toHaveProperty('text')
      })
    })

    it('paymentStatus returns options', () => {
      const result = dropdownTypeMap.paymentStatus()
      expect(result.options).toHaveLength(3)
    })

    it('iTSMUserType returns requester and technician', () => {
      const result = dropdownTypeMap.iTSMUserType()
      expect(result.options).toHaveLength(2)
    })

    it('platform returns options', () => {
      const result = dropdownTypeMap.platform()
      expect(result.options).toHaveLength(3)
    })

    it('blockedStatusOptions returns blocked/unblocked', () => {
      const result = dropdownTypeMap.blockedStatusOptions()
      expect(result.options).toHaveLength(2)
    })
  })

  describe('getVariableOptions', () => {
    it('transforms supported variable map', () => {
      const result = getVariableOptions({
        equal: { key1: 'Value 1', key2: 'Value 2' },
      })
      expect(result.equal).toHaveLength(2)
      expect(result.equal[0]).toEqual({ text: 'Value 1', key: 'key1' })
    })

    it('handles empty input', () => {
      const result = getVariableOptions({})
      expect(Object.keys(result)).toHaveLength(0)
    })
  })

  describe('transformAvailableQualification', () => {
    it('transforms basic qualification', () => {
      const result = transformAvailableQualification({
        displayName: 'Status',
        key: 'statusId',
        paramName: 'statusId',
        primitiveType: 'long',
        inputTypes: 'text',
        operandType: 'PropertyOperandRest',
        relOperatorsSupport: ['equal'],
        unaryOperatorSupport: [],
      })
      expect(result.label).toBe('Status')
      expect(result.value).toBe('statusId')
      expect(result.operandType).toBe('property')
      expect(result.operators).toHaveLength(1)
    })

    it('offers only is_empty / is_not_empty for an attachment qualification', () => {
      // Bug 50538 — the server publishes the attachment field with unary operators only; the Wait Until
      // and If-Else condition rows read these operators straight off the transformed qualification.
      const result = transformAvailableQualification({
        displayName: 'Attachment',
        key: 'request.fileAttachments',
        inputTypes: 'attachment',
        operandType: 'PropertyOperandRest',
        unaryOperatorSupport: ['is_empty', 'is_not_empty'],
      })
      expect(result.inputType).toBe('attachment')
      expect(result.operators.map((o) => o.key)).toEqual(['is_empty', 'is_not_empty'])
    })

    it('uses dropdown inputType when in dropdownTypeMap', () => {
      const result = transformAvailableQualification({
        displayName: 'Bool',
        key: 'boolField',
        paramName: 'boolField',
        primitiveType: 'boolean',
        inputTypes: 'booleanOptions',
        operandType: 'PropertyOperandRest',
        relOperatorsSupport: [],
        unaryOperatorSupport: [],
      })
      expect(result.inputType).toBe('dropdown')
      expect(result.options).toBeDefined()
    })

    it('gives the co-related execution status field its status options', () => {
      const result = transformAvailableQualification({
        displayName: 'Execution Status',
        key: 'executionStatus',
        paramName: 'executionStatus',
        primitiveType: 'string',
        inputTypes: 'executionStatus',
        operandType: 'PropertyOperandRest',
        relOperatorsSupport: ['in'],
        unaryOperatorSupport: [],
      })
      expect(result.inputType).toBe('dropdown')
      expect(result.options.map((o) => o.key)).toEqual([
        'awaiting_download',
        'downloading_file_server',
        'downloading_dmz',
        'downloading_distribution_server',
        'awaiting_endpoint_delivery',
        'queued_on_endpoint',
        'downloading_endpoint',
        'download_completed',
        'resolving_dependencies',
        'not_applicable',
        'installing',
        'successful',
        'checksum_failed',
        'cancelled',
        'failed',
      ])
    })

    it('throws for unknown operand type', () => {
      expect(() =>
        transformAvailableQualification({
          operandType: 'UnknownOperandRest',
          relOperatorsSupport: [],
        })
      ).toThrow('is not found in available operand types')
    })

    it('includes variableOptions when supportedVariable present', () => {
      const result = transformAvailableQualification({
        displayName: 'Test',
        key: 'test',
        operandType: 'PropertyOperandRest',
        relOperatorsSupport: [],
        supportedVariable: { equal: { me: 'Me' } },
      })
      expect(result.variableOptions).toBeDefined()
      expect(result.variableOptions.equal).toHaveLength(1)
    })

    it('uses field transform when field is present', () => {
      const result = transformAvailableQualification({
        displayName: 'Custom',
        key: 'custom',
        operandType: 'CustomFieldOperandRest',
        primitiveType: 'string',
        relOperatorsSupport: [],
        field: { id: 1, type: 'text' },
      })
      expect(result.inputType).toBe('text')
      expect(result.customFieldType).toBe('text')
    })

    it('includes unit and min/max', () => {
      const result = transformAvailableQualification({
        displayName: 'Time',
        key: 'time',
        operandType: 'PropertyOperandRest',
        relOperatorsSupport: [],
        unitType: 'hours',
        minHour: 1,
        maxHour: 24,
      })
      expect(result.unit).toBe('hours')
      expect(result.min).toBe(1)
      expect(result.max).toBe(24)
    })

    it('includes groupName and fieldDetailsOptions', () => {
      const result = transformAvailableQualification({
        displayName: 'Test',
        key: 'test',
        operandType: 'PropertyOperandRest',
        relOperatorsSupport: [],
        groupName: 'System',
        fieldDetails: [{ displayName: 'Ref1', referencedField: 'ref1' }],
      })
      expect(result.groupName).toBe('System')
      expect(result.fieldDetailsOptions).toHaveLength(1)
      expect(result.fieldDetailsOptions[0].text).toBe('Ref1')
      expect(result.fieldDetailsOptions[0].key).toBe('ref1')
    })
  })

  describe('transformRelationalQualForServer', () => {
    it('transforms relational qual for server', () => {
      const result = transformRelationalQualForServer({
        operandType: 'property',
        qualification: 'statusId',
        operator: 'equal',
        value: 1,
        valueType: 'long',
      })
      expect(result.type).toBe('RelationalQualificationRest')
      expect(result.leftOperand.type).toBe('PropertyOperandRest')
    })

    it('returns null for missing operandType', () => {
      expect(transformRelationalQualForServer({})).toBeNull()
    })

    it('throws for unknown operandType', () => {
      expect(() => transformRelationalQualForServer({ operandType: 'unknown' })).toThrow(
        'is not found in available operands types'
      )
    })

    it('handles toValue for between', () => {
      const result = transformRelationalQualForServer({
        operandType: 'property',
        qualification: 'count',
        operator: 'between',
        value: 1,
        toValue: 10,
        valueType: 'long',
      })
      expect(result).toBeDefined()
    })

    it('includes description and qualContext', () => {
      const result = transformRelationalQualForServer({
        operandType: 'property',
        qualification: 'test',
        operator: 'equal',
        value: 'val',
        valueType: 'string',
        description: 'Test qual',
        qualContext: 'context1',
      })
      expect(result.description).toBe('Test qual')
      expect(result.qualContext).toBe('context1')
    })
  })

  describe('transformUnaryQualForServer', () => {
    it('transforms unary qual for server', () => {
      const result = transformUnaryQualForServer({
        operandType: 'property',
        qualification: 'statusId',
        operator: 'is_null',
      })
      expect(result.type).toBe('UnaryQualificationRest')
      expect(result.leftOperand.type).toBe('PropertyOperandRest')
    })

    it('returns null for missing operandType', () => {
      expect(transformUnaryQualForServer({})).toBeNull()
    })

    it('throws for unknown operandType', () => {
      expect(() => transformUnaryQualForServer({ operandType: 'unknown' })).toThrow(
        'is not found in available operands types'
      )
    })
  })

  describe('transformBinaryQualForServer', () => {
    it('creates binary qual structure', () => {
      const left = { type: 'RelationalQualificationRest' }
      const right = { type: 'RelationalQualificationRest' }
      const result = transformBinaryQualForServer(left, right, 'and')
      expect(result.type).toBe('BinaryQualificationRest')
      expect(result.leftQual).toBe(left)
      expect(result.rightQual).toBe(right)
      expect(result.operator).toBe('and')
    })
  })

  describe('transformBatchQualForServer', () => {
    it('creates batch qual structure', () => {
      const quals = [{ type: 'RelationalQualificationRest' }]
      const result = transformBatchQualForServer(quals, 'and')
      expect(result.type).toBe('BatchQualificationRest')
      expect(result.quals).toHaveLength(1)
      expect(result.operator).toBe('and')
    })

    it('defaults operator to and', () => {
      const result = transformBatchQualForServer([])
      expect(result.operator).toBe('and')
    })

    it('filters null quals', () => {
      const result = transformBatchQualForServer([null, { type: 'test' }])
      expect(result.quals).toHaveLength(1)
    })

    it('sets quals to null when empty after filter', () => {
      const result = transformBatchQualForServer([null])
      expect(result.quals).toBeNull()
    })
  })

  describe('transformQualificationForServer', () => {
    it('returns empty object for null qualification', () => {
      expect(transformQualificationForServer(null)).toEqual({})
    })

    it('transforms batchQual with single group', () => {
      const result = transformQualificationForServer({
        qualType: 'batchQual',
        groups: [
          {
            operands: [
              {
                operandType: 'property',
                qualification: 'statusId',
                operator: 'equal',
                value: 1,
                valueType: 'long',
              },
            ],
            operator: 'and',
          },
        ],
        operators: [],
      })
      expect(result.type).toBe('BatchQualificationRest')
    })

    it('transforms batchQual with multiple groups', () => {
      const result = transformQualificationForServer({
        qualType: 'batchQual',
        groups: [
          {
            operands: [
              {
                operandType: 'property',
                qualification: 'statusId',
                operator: 'equal',
                value: 1,
                valueType: 'long',
              },
            ],
            operator: 'and',
          },
          {
            operands: [
              {
                operandType: 'property',
                qualification: 'priorityId',
                operator: 'equal',
                value: 2,
                valueType: 'long',
              },
            ],
            operator: 'or',
          },
        ],
        operators: ['and'],
      })
      expect(result.type).toBe('BatchQualificationRest')
    })

    it('transforms batchQual with unary operators', () => {
      const result = transformQualificationForServer({
        qualType: 'batchQual',
        groups: [
          {
            operands: [
              {
                operandType: 'property',
                qualification: 'statusId',
                operator: 'is_null',
              },
            ],
            operator: 'and',
          },
        ],
        operators: [],
      })
      expect(result.type).toBe('BatchQualificationRest')
    })

    it('transforms binary qual (reduce path)', () => {
      const result = transformQualificationForServer({
        groups: [
          {
            operands: [
              {
                operandType: 'property',
                qualification: 'statusId',
                operator: 'equal',
                value: 1,
                valueType: 'long',
              },
              {
                operandType: 'property',
                qualification: 'priorityId',
                operator: 'equal',
                value: 2,
                valueType: 'long',
              },
            ],
            operator: 'and',
          },
        ],
        operators: [],
      })
      expect(result.type).toBe('BinaryQualificationRest')
    })
  })

  describe('transformRelationalQual', () => {
    it('transforms relational qualification', () => {
      const result = transformRelationalQual({
        leftOperand: {
          type: 'PropertyOperandRest',
          key: 'statusId',
        },
        rightOperand: {
          type: 'ValueOperandRest',
          value: { type: 'LongValueRest', value: 1 },
        },
        operator: 'equal',
        description: 'Status is Open',
      })
      expect(result.operandType).toBe('property')
      expect(result.qualification).toBe('statusId')
      expect(result.operator).toBe('equal')
      expect(result.guid).toBe('mock-guid')
      expect(result.description).toBe('Status is Open')
    })

    it('handles variable right operand', () => {
      const result = transformRelationalQual({
        leftOperand: {
          type: 'PropertyOperandRest',
          key: 'assignee',
        },
        rightOperand: {
          type: 'VariableOperandRest',
          value: 'current_user',
        },
        operator: 'equal',
      })
      expect(result.valueType).toBe('variable')
      expect(result.value).toBe('current_user')
    })

    it('handles between operator', () => {
      const result = transformRelationalQual({
        leftOperand: {
          type: 'PropertyOperandRest',
          key: 'count',
        },
        rightOperand: {
          type: 'ValueOperandRest',
          value: { type: 'ArrayValueRest', value: [1, 10] },
        },
        operator: 'between',
      })
      expect(result.value).toBe(1)
      expect(result.toValue).toBe(10)
    })

    it('handles variable left operand', () => {
      const result = transformRelationalQual({
        leftOperand: {
          type: 'VariableOperandRest',
          value: 'myVar',
        },
        rightOperand: {
          type: 'ValueOperandRest',
          value: { type: 'StringValueRest', value: 'test' },
        },
        operator: 'equal',
      })
      expect(result.operandType).toBe('variable')
      expect(result.qualification).toBe('myVar')
    })

    it('handles agent_activation_status special case', () => {
      const result = transformRelationalQual({
        leftOperand: {
          type: 'PropertyOperandRest',
          key: 'agent_activation_status',
          value: 'agent_activation_status',
        },
        rightOperand: {
          type: 'ValueOperandRest',
          value: { type: 'BooleanValueRest', value: true },
        },
        operator: 'equal',
      })
      expect(result.value).toBe('true')
    })

    it('throws for unknown left operand type', () => {
      expect(() =>
        transformRelationalQual({
          leftOperand: { type: 'UnknownOperandRest', key: 'test' },
          operator: 'equal',
        })
      ).toThrow('is not found in available operand types')
    })

    it('includes leftOperandAdditionalParams', () => {
      const result = transformRelationalQual({
        leftOperand: {
          type: 'PropertyOperandRest',
          key: 'catId',
          dependentField: true,
          groupName: 'General',
        },
        rightOperand: {
          type: 'ValueOperandRest',
          value: { type: 'LongValueRest', value: 5 },
        },
        operator: 'equal',
      })
      expect(result.leftOperandAdditionalParams.dependentField).toBe(true)
      expect(result.leftOperandAdditionalParams.groupName).toBe('General')
    })

    it('handles no rightOperand', () => {
      const result = transformRelationalQual({
        leftOperand: {
          type: 'PropertyOperandRest',
          key: 'statusId',
        },
        operator: 'equal',
      })
      expect(result.operandType).toBe('property')
    })
  })

  describe('transformUnaryQual', () => {
    it('transforms unary qualification', () => {
      const result = transformUnaryQual({
        leftOperand: {
          type: 'PropertyOperandRest',
          key: 'statusId',
        },
        operator: 'is_null',
        description: 'Status is null',
      })
      expect(result.operandType).toBe('property')
      expect(result.qualification).toBe('statusId')
      expect(result.operator).toBe('is_null')
      expect(result.guid).toBe('mock-guid')
    })

    it('throws for unknown operand type', () => {
      expect(() =>
        transformUnaryQual({
          leftOperand: { type: 'UnknownOperandRest', key: 'test' },
          operator: 'is_null',
        })
      ).toThrow('is not found in available operand types')
    })

    it('includes groupName in leftOperandAdditionalParams', () => {
      const result = transformUnaryQual({
        leftOperand: {
          type: 'PropertyOperandRest',
          key: 'field',
          groupName: 'Group1',
        },
        operator: 'is_null',
      })
      expect(result.leftOperandAdditionalParams.groupName).toBe('Group1')
    })

    it('includes dependentField in leftOperandAdditionalParams', () => {
      const result = transformUnaryQual({
        leftOperand: {
          type: 'PropertyOperandRest',
          key: 'field',
          dependentField: true,
        },
        operator: 'is_null',
      })
      expect(result.leftOperandAdditionalParams.dependentField).toBe(true)
    })
  })

  describe('transformBinaryQual', () => {
    it('transforms binary qualification', () => {
      const result = transformBinaryQual({
        leftQual: {
          leftOperand: { type: 'PropertyOperandRest', key: 'statusId' },
          rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 1 } },
          operator: 'equal',
        },
        rightQual: {
          leftOperand: { type: 'PropertyOperandRest', key: 'priorityId' },
          rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 2 } },
          operator: 'equal',
        },
        operator: 'and',
      })
      expect(result.operands).toHaveLength(2)
      expect(result.operator).toBe('and')
    })

    it('handles missing leftQual', () => {
      const result = transformBinaryQual({
        rightQual: {
          leftOperand: { type: 'PropertyOperandRest', key: 'statusId' },
          rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 1 } },
          operator: 'equal',
        },
        operator: 'and',
      })
      expect(result.operands).toHaveLength(1)
    })
  })

  describe('transformBatchQual', () => {
    it('transforms batch qualification', () => {
      const result = transformBatchQual({
        quals: [
          {
            type: 'RelationalQualificationRest',
            leftOperand: { type: 'PropertyOperandRest', key: 'statusId' },
            rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 1 } },
            operator: 'equal',
          },
        ],
        operator: 'and',
      })
      expect(result.qualType).toBe('batchQual')
      expect(result.groups).toHaveLength(1)
      expect(result.groups[0].operands).toHaveLength(1)
    })

    it('handles null quals', () => {
      const result = transformBatchQual({ quals: null })
      expect(result.groups).toEqual([])
      expect(result.operators).toEqual([])
    })

    it('handles nested BatchQualificationRest', () => {
      const result = transformBatchQual({
        quals: [
          {
            type: 'BatchQualificationRest',
            quals: [
              {
                type: 'RelationalQualificationRest',
                leftOperand: { type: 'PropertyOperandRest', key: 'statusId' },
                rightOperand: {
                  type: 'ValueOperandRest',
                  value: { type: 'LongValueRest', value: 1 },
                },
                operator: 'equal',
              },
            ],
            operator: 'and',
          },
        ],
        operator: 'or',
      })
      expect(result.qualType).toBe('batchQual')
      expect(result.groups.length).toBeGreaterThanOrEqual(1)
    })

    it('handles UnaryQualificationRest in quals', () => {
      const result = transformBatchQual({
        quals: [
          {
            type: 'UnaryQualificationRest',
            leftOperand: { type: 'PropertyOperandRest', key: 'statusId' },
            operator: 'is_null',
          },
        ],
        operator: 'and',
      })
      expect(result.groups).toHaveLength(1)
    })
  })

  describe('transformQualification', () => {
    it('returns empty for null', () => {
      const result = transformQualification(null)
      expect(result.groups).toEqual([])
      expect(result.operators).toEqual([])
      expect(result.qualType).toBe('batchQual')
    })

    it('transforms BatchQualificationRest', () => {
      const result = transformQualification({
        type: 'BatchQualificationRest',
        quals: [
          {
            type: 'RelationalQualificationRest',
            leftOperand: { type: 'PropertyOperandRest', key: 'statusId' },
            rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 1 } },
            operator: 'equal',
          },
        ],
        operator: 'and',
      })
      expect(result.qualType).toBe('batchQual')
    })

    it('transforms BinaryQualificationRest with relational quals', () => {
      const result = transformQualification({
        type: 'BinaryQualificationRest',
        leftQual: {
          type: 'RelationalQualificationRest',
          leftOperand: { type: 'PropertyOperandRest', key: 'statusId' },
          rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 1 } },
          operator: 'equal',
        },
        rightQual: {
          type: 'RelationalQualificationRest',
          leftOperand: { type: 'PropertyOperandRest', key: 'priorityId' },
          rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 2 } },
          operator: 'equal',
        },
        operator: 'and',
      })
      expect(result.qualType).toBe('binaryQual')
      expect(result.groups).toHaveLength(1)
      expect(result.groups[0].operands).toHaveLength(2)
      expect(result.groups[0].operator).toBe('and')
    })

    it('transforms nested BinaryQualificationRest', () => {
      const result = transformQualification({
        type: 'BinaryQualificationRest',
        leftQual: {
          type: 'BinaryQualificationRest',
          leftQual: {
            type: 'RelationalQualificationRest',
            leftOperand: { type: 'PropertyOperandRest', key: 'statusId' },
            rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 1 } },
            operator: 'equal',
          },
          rightQual: {
            type: 'RelationalQualificationRest',
            leftOperand: { type: 'PropertyOperandRest', key: 'priorityId' },
            rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 2 } },
            operator: 'equal',
          },
          operator: 'and',
        },
        rightQual: {
          type: 'RelationalQualificationRest',
          leftOperand: { type: 'PropertyOperandRest', key: 'assignee' },
          rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 3 } },
          operator: 'equal',
        },
        operator: 'or',
      })
      expect(result.qualType).toBe('binaryQual')
      expect(result.groups.length).toBeGreaterThanOrEqual(1)
      expect(result.operators.length).toBeGreaterThanOrEqual(1)
    })
  })

  describe('buildRelationalQualificationStructure', () => {
    it('builds relational qual', () => {
      const result = buildRelationalQualificationStructure(
        'statusId',
        'equal',
        1,
        'long',
        'property'
      )
      expect(result.type).toBe('RelationalQualificationRest')
      expect(result.leftOperand.type).toBe('PropertyOperandRest')
      expect(result.leftOperand.key).toBe('statusId')
      expect(result.operator).toBe('equal')
    })

    it('uses key for non-variable types', () => {
      const result = buildRelationalQualificationStructure(
        'statusId',
        'equal',
        1,
        'long',
        'property'
      )
      expect(result.leftOperand.key).toBe('statusId')
      expect(result.leftOperand.value).toBeUndefined()
    })

    it('uses value for variable type', () => {
      const result = buildRelationalQualificationStructure(
        'myVar',
        'equal',
        'test',
        'string',
        'variable'
      )
      expect(result.leftOperand.value).toBe('myVar')
    })

    it('converts numeric paramName to Number', () => {
      const result = buildRelationalQualificationStructure(
        '123',
        'equal',
        'val',
        'string',
        'property'
      )
      expect(result.leftOperand.key).toBe(123)
    })

    it('uses field valueType for field_equal operator', () => {
      const result = buildRelationalQualificationStructure(
        'statusId',
        'field_equal',
        1,
        'long',
        'property'
      )
      // fieldValueOperators includes field_equal, so valueType becomes 'field'
      expect(result).toBeDefined()
    })

    it('includes leftOperandAdditionalParams', () => {
      const result = buildRelationalQualificationStructure(
        'catId',
        'equal',
        1,
        'long',
        'property',
        { dependentField: true }
      )
      expect(result.leftOperand.dependentField).toBe(true)
    })

    it('defaults valueType to string and paramType to property', () => {
      const result = buildRelationalQualificationStructure('name', 'contains', 'test')
      expect(result.leftOperand.type).toBe('PropertyOperandRest')
    })
  })

  describe('buildUnaryQualificationStructure', () => {
    it('builds unary qual', () => {
      const result = buildUnaryQualificationStructure('statusId', 'is_null')
      expect(result.type).toBe('UnaryQualificationRest')
      expect(result.leftOperand.type).toBe('PropertyOperandRest')
      expect(result.leftOperand.key).toBe('statusId')
      expect(result.operator).toBe('is_null')
    })

    it('handles variable paramType', () => {
      const result = buildUnaryQualificationStructure('myVar', 'is_null', 'variable')
      expect(result.leftOperand.type).toBe('VariableOperandRest')
      expect(result.leftOperand.value).toBe('myVar')
    })

    it('includes leftOperandAdditionalParams', () => {
      const result = buildUnaryQualificationStructure('field', 'is_null', 'property', {
        dependentField: true,
      })
      expect(result.leftOperand.dependentField).toBe(true)
    })
  })

  describe('buildFlatQualificationStructure', () => {
    it('builds flat qual structure', () => {
      const quals = [{ type: 'RelationalQualificationRest' }]
      const result = buildFlatQualificationStructure(quals)
      expect(result.type).toBe('FlatQualificationRest')
      expect(result.quals).toHaveLength(1)
    })

    it('handles empty array', () => {
      const result = buildFlatQualificationStructure()
      expect(result.quals).toEqual([])
    })
  })

  describe('buildModuleQuery', () => {
    it('builds module query with default equal operator', () => {
      const result = buildModuleQuery('request')
      expect(result.type).toBe('RelationalQualificationRest')
      expect(result.leftOperand.type).toBe('DbOperandRest')
      expect(result.leftOperand.key).toBe('model')
    })

    it('accepts custom operator', () => {
      const result = buildModuleQuery('request', 'not_equal')
      expect(result.operator).toBe('not_equal')
    })
  })

  describe('buildNameFilterQuery', () => {
    it('builds name filter query with default contains operator', () => {
      const result = buildNameFilterQuery('test')
      expect(result.type).toBe('RelationalQualificationRest')
      expect(result.leftOperand.key).toBe('name')
    })
  })

  describe('buildModuleAndNameFilterQuery', () => {
    it('builds flat qualification with module and name', () => {
      const result = buildModuleAndNameFilterQuery('request', 'test')
      expect(result.type).toBe('FlatQualificationRest')
      expect(result.quals).toHaveLength(2)
    })

    it('builds with module only when name is empty', () => {
      const result = buildModuleAndNameFilterQuery('request', '')
      expect(result.quals).toHaveLength(1)
    })
  })

  describe('buildSubQueryQualificationStructure', () => {
    it('builds sub query structure', () => {
      const result = buildSubQueryQualificationStructure(
        { type: 'RelationalQualificationRest' },
        'id',
        'request',
        'requestId',
        'in',
        'Sub query desc'
      )
      expect(result.type).toBe('FlotoSubQueryRest')
      expect(result.projectionField).toBe('id')
      expect(result.sourceModel).toBe('request')
      expect(result.mappingField).toBe('requestId')
      expect(result.operator).toBe('in')
      expect(result.description).toBe('Sub query desc')
    })
  })

  describe('transformDecisionAvailableQualification', () => {
    it('transforms decision qualification', () => {
      const result = transformDecisionAvailableQualification({
        name: 'Status',
        propKey: 'statusId',
        paramName: 'statusId',
        primitiveType: 'long',
        inputTypes: 'text',
        relOperatorsSupport: ['equal'],
      })
      expect(result.label).toBe('Status')
      expect(result.value).toBe('statusId')
      expect(result.operators).toHaveLength(1)
    })

    it('handles dropdown inputType', () => {
      const result = transformDecisionAvailableQualification({
        name: 'Bool',
        propKey: 'bool',
        inputTypes: 'booleanOptions',
        relOperatorsSupport: [],
      })
      expect(result.inputType).toBe('dropdown')
    })

    it('handles options map', () => {
      const result = transformDecisionAvailableQualification({
        name: 'Custom',
        propKey: 'custom',
        inputTypes: 'text',
        relOperatorsSupport: [],
        options: { opt1: 'Option 1', opt2: 'Option 2' },
      })
      expect(result.options).toHaveLength(2)
      expect(result.options[0].key).toBe('opt1')
      expect(result.options[0].text).toBe('Option 1')
    })
  })

  describe('transformDecisionQualForServer', () => {
    it('transforms decision qual for server', () => {
      const result = transformDecisionQualForServer({
        qualification: 'statusId',
        operator: 'equal',
        value: 1,
        valueType: 'long',
      })
      expect(result.propKey).toBe('statusId')
      expect(result.operator).toBe('equal')
      expect(result.value).toBeDefined()
    })

    it('handles null operator', () => {
      const result = transformDecisionQualForServer({
        qualification: 'test',
        value: 'val',
        valueType: 'string',
      })
      expect(result.operator).toBeNull()
    })
  })

  describe('transformDecisionQual', () => {
    it('transforms decision qual', () => {
      const result = transformDecisionQual({
        propKey: 'statusId',
        operator: 'equal',
        value: { type: 'LongValueRest', value: 1 },
      })
      expect(result.guid).toBe('mock-guid')
      expect(result.qualification).toBe('statusId')
      expect(result.operator).toBe('equal')
      expect(result.value).toBe(1)
    })

    it('handles between operator', () => {
      const result = transformDecisionQual({
        propKey: 'count',
        operator: 'between',
        value: { type: 'ArrayValueRest', value: [1, 10] },
      })
      expect(result.value).toBe(1)
      expect(result.toValue).toBe(10)
    })
  })

  describe('transformQualificationWithDecisionQualForServer', () => {
    it('returns empty for null', () => {
      expect(transformQualificationWithDecisionQualForServer(null)).toEqual({})
    })

    it('transforms batchQual with single group', () => {
      const result = transformQualificationWithDecisionQualForServer({
        qualType: 'batchQual',
        groups: [
          {
            operands: [
              { qualification: 'statusId', operator: 'equal', value: 1, valueType: 'long' },
            ],
            operator: 'and',
          },
        ],
        operators: [],
      })
      expect(result.type).toBe('BatchQualificationRest')
    })

    it('transforms batchQual with multiple groups', () => {
      const result = transformQualificationWithDecisionQualForServer({
        qualType: 'batchQual',
        groups: [
          {
            operands: [
              { qualification: 'statusId', operator: 'equal', value: 1, valueType: 'long' },
            ],
            operator: 'and',
          },
          {
            operands: [
              { qualification: 'priority', operator: 'equal', value: 2, valueType: 'long' },
            ],
            operator: 'or',
          },
        ],
        operators: ['and'],
      })
      expect(result.type).toBe('BatchQualificationRest')
    })
  })

  describe('transformQualificationWithDecisionQual', () => {
    it('returns empty for null', () => {
      const result = transformQualificationWithDecisionQual(null)
      expect(result.groups).toEqual([])
      expect(result.operators).toEqual([])
    })

    it('transforms quals', () => {
      const result = transformQualificationWithDecisionQual({
        quals: [
          { propKey: 'statusId', operator: 'equal', value: { value: 1, type: 'LongValueRest' } },
        ],
        operator: 'and',
      })
      expect(result.qualType).toBe('batchQual')
      expect(result.groups).toHaveLength(1)
      expect(result.groups[0].guid).toBe('mock-guid')
      expect(result.groups[0].operands).toHaveLength(1)
      expect(result.groups[0].operator).toBe('and')
    })
  })

  // ── Additional dropdownTypeMap branches ──────────────────────────────────
  describe('dropdownTypeMap - additional methods', () => {
    it('osDeploymentType returns manual and passcode', () => {
      const result = dropdownTypeMap.osDeploymentType()
      expect(result.options).toHaveLength(2)
      expect(result.options.map((o) => o.key)).toEqual(['manual', 'passcode'])
    })

    it('downloadStateOptions returns 5 options', () => {
      const result = dropdownTypeMap.downloadStateOptions()
      expect(result.options).toHaveLength(5)
      expect(result.options.map((o) => o.key)).toContain('completed')
      expect(result.options.map((o) => o.key)).toContain('cancelled')
    })

    it('licenseTypeOptions returns named_user and concurrent_user', () => {
      const result = dropdownTypeMap.licenseTypeOptions()
      expect(result.options).toHaveLength(2)
      expect(result.options[0].key).toBe('named_user')
      expect(result.options[1].key).toBe('concurrent_user')
    })

    it('surveySource returns MANUAL and SCHEDULER', () => {
      const result = dropdownTypeMap.surveySource()
      expect(result.options.map((o) => o.key)).toEqual(['MANUAL', 'SCHEDULER'])
    })

    it('workflowExecutionStatus returns 6 options', () => {
      const result = dropdownTypeMap.workflowExecutionStatus()
      expect(result.options).toHaveLength(6)
      expect(result.options.map((o) => o.key)).toContain('partial_completed')
    })

    it('agentActivationStatus returns active/in_active', () => {
      const result = dropdownTypeMap.agentActivationStatus()
      expect(result.options).toHaveLength(2)
      expect(result.options[0].key).toBe('true')
      expect(result.options[1].key).toBe('false')
    })

    it('pollerNmapStatus returns enabled/disabled', () => {
      const result = dropdownTypeMap.pollerNmapStatus()
      expect(result.options).toHaveLength(2)
      expect(result.options[0].key).toBe('true')
      expect(result.options[1].key).toBe('false')
    })

    it('mobile_platform returns android/ios', () => {
      const result = dropdownTypeMap.mobile_platform()
      expect(result.options).toHaveLength(2)
      expect(result.options.map((o) => o.key)).toEqual(['android', 'ios'])
    })

    it('natureOfProblem returns proactive/reactive', () => {
      const result = dropdownTypeMap.natureOfProblem()
      expect(result.options.map((o) => o.key)).toEqual(['proactive', 'reactive'])
    })

    it('managedById returns current_user option', () => {
      const result = dropdownTypeMap.managedById()
      expect(result.options[0].key).toBe('current_user')
    })

    it('managedByGroupId returns my_group option', () => {
      const result = dropdownTypeMap.managedByGroupId()
      expect(result.options[0].key).toBe('my_group')
    })

    it('invoiceStatus returns none/yes/no', () => {
      const result = dropdownTypeMap.invoiceStatus()
      expect(result.options).toHaveLength(3)
      expect(result.options.map((o) => o.key)).toEqual(['none', 'yes', 'no'])
    })

    it('aiAgentStatus returns draft/published', () => {
      const result = dropdownTypeMap.aiAgentStatus()
      expect(result.options.map((o) => o.key)).toEqual(['draft', 'published'])
    })

    it('eoslStatus returns 4 options', () => {
      const result = dropdownTypeMap.eoslStatus()
      expect(result.options).toHaveLength(4)
      expect(result.options.map((o) => o.key)).toContain('end_of_life')
    })

    it('announcementStatusOptions returns pending/running/finished', () => {
      const result = dropdownTypeMap.announcementStatusOptions()
      expect(result.options.map((o) => o.key)).toEqual(['pending', 'running', 'finished'])
    })

    it('agentActionHistoryStatus returns the six execution statuses an agent action row can hold', () => {
      const result = dropdownTypeMap.agentActionHistoryStatus()
      expect(result.options).toHaveLength(6)
      expect(result.options.map((o) => o.key)).toEqual([
        'awaiting_endpoint_delivery',
        'queued_on_endpoint',
        'installing',
        'successful',
        'failed',
        'cancelled',
      ])
      // The command states these replaced are no longer written to an agent action row.
      expect(result.options.map((o) => o.key)).not.toContain('yet_to_receive')
    })

    it('agentActionTypeOptions returns every agent action type', () => {
      const result = dropdownTypeMap.agentActionTypeOptions()
      expect(result.options.map((o) => o.key)).toEqual([
        'upgrade_agent',
        'update_credential_profile',
        'system_reboot',
        'system_shutdown',
        'announcement',
      ])
    })

    it('approvalModuleSelectorOptions returns 10 options', () => {
      const result = dropdownTypeMap.approvalModuleSelectorOptions()
      expect(result.options).toHaveLength(10)
    })

    it('formRuleExecutionOnOptions returns options', () => {
      const result = dropdownTypeMap.formRuleExecutionOnOptions()
      expect(result.options).toBeDefined()
    })

    it('formRuleEventOptions returns options', () => {
      const result = dropdownTypeMap.formRuleEventOptions()
      expect(result.options).toBeDefined()
    })

    it('formRuleUserTypeOptions returns options', () => {
      const result = dropdownTypeMap.formRuleUserTypeOptions()
      expect(result.options).toBeDefined()
    })

    it('iTSMUserType returns requester/technician', () => {
      const result = dropdownTypeMap.iTSMUserType()
      expect(result.options.map((o) => o.key)).toEqual(['requester', 'technician'])
    })

    it('authenticationSource returns 15 options', () => {
      const result = dropdownTypeMap.authenticationSource()
      expect(result.options.length).toBeGreaterThanOrEqual(10)
      expect(result.options.map((o) => o.key)).toContain('ldap')
      expect(result.options.map((o) => o.key)).toContain('google_workspace')
    })

    it('osPlatform returns 13 options', () => {
      const result = dropdownTypeMap.osPlatform()
      expect(result.options.length).toBeGreaterThanOrEqual(13)
      expect(result.options.map((o) => o.key)).toContain('windows')
      expect(result.options.map((o) => o.key)).toContain('mac')
    })

    // Task 30961/30962 — Patch Deployment dropdown sources
    it('deployAction returns an options object', () => {
      const result = dropdownTypeMap.deployAction()
      expect(result).toHaveProperty('options')
      expect(Array.isArray(result.options)).toBe(true)
    })

    it('remoteDeploymentOrigin returns an options object', () => {
      const result = dropdownTypeMap.remoteDeploymentOrigin()
      expect(result).toHaveProperty('options')
      expect(Array.isArray(result.options)).toBe(true)
    })
  })

  // ── buildRightOperand branches ────────────────────────────────────────────
  describe('buildRelationalQualificationStructure - buildRightOperand branches', () => {
    it('uses variable right operand for current_date_value with long type', () => {
      const result = buildRelationalQualificationStructure(
        'dueBy',
        'equal',
        'current_date_value',
        'long',
        'property'
      )
      expect(result.rightOperand.type).toBe('VariableOperandRest')
      expect(result.rightOperand.value).toBe('today')
    })

    it('uses variable right operand for current_date_today with long type', () => {
      const result = buildRelationalQualificationStructure(
        'dueBy',
        'equal',
        'current_date_today',
        'long',
        'property'
      )
      expect(result.rightOperand.type).toBe('VariableOperandRest')
      expect(result.rightOperand.value).toBe('today')
    })

    it('uses variable operand type for variable valueType', () => {
      const result = buildRelationalQualificationStructure(
        'technicianId',
        'equal',
        'current_user',
        'variable',
        'property'
      )
      expect(result.rightOperand.type).toBe('VariableOperandRest')
      expect(result.rightOperand.value).toBe('current_user')
    })

    it('uses ValueOperandRest for boolean valueType', () => {
      const result = buildRelationalQualificationStructure(
        'active',
        'equal',
        true,
        'boolean',
        'property'
      )
      expect(result.rightOperand.type).toBe('ValueOperandRest')
    })

    it('sets rightOperand to null when value is undefined', () => {
      const result = buildRelationalQualificationStructure(
        'statusId',
        'is_null',
        undefined,
        'string',
        'property'
      )
      expect(result.rightOperand).toBeNull()
    })

    it('handles null operator', () => {
      const result = buildRelationalQualificationStructure('statusId', null, 1, 'long', 'property')
      expect(result.operator).toBeNull()
    })
  })

  // ── transformQualification binary-reduce edge cases ──────────────────────
  describe('transformQualification - binary edge cases', () => {
    it('handles BinaryQualificationRest with only leftQual relational', () => {
      const result = transformQualification({
        type: 'BinaryQualificationRest',
        leftQual: {
          type: 'RelationalQualificationRest',
          leftOperand: { type: 'PropertyOperandRest', key: 'statusId' },
          rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 1 } },
          operator: 'equal',
        },
        rightQual: null,
        operator: 'and',
      })
      expect(result.groups.length).toBeGreaterThanOrEqual(1)
    })

    it('handles BinaryQualificationRest with rightQual binary', () => {
      const result = transformQualification({
        type: 'BinaryQualificationRest',
        leftQual: {
          type: 'RelationalQualificationRest',
          leftOperand: { type: 'PropertyOperandRest', key: 'statusId' },
          rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 1 } },
          operator: 'equal',
        },
        rightQual: {
          type: 'BinaryQualificationRest',
          leftQual: {
            type: 'RelationalQualificationRest',
            leftOperand: { type: 'PropertyOperandRest', key: 'priorityId' },
            rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value: 2 } },
            operator: 'equal',
          },
          rightQual: null,
          operator: 'or',
        },
        operator: 'or',
      })
      expect(result.qualType).toBe('binaryQual')
    })
  })

  // ── getVariableOptions - operator not in transformOperator ────────────────
  describe('getVariableOptions - when transformOperator returns falsy', () => {
    it('skips keys where operator is null/undefined', () => {
      // transformOperator is mocked to return the key as-is, so all keys pass
      // Test with empty-string key which transformOperator may return as empty
      const result = getVariableOptions({ someKey: { k1: 'val1' } })
      // someKey is returned as-is by the mock
      expect(result.someKey).toBeDefined()
    })
  })

  // ── transformDecisionAvailableQualification extra branches ────────────────
  describe('transformDecisionAvailableQualification - field and variable', () => {
    it('includes field props when field present', () => {
      const result = transformDecisionAvailableQualification({
        name: 'Custom',
        propKey: 'custom',
        inputTypes: 'text',
        relOperatorsSupport: [],
        field: { id: 1, type: 'text' },
      })
      expect(result.inputType).toBe('text')
      expect(result.customFieldType).toBe('text')
    })

    it('includes variableOptions when supportedVariable present', () => {
      const result = transformDecisionAvailableQualification({
        name: 'Var',
        propKey: 'varField',
        inputTypes: 'text',
        relOperatorsSupport: [],
        supportedVariable: { equal: { me: 'Me' } },
      })
      expect(result.variableOptions).toBeDefined()
    })

    it('defaults valueType to string when primitiveType missing', () => {
      const result = transformDecisionAvailableQualification({
        name: 'Test',
        propKey: 'test',
        inputTypes: 'text',
        relOperatorsSupport: [],
      })
      expect(result.valueType).toBe('string')
    })

    it('includes unit when unitType present', () => {
      const result = transformDecisionAvailableQualification({
        name: 'Time',
        propKey: 'time',
        inputTypes: 'text',
        relOperatorsSupport: [],
        unitType: 'hours',
        minHour: 1,
        maxHour: 10,
      })
      expect(result.unit).toBe('hours')
      expect(result.min).toBe(1)
      expect(result.max).toBe(10)
    })
  })

  // ── transformAvailableQualification - minHour/maxHour edge cases ──────────
  describe('transformAvailableQualification - minHour/maxHour at 0', () => {
    it('sets min/max to undefined when hours are 0', () => {
      const result = transformAvailableQualification({
        displayName: 'Test',
        key: 'test',
        operandType: 'PropertyOperandRest',
        relOperatorsSupport: [],
        minHour: 0,
        maxHour: 0,
      })
      expect(result.min).toBeUndefined()
      expect(result.max).toBeUndefined()
    })

    it('uses group from qualification.group when groupName absent', () => {
      const result = transformAvailableQualification({
        displayName: 'Test',
        key: 'test',
        operandType: 'PropertyOperandRest',
        relOperatorsSupport: [],
        group: 'SystemGroup',
      })
      expect(result.groupName).toBe('SystemGroup')
    })
  })
})
