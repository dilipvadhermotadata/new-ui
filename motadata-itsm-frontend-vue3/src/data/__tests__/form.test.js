import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    PROJECT: 'project',
    TASK: 'task',
    ASSET: 'asset',
  },
}))
vi.mock('@utils/auth', () => ({
  getAssetCiTypes: vi.fn(() => []),
  isLoggedIn: vi.fn(() => true),
}))
vi.mock('@data/recursive', () => ({
  flattenRecursive: vi.fn(() => []),
  transformRecursive: vi.fn((tree) => tree),
  transformRecursiveForBuildTree: vi.fn((tree) => tree),
}))
vi.mock('@data/dependent-field-options', () => ({
  transformDependentFieldOptions: vi.fn((d) => d),
  transformDependentFieldOptionsForServer: vi.fn((d) => d),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/attachment', () => ({
  buildGenericImageUrlFromRefFileName: vi.fn((name) => `/image/${name}`),
}))
vi.mock('@src/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
}))

import {
  useOnPortalEnabledModules,
  fieldTypeMap,
  transformControl,
  transformForm,
  transformFields,
  flattenFields,
  getFieldIds,
  nestFields,
  transformTreePropertyRecursive,
  transformTreePropertyRecursiveForServer,
  transformApiField,
  transformApiFieldForServer,
  transformRatingField,
  transformRatingFieldForServer,
  transformFieldAttributes,
  transformField,
  transformFormFieldForServer,
  isListField,
  getAdditionalFieldProps,
  buildInputTypeForField,
  buildOperatorsForField,
  buildDateOperators,
  buildValueTypeForField,
  disabledSystemFieldsBehaviour,
  bulkActionsSupportedFields,
  hideRequesterSection,
  alwaysEditableSystemFields,
  mandatorySystemFields,
  piiMarkSupportedSystemCustomFields,
  transformSystemFieldSupportedData,
  fieldResolutionTypeOptions,
  ratingTypeOptions,
  getOperatorMaps,
  filterFieldsByTitle,
  filterLeafFields,
  sidebarCustomFieldSplit,
  countLeafFields,
  hasChangedValues,
  changedCustomFieldPatch,
  isPinnableCustomField,
  applyCustomFieldPin,
  customFieldValue,
  filterFieldsByValueFilter,
} from '@data/form'

describe('form.js', () => {
  describe('constants and maps', () => {
    it('useOnPortalEnabledModules has expected modules', () => {
      expect(useOnPortalEnabledModules).toContain('request')
      expect(useOnPortalEnabledModules).toContain('service_catalog')
      expect(useOnPortalEnabledModules).toContain('project')
      expect(useOnPortalEnabledModules).toContain('task')
    })

    it('fieldTypeMap maps types correctly', () => {
      expect(fieldTypeMap.dropdown).toBe('DropDownFieldRest')
      expect(fieldTypeMap.text).toBe('TextFieldRest')
      expect(fieldTypeMap.number).toBe('NumberFieldRest')
      expect(fieldTypeMap.date).toBe('DateFieldRest')
      expect(fieldTypeMap.checkbox).toBe('CheckBoxFieldRest')
      expect(fieldTypeMap.dependent).toBe('DependentFieldRest')
      expect(fieldTypeMap.api).toBe('APIFieldRest')
      expect(fieldTypeMap.rating).toBe('RatingFieldRest')
      expect(fieldTypeMap.boolean).toBe('BooleanFieldRest')
    })

    it('disabledSystemFieldsBehaviour has expected fields', () => {
      expect(disabledSystemFieldsBehaviour).toContain('requester')
      expect(disabledSystemFieldsBehaviour).toContain('subject')
    })

    it('bulkActionsSupportedFields has expected types', () => {
      expect(bulkActionsSupportedFields).toContain('text')
      expect(bulkActionsSupportedFields).toContain('dropdown')
    })

    it('hideRequesterSection contains company', () => {
      expect(hideRequesterSection).toContain('company')
    })

    it('alwaysEditableSystemFields has expected fields', () => {
      expect(alwaysEditableSystemFields).toContain('requester')
      expect(alwaysEditableSystemFields).toContain('subject')
    })

    it('mandatorySystemFields has expected fields', () => {
      expect(mandatorySystemFields).toContain('status')
      expect(mandatorySystemFields).toContain('priority')
    })

    it('piiMarkSupportedSystemCustomFields has expected fields', () => {
      expect(piiMarkSupportedSystemCustomFields).toContain('name')
      expect(piiMarkSupportedSystemCustomFields).toContain('text')
    })
  })

  describe('getOperatorMaps', () => {
    it('returns operator maps with expected keys', () => {
      const maps = getOperatorMaps()
      expect(maps.equal).toBeDefined()
      expect(maps.text).toBeDefined()
      expect(maps.list).toBeDefined()
      expect(maps.number).toBeDefined()
      expect(maps.date).toBeDefined()
      expect(maps.boolean).toBeDefined()
    })

    // The number set backs the Completion (%) / Duration / Notify Before search params, whose
    // story requirement is an operator dropdown with Equals, Greater than and Less than.
    it('exposes number map with equal/greater_than/less_than', () => {
      const values = getOperatorMaps().number.map((o) => o.value)
      expect(values).toContain('equal')
      expect(values).toContain('greater_than')
      expect(values).toContain('less_than')
    })

    it('exposes list map with exactly in/not_in', () => {
      const maps = getOperatorMaps()
      expect(maps.list.map((o) => o.value)).toEqual(['in', 'not_in'])
    })

    it('exposes stringMatch map with contains/start_with/end_with', () => {
      const maps = getOperatorMaps()
      expect(maps.stringMatch.map((o) => o.value)).toEqual(['contains', 'start_with', 'end_with'])
    })

    it('each operator map entry has name/value/key', () => {
      const maps = getOperatorMaps()
      const entry = maps.equal[0]
      expect(entry).toHaveProperty('name')
      expect(entry).toHaveProperty('value')
      expect(entry).toHaveProperty('key')
    })
  })

  describe('transformControl', () => {
    it('transforms control', () => {
      const result = transformControl({ type: 'textbox' })
      expect(result.guid).toBe('mock-guid')
      expect(result.type).toBe('textbox')
      expect(result.name).toBe('textbox')
      expect(result.icon).toBe('question')
      expect(result.isSystemControl).toBe(true)
    })
  })

  describe('flattenFields', () => {
    it('flattens nested fields', () => {
      const fields = [
        { id: 1, name: 'Field 1', fields: [{ id: 2, name: 'SubField' }] },
        { id: 3, name: 'Field 3' },
      ]
      const result = flattenFields(fields)
      expect(result).toHaveLength(3)
      expect(result[0].id).toBe(1)
      expect(result[1].id).toBe(2)
      expect(result[2].id).toBe(3)
    })

    it('handles fields without sub-fields', () => {
      const fields = [{ id: 1, name: 'Field 1' }]
      const result = flattenFields(fields)
      expect(result).toHaveLength(1)
    })
  })

  describe('getFieldIds', () => {
    it('returns paramName or id for each field', () => {
      const fields = [{ id: 1, paramName: 'status' }, { id: 2 }]
      const result = getFieldIds(fields)
      expect(result).toEqual(['status', 2])
    })
  })

  describe('nestFields', () => {
    it('nests fields by sectionId', () => {
      const fields = [
        { id: 1, type: 'section' },
        { id: 2, sectionId: 1 },
        { id: 3, sectionId: 1 },
        { id: 4 },
      ]
      const result = nestFields(fields)
      // Only top-level fields (no sectionId) are in result
      expect(result).toHaveLength(2) // id=1 (section) and id=4
      expect(result[0].fields).toHaveLength(2) // id=2 and id=3
    })

    it('handles null input', () => {
      expect(nestFields(null)).toEqual([])
    })
  })

  describe('transformTreePropertyRecursive', () => {
    it('delegates to transformRecursive', () => {
      const tree = [{ node: 'test' }]
      const result = transformTreePropertyRecursive(tree)
      expect(result).toEqual(tree)
    })
  })

  describe('transformTreePropertyRecursiveForServer', () => {
    it('delegates to transformRecursiveForBuildTree', () => {
      const tree = [{ node: 'test' }]
      const result = transformTreePropertyRecursiveForServer(tree)
      expect(result).toEqual(tree)
    })
  })

  describe('transformApiField', () => {
    it('transforms API field properties', () => {
      const field = {
        fieldType: 'rest',
        requestType: 'GET',
        url: 'http://example.com',
        secureApi: true,
        userName: 'user',
        password: 'pass',
        pluginIdentifier: 'plugin1',
        pathvariable: '/path',
        requestParam: 'param',
        inputMapping: [{ key: 'a', value: 'b' }],
        outputMapping: [{ key: 'c', value: 'd' }],
        requestJson: '{}',
        message: 'test',
        apiActionCredentialType: 'basic',
        credentialId: 1,
        headers: [{ key: 'h', value: 'v' }],
        proxyConfigId: 2,
      }
      const result = transformApiField(field)
      expect(result.apiFieldType).toBe('rest')
      expect(result.requestType).toBe('GET')
      expect(result.url).toBe('http://example.com')
      expect(result.inputMapping).toHaveLength(1)
      expect(result.inputMapping[0].guid).toBe('mock-guid')
      expect(result.outputMapping).toHaveLength(1)
      expect(result.headers).toHaveLength(1)
      expect(result.headers[0].guid).toBe('mock-guid')
    })

    it('handles null arrays', () => {
      const result = transformApiField({})
      expect(result.inputMapping).toEqual([])
      expect(result.outputMapping).toEqual([])
      expect(result.headers).toEqual([])
    })
  })

  describe('transformApiFieldForServer', () => {
    it('maps client fields back to server format', () => {
      const field = {
        apiFieldType: 'rest',
        requestType: 'POST',
        url: 'http://example.com',
        secureApi: false,
        userName: 'u',
        password: 'p',
        pluginIdentifier: 'plug',
        pathvariable: '/p',
        requestParam: 'rp',
        inputMapping: [{ key: 'a' }],
        outputMapping: [{ key: 'b' }],
        requestJson: '{}',
        message: 'msg',
        apiActionCredentialType: 'token',
        credentialId: 5,
        headers: [{ key: 'h' }],
        proxyConfigId: 3,
      }
      const result = transformApiFieldForServer(field)
      expect(result.fieldType).toBe('rest')
      expect(result.requestType).toBe('POST')
      expect(result.inputMapping).toEqual([{ key: 'a' }])
    })
  })

  describe('transformRatingField', () => {
    it('transforms rating scales', () => {
      const field = {
        ratingScales: [
          { scaleNumber: 1, emoji: '😀', description: 'Good', emojiFileRefName: 'file.png' },
        ],
        rateOption: 'emoji',
      }
      const result = transformRatingField(field)
      expect(result.ratingScales).toHaveLength(1)
      expect(result.ratingScales[0].guid).toBe('mock-guid')
      expect(result.ratingScales[0].emojiFileSrc).toBe('/image/file.png')
      expect(result.ratingType).toBe('emoji')
    })

    it('handles empty ratingScales', () => {
      const result = transformRatingField({})
      expect(result.ratingScales).toEqual([])
      expect(result.ratingType).toBe('star')
    })

    it('handles no emojiFileRefName', () => {
      const field = {
        ratingScales: [{ scaleNumber: 1 }],
      }
      const result = transformRatingField(field)
      expect(result.ratingScales[0].emojiFileSrc).toBeUndefined()
    })
  })

  describe('transformRatingFieldForServer', () => {
    it('transforms rating field for server', () => {
      const field = {
        ratingScales: [
          { emoji: '😀', description: 'Good', emojiFileRefName: 'file.png' },
          { emoji: '😢', description: 'Bad' },
        ],
        ratingType: 'emoji',
      }
      const result = transformRatingFieldForServer(field)
      expect(result.ratingScales).toHaveLength(2)
      expect(result.ratingScales[0].scaleNumber).toBe(1)
      expect(result.ratingScales[1].scaleNumber).toBe(2)
      expect(result.rateOption).toBe('emoji')
    })

    it('handles empty ratingScales', () => {
      const result = transformRatingFieldForServer({})
      expect(result.ratingScales).toEqual([])
    })
  })

  describe('transformFieldAttributes', () => {
    it('converts string booleans to actual booleans', () => {
      const attrs = {
        allowOnlyToSelectDependentLeafNode: 'true',
        displayHierarchyInReport: 'false',
        allowDecimal: 'true',
        allowTime: 'false',
        systemManagedField: 'true',
        displayOptionVertically: 'true',
      }
      const result = transformFieldAttributes(attrs, 'text')
      expect(result.allowOnlyToSelectDependentLeafNode).toBe(true)
      expect(result.displayHierarchyInReport).toBe(false)
      expect(result.allowDecimal).toBe(true)
      expect(result.allowTime).toBe(false)
      expect(result.systemManagedField).toBe(true)
      expect(result.displayOptionVertically).toBe(true)
    })

    it('parses inputWidth from string', () => {
      const result = transformFieldAttributes({ inputWidth: '50' }, 'text')
      expect(result.inputWidth).toBe(50)
    })

    it('defaults inputWidth to 100 for textarea/richtextarea', () => {
      expect(transformFieldAttributes({}, 'textarea').inputWidth).toBe(100)
      expect(transformFieldAttributes({}, 'richtextarea').inputWidth).toBe(100)
      expect(transformFieldAttributes({}, 'description').inputWidth).toBe(100)
    })

    it('defaults inputWidth to 40 for other types', () => {
      expect(transformFieldAttributes({}, 'text').inputWidth).toBe(40)
    })

    it('parses movementType from bracketed string', () => {
      const result = transformFieldAttributes({ movementType: '[check_in, check_out]' }, 'text')
      expect(result.movementType).toEqual(['check_in', 'check_out'])
    })
  })

  describe('transformField', () => {
    it('transforms a text field', () => {
      const field = {
        id: 1,
        type: 'TextFieldRest',
        name: 'My Field',
        attributes: { inputWidth: '40' },
        orderInField: 5,
        required: true,
        deleteableOob: true,
        updatebleOob: true,
        requesterViewOnly: false,
      }
      const result = transformField(field, 'request')
      expect(result.id).toBe(1)
      expect(result.type).toBe('text')
      expect(result.guid).toBe('mock-guid')
      expect(result.title).toBe('My Field')
      expect(result.order).toBe(5)
      expect(result.required).toBe(true)
      expect(result.canDelete).toBe(true)
      expect(result.canUpdate).toBe(true)
    })

    it('maps regex validation keys onto a text field (ACF_002)', () => {
      const result = transformField(
        {
          id: 1,
          type: 'TextFieldRest',
          name: 'Employee ID',
          attributes: {},
          regexValidationEnabled: true,
          regexPattern: '^[A-Za-z]{2,5}-?[0-9]{3,8}$',
          regexErrorMessage: 'Enter an employee ID.',
        },
        'request'
      )
      expect(result.regexValidationEnabled).toBe(true)
      expect(result.regexPattern).toBe('^[A-Za-z]{2,5}-?[0-9]{3,8}$')
      expect(result.regexErrorMessage).toBe('Enter an employee ID.')
    })

    it('reads the regex rule out of the validations array', () => {
      const result = transformField(
        {
          id: 1,
          type: 'TextFieldRest',
          name: 'Employee Code',
          attributes: {},
          validations: [
            {
              type: 'regex',
              value: '^[A-Za-z]{2,5}-?[0-9]{3,8}$',
              enabled: true,
              errorMessage: 'Use EMP-12345.',
            },
          ],
        },
        'request'
      )
      expect(result.regexValidationEnabled).toBe(true)
      expect(result.regexPattern).toBe('^[A-Za-z]{2,5}-?[0-9]{3,8}$')
      expect(result.regexErrorMessage).toBe('Use EMP-12345.')
    })

    // The panel only edits the regex rule, so anything else the server sent has to come
    // back out on the next save rather than being dropped.
    it('carries validation entries of other types through untouched', () => {
      const result = transformField(
        {
          id: 1,
          type: 'TextFieldRest',
          name: 'Employee Code',
          attributes: {},
          validations: [
            { type: 'length', value: '10', enabled: true },
            { type: 'regex', value: '^a$', enabled: true, errorMessage: 'Nope.' },
          ],
        },
        'request'
      )
      expect(result.validations).toEqual([
        { type: 'length', value: '10', enabled: true },
        { type: 'regex', value: '^a$', enabled: true, errorMessage: 'Nope.' },
      ])
      expect(transformFormFieldForServer({ ...result, inputType: 'text' }).validations).toEqual([
        { type: 'length', value: '10', enabled: true },
        { type: 'regex', value: '^a$', enabled: true, errorMessage: 'Nope.' },
      ])
    })

    it('treats a disabled validations entry as validation off', () => {
      const result = transformField(
        {
          id: 1,
          type: 'TextFieldRest',
          name: 'Employee Code',
          attributes: {},
          validations: [{ type: 'regex', value: '^a$', enabled: false, errorMessage: 'Nope.' }],
        },
        'request'
      )
      expect(result.regexValidationEnabled).toBe(false)
    })

    it('treats a missing or string regexValidationEnabled flag correctly', () => {
      const base = { id: 1, type: 'TextFieldRest', name: 'F', attributes: {} }
      expect(transformField(base, 'request').regexValidationEnabled).toBe(false)
      expect(
        transformField({ ...base, regexValidationEnabled: 'true' }, 'request')
          .regexValidationEnabled
      ).toBe(true)
      expect(
        transformField({ ...base, regexValidationEnabled: 'false' }, 'request')
          .regexValidationEnabled
      ).toBe(false)
    })

    it('does not add regex properties to unsupported field types', () => {
      const result = transformField(
        {
          id: 2,
          type: 'TextAreaFieldRest',
          name: 'Notes',
          attributes: {},
          regexValidationEnabled: true,
          regexPattern: '^a$',
        },
        'request'
      )
      expect(result).not.toHaveProperty('regexValidationEnabled')
      expect(result).not.toHaveProperty('regexPattern')
    })

    // ─── URL and Currency (ACF_001) ───────────────────
    it('resolves a flagged TextFieldRest to the url type', () => {
      const result = transformField(
        { id: 1, type: 'TextFieldRest', name: 'Reference Link', attributes: {}, urlField: true },
        'request'
      )
      expect(result.type).toBe('url')
      expect(result.inputType).toBe('url')
      expect(result.urlField).toBe(true)
    })

    it('leaves an unflagged TextFieldRest as a plain text field', () => {
      const result = transformField(
        { id: 1, type: 'TextFieldRest', name: 'Notes', attributes: {} },
        'request'
      )
      expect(result.type).toBe('text')
      expect(result).not.toHaveProperty('urlField')
    })

    it('resolves a flagged NumberFieldRest to the currency type with its config', () => {
      const result = transformField(
        {
          id: 2,
          type: 'NumberFieldRest',
          name: 'Estimated Cost',
          attributes: {},
          currencyField: true,
          currencyId: 3,
          minAmount: 25,
          maxAmount: 500,
        },
        'request'
      )
      expect(result.type).toBe('currency')
      expect(result.currencyField).toBe(true)
      expect(result.currencyId).toBe(3)
      expect(result.minAmount).toBe(25)
      expect(result.maxAmount).toBe(500)
    })

    it('leaves an unflagged NumberFieldRest as a plain number field', () => {
      const result = transformField(
        { id: 2, type: 'NumberFieldRest', name: 'Quantity', attributes: {} },
        'request'
      )
      expect(result.type).toBe('number')
      expect(result).not.toHaveProperty('currencyField')
    })

    it('transforms a dropdown field', () => {
      const field = {
        id: 2,
        type: 'DropDownFieldRest',
        name: 'Status',
        options: ['Open', 'Closed'],
        attributes: {},
      }
      const result = transformField(field, 'request')
      expect(result.type).toBe('dropdown')
      expect(result.options).toEqual(['Open', 'Closed'])
    })

    it('transforms a radio field', () => {
      const field = {
        id: 3,
        type: 'DropDownFieldRest',
        radioButtonField: true,
        name: 'Choice',
        options: ['A', 'B'],
        attributes: {},
      }
      const result = transformField(field, 'request')
      expect(result.type).toBe('radio')
    })

    it('transforms a DisplayFieldRest to subType', () => {
      const field = {
        id: 4,
        type: 'DisplayFieldRest',
        subType: 'section',
        name: 'Section 1',
        attributes: {},
      }
      const result = transformField(field, 'request')
      expect(result.type).toBe('section')
    })

    it('transforms a SystemFieldRest', () => {
      const field = {
        id: 5,
        type: 'SystemFieldRest',
        systemType: 'status',
        paramName: 'statusId',
        name: 'Status',
        attributes: {},
      }
      const result = transformField(field, 'request')
      expect(result.isSystemField).toBe(true)
      expect(result.paramName).toBe('statusId')
      expect(result.inputType).toBe('status')
      expect(result.canDelete).toBe(false) // SystemFieldRest always false
    })

    it('throws for unknown field type', () => {
      expect(() => transformField({ type: 'UnknownFieldRest', name: 'x' }, 'request')).toThrow(
        'is not defined'
      )
    })

    it('defaults attributes when not provided', () => {
      const field = {
        id: 6,
        type: 'TextFieldRest',
        name: 'No Attrs',
      }
      const result = transformField(field, 'request')
      expect(result.attributes.widthClass).toBe('w-full')
      expect(result.attributes.placeholder).toBe('No Attrs')
    })

    it('transforms api field type', () => {
      const field = {
        id: 7,
        type: 'APIFieldRest',
        name: 'API Field',
        attributes: {},
        fieldType: 'rest',
        requestType: 'GET',
        url: 'http://test.com',
      }
      const result = transformField(field, 'request')
      expect(result.type).toBe('api')
      expect(result.apiFieldDetails).toBeDefined()
      expect(result.apiFieldDetails.apiFieldType).toBe('rest')
    })

    it('transforms rating field type', () => {
      const field = {
        id: 8,
        type: 'RatingFieldRest',
        name: 'Rating',
        attributes: {},
        ratingScales: [],
        rateOption: 'star',
      }
      const result = transformField(field, 'request')
      expect(result.type).toBe('rating')
      expect(result.ratingScales).toEqual([])
      expect(result.ratingType).toBe('star')
    })

    it('handles pii from fieldPrivacyConfigRest', () => {
      const field = {
        id: 9,
        type: 'TextFieldRest',
        name: 'PII Field',
        attributes: {},
        fieldPrivacyConfigRest: { pii: true },
      }
      const result = transformField(field, 'request')
      expect(result.pii).toBe(true)
    })

    it('handles fieldResolutionType for dropdown/dependent', () => {
      const field = {
        id: 10,
        type: 'DropDownFieldRest',
        name: 'Dropdown',
        attributes: {},
        options: ['A'],
        fieldResolutionType: 'system_field',
        fieldReferenceType: 'category',
      }
      const result = transformField(field, 'request')
      expect(result.fieldResolutionType).toBe('system_field')
      expect(result.fieldReferenceType).toBe('category')
    })
  })

  describe('transformFormFieldForServer', () => {
    it('transforms text field for server', () => {
      const field = {
        id: 1,
        type: 'text',
        inputType: 'text',
        title: 'My Field',
        order: 5,
        required: true,
        minLength: '10',
        maxLength: '100',
        attributes: {},
      }
      const result = transformFormFieldForServer(field)
      expect(result.id).toBe(1)
      expect(result.type).toBe('TextFieldRest')
      expect(result.name).toBe('My Field')
      expect(result.orderInField).toBe(5)
      expect(result.minLength).toBe(10)
      expect(result.maxLength).toBe(100)
    })

    it('sends regex validation keys for a text field (ACF_002)', () => {
      const result = transformFormFieldForServer({
        id: 1,
        type: 'text',
        inputType: 'text',
        title: 'Employee ID',
        attributes: {},
        minLength: '0',
        maxLength: '0',
        regexValidationEnabled: true,
        regexPattern: '^[A-Za-z]+$',
        regexErrorMessage: 'Letters only.',
      })
      expect(result.validations).toEqual([
        {
          type: 'regex',
          value: '^[A-Za-z]+$',
          enabled: true,
          errorMessage: 'Letters only.',
        },
      ])
    })

    // ─── URL and Currency (ACF_001) ───────────────────
    it('sends a url field as a flagged TextFieldRest', () => {
      const result = transformFormFieldForServer({
        id: 1,
        type: 'url',
        inputType: 'url',
        title: 'Reference Link',
        attributes: {},
        minLength: '0',
        maxLength: '0',
      })
      expect(result.type).toBe('TextFieldRest')
      expect(result.urlField).toBe(true)
    })

    it('sends a currency field as a flagged NumberFieldRest with its bounds', () => {
      const result = transformFormFieldForServer({
        id: 2,
        type: 'currency',
        inputType: 'currency',
        title: 'Estimated Cost',
        attributes: {},
        currencyId: 3,
        minAmount: '25',
        maxAmount: '500',
      })
      expect(result.type).toBe('NumberFieldRest')
      expect(result.currencyField).toBe(true)
      expect(result.currencyId).toBe(3)
      expect(result.minAmount).toBe(25)
      expect(result.maxAmount).toBe(500)
    })

    it('sends unconfigured currency bounds as null rather than 0', () => {
      const result = transformFormFieldForServer({
        id: 2,
        type: 'currency',
        inputType: 'currency',
        title: 'Estimated Cost',
        attributes: {},
        currencyId: 3,
        minAmount: '',
        maxAmount: undefined,
      })
      expect(result.minAmount).toBeNull()
      expect(result.maxAmount).toBeNull()
    })

    it('keeps a currency bound of 0, which is a real limit', () => {
      const result = transformFormFieldForServer({
        id: 2,
        type: 'currency',
        inputType: 'currency',
        title: 'Estimated Cost',
        attributes: {},
        currencyId: 3,
        minAmount: 0,
        maxAmount: 0,
      })
      expect(result.minAmount).toBe(0)
      expect(result.maxAmount).toBe(0)
    })

    it('does not flag a plain text or number field', () => {
      const text = transformFormFieldForServer({
        id: 1,
        type: 'text',
        inputType: 'text',
        title: 'Notes',
        attributes: {},
        minLength: '0',
        maxLength: '0',
      })
      const number = transformFormFieldForServer({
        id: 2,
        type: 'number',
        inputType: 'number',
        title: 'Quantity',
        attributes: {},
        minLength: '0',
        maxLength: '0',
      })
      expect(text).not.toHaveProperty('urlField')
      expect(number).not.toHaveProperty('currencyField')
    })

    it('drops the pattern and message when the validation toggle is off', () => {
      const result = transformFormFieldForServer({
        id: 1,
        type: 'text',
        inputType: 'text',
        title: 'Employee ID',
        attributes: {},
        minLength: '0',
        maxLength: '0',
        regexValidationEnabled: false,
        regexPattern: '^[A-Za-z]+$',
        regexErrorMessage: 'Letters only.',
      })
      expect(result.validations).toEqual([
        {
          type: 'regex',
          value: null,
          enabled: false,
          errorMessage: null,
        },
      ])
    })

    it('still sends the pattern and message while the validation toggle is on', () => {
      const result = transformFormFieldForServer({
        id: 1,
        type: 'text',
        inputType: 'text',
        title: 'Employee ID',
        attributes: {},
        minLength: '0',
        maxLength: '0',
        regexValidationEnabled: true,
        regexPattern: '^[A-Za-z]+$',
        regexErrorMessage: 'Letters only.',
      })
      expect(result.validations).toEqual([
        {
          type: 'regex',
          value: '^[A-Za-z]+$',
          enabled: true,
          errorMessage: 'Letters only.',
        },
      ])
    })

    it('still tells the backend to drop a saved rule once the toggle cleared its pattern', () => {
      const result = transformFormFieldForServer({
        id: 1,
        type: 'text',
        inputType: 'text',
        title: 'Employee ID',
        attributes: {},
        minLength: '0',
        maxLength: '0',
        validations: [
          { type: 'regex', value: '^[A-Za-z]+$', enabled: true, errorMessage: 'Letters only.' },
        ],
        regexValidationEnabled: false,
        regexPattern: null,
        regexErrorMessage: null,
      })
      expect(result.validations).toEqual([
        { type: 'regex', value: null, enabled: false, errorMessage: null },
      ])
    })

    it('sends no validations entry when a never-saved rule is toggled off and cleared', () => {
      const result = transformFormFieldForServer({
        type: 'text',
        inputType: 'text',
        title: 'New Field',
        attributes: {},
        minLength: '0',
        maxLength: '0',
        regexValidationEnabled: false,
        regexPattern: null,
        regexErrorMessage: null,
      })
      expect(result).not.toHaveProperty('validations')
    })

    it('sends no validations entry for a text field that never configured one', () => {
      const result = transformFormFieldForServer({
        type: 'text',
        inputType: 'text',
        title: 'New Field',
        attributes: {},
        minLength: '0',
        maxLength: '0',
      })
      expect(result).not.toHaveProperty('validations')
    })

    it('keeps validation entries of other types when saving the regex rule', () => {
      const result = transformFormFieldForServer({
        id: 1,
        type: 'text',
        inputType: 'text',
        title: 'Employee ID',
        attributes: {},
        minLength: '0',
        maxLength: '0',
        validations: [
          { type: 'length', value: '10', enabled: true },
          { type: 'regex', value: '^old$', enabled: true, errorMessage: 'Old.' },
        ],
        regexValidationEnabled: true,
        regexPattern: '^[A-Za-z]+$',
        regexErrorMessage: 'Letters only.',
      })
      expect(result.validations).toEqual([
        { type: 'length', value: '10', enabled: true },
        { type: 'regex', value: '^[A-Za-z]+$', enabled: true, errorMessage: 'Letters only.' },
      ])
    })

    it('keeps other validation types even when regex was never configured', () => {
      const result = transformFormFieldForServer({
        id: 1,
        type: 'text',
        inputType: 'text',
        title: 'Employee ID',
        attributes: {},
        minLength: '0',
        maxLength: '0',
        validations: [{ type: 'length', value: '10', enabled: true }],
      })
      expect(result.validations).toEqual([{ type: 'length', value: '10', enabled: true }])
    })

    it('omits regex validation keys for unsupported field types', () => {
      const result = transformFormFieldForServer({
        id: 9,
        type: 'textarea',
        inputType: 'textarea',
        title: 'Notes',
        attributes: {},
        minLength: '0',
        maxLength: '0',
      })
      expect(result).not.toHaveProperty('validations')
    })

    it('round-trips regex configuration through server and back', () => {
      const forServer = transformFormFieldForServer({
        id: 1,
        type: 'text',
        inputType: 'text',
        title: 'Employee ID',
        attributes: {},
        minLength: '0',
        maxLength: '0',
        regexValidationEnabled: true,
        regexPattern: '^EMP-[0-9]{5}$',
        regexErrorMessage: 'Use EMP-12345.',
      })
      const backToClient = transformField(
        { ...forServer, type: 'TextFieldRest', name: forServer.name },
        'request'
      )
      expect(backToClient.regexValidationEnabled).toBe(true)
      expect(backToClient.regexPattern).toBe('^EMP-[0-9]{5}$')
      expect(backToClient.regexErrorMessage).toBe('Use EMP-12345.')
    })

    it('transforms system field for server', () => {
      const field = {
        id: 2,
        isSystemField: true,
        type: 'status',
        title: 'Status',
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.type).toBe('SystemFieldRest')
      expect(result.systemType).toBe('status')
    })

    it('transforms radio field for server', () => {
      const field = {
        id: 3,
        type: 'radio',
        title: 'Radio',
        options: ['A', 'B'],
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.radioButtonField).toBe(true)
      expect(result.options).toEqual(['A', 'B'])
    })

    it('transforms DisplayFieldRest subType', () => {
      const field = {
        id: 4,
        type: 'section',
        inputType: 'section',
        title: 'Section',
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.type).toBe('DisplayFieldRest')
      expect(result.subType).toBe('section')
    })

    it('handles useOnPortal with groupIds', () => {
      const field = {
        id: 5,
        type: 'text',
        title: 'Field',
        useOnPortal: true,
        requesterGroups: [1, 2],
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.requesterViewOnly).toBe(true)
      expect(result.groupIds).toEqual([1, 2])
    })

    it('clears groupIds when useOnPortal is false', () => {
      const field = {
        id: 6,
        type: 'text',
        title: 'Field',
        useOnPortal: false,
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.groupIds).toEqual([])
    })

    it('uses question as name when question is set', () => {
      const field = {
        id: 7,
        type: 'text',
        title: 'Title',
        question: 'What is this?',
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.name).toBe('What is this?')
    })

    it('nullifies defaultValue when systemManagedField is true (non-string)', () => {
      const field = {
        id: 8,
        type: 'text',
        title: 'Field',
        defaultValue: 'some_val',
        attributes: { systemManagedField: true },
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.defaultValue).toBeNull()
    })

    it('keeps defaultValue when systemManagedField is "false" string', () => {
      const field = {
        id: 9,
        type: 'text',
        title: 'Field',
        defaultValue: 'some_val',
        attributes: { systemManagedField: 'false' },
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.defaultValue).toBe('some_val')
    })

    it('transforms pii field', () => {
      const field = {
        id: 10,
        type: 'text',
        title: 'PII',
        pii: true,
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.fieldPrivacyConfigRest).toEqual({ pii: true })
    })

    it('transforms api field for server', () => {
      const field = {
        id: 11,
        type: 'api',
        title: 'API',
        apiFieldDetails: {
          apiFieldType: 'rest',
          requestType: 'GET',
          url: 'http://test.com',
        },
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.fieldType).toBe('rest')
    })

    it('throws for unknown type', () => {
      expect(() =>
        transformFormFieldForServer({
          type: 'unknown',
          attributes: {},
          minLength: '0',
          maxLength: '0',
        })
      ).toThrow('is not defined')
    })
  })

  describe('isListField', () => {
    it('returns true for list field types', () => {
      expect(isListField('checkbox')).toBe(true)
      expect(isListField('radio')).toBe(true)
      expect(isListField('dropdown')).toBe(true)
      expect(isListField('multiSelectDropdown')).toBe(true)
    })

    it('returns false for non-list types', () => {
      expect(isListField('text')).toBe(false)
      expect(isListField('number')).toBe(false)
    })
  })

  describe('getAdditionalFieldProps', () => {
    it('returns options for list fields', () => {
      const result = getAdditionalFieldProps({
        type: 'dropdown',
        options: ['A', 'B'],
      })
      expect(result.options).toEqual([
        { key: 'A', text: 'A' },
        { key: 'B', text: 'B' },
      ])
    })

    it('returns options for dependent field', () => {
      const tree = [{ id: 1 }]
      const result = getAdditionalFieldProps({ type: 'dependent', tree })
      expect(result.options).toEqual(tree)
    })

    it('reads the decimal toggle on a currency field, same as on a number one', () => {
      expect(getAdditionalFieldProps({ type: 'currency', attributes: {} })).toEqual({
        allowDecimal: false,
      })
      expect(
        getAdditionalFieldProps({ type: 'currency', attributes: { allowDecimal: 'true' } })
      ).toEqual({ allowDecimal: true })
    })

    it('returns allowDecimal for number field', () => {
      const result = getAdditionalFieldProps({
        type: 'number',
        attributes: { allowDecimal: 'true' },
      })
      expect(result.allowDecimal).toBe(true)
    })

    it('returns empty for other types', () => {
      const result = getAdditionalFieldProps({ type: 'text' })
      expect(result).toEqual({})
    })

    // TFS-39761: custom datetime fields with "Allow Time" must surface time in filters.
    it('returns allowTime true for datetime field with raw string attribute', () => {
      const result = getAdditionalFieldProps({
        type: 'datetime',
        attributes: { allowTime: 'true' },
      })
      expect(result.allowTime).toBe(true)
    })

    it('returns allowTime true for datetime field with normalized boolean attribute', () => {
      const result = getAdditionalFieldProps({
        type: 'datetime',
        attributes: { allowTime: true },
      })
      expect(result.allowTime).toBe(true)
    })

    it('returns allowTime false for datetime field without allow time', () => {
      const result = getAdditionalFieldProps({
        type: 'datetime',
        attributes: { allowTime: 'false' },
      })
      expect(result.allowTime).toBe(false)
    })

    it('returns allowTime false for datetime field with no attributes', () => {
      const result = getAdditionalFieldProps({ type: 'datetime', attributes: {} })
      expect(result.allowTime).toBe(false)
    })
  })

  describe('buildDateOperators', () => {
    const keys = (list) => list.map((o) => o.key)

    it('keeps the full operator set when time selection is disabled', () => {
      expect(keys(buildDateOperators(false))).toEqual([
        'equal',
        'greater_than',
        'less_than',
        'between',
        'before',
        'after',
        'exactly_next',
        'exactly_last',
        'within_next',
        'within_last',
        'between_next',
        'between_last',
        'is_blank',
        'is_not_blank',
      ])
    })

    it('drops exactly_* and keeps equal when time is enabled', () => {
      expect(keys(buildDateOperators(true))).toEqual([
        'equal',
        'greater_than',
        'less_than',
        'between',
        'before',
        'after',
        'within_next',
        'within_last',
        'between_next',
        'between_last',
        'is_blank',
        'is_not_blank',
      ])
    })
  })

  describe('buildInputTypeForField', () => {
    it('returns dropdown for dropdown field', () => {
      expect(buildInputTypeForField({ type: 'dropdown' })).toBe('dropdown')
    })

    it('returns fieldReferenceType for system_field dropdown', () => {
      expect(
        buildInputTypeForField({
          type: 'dropdown',
          fieldResolutionType: 'system_field',
          fieldReferenceType: 'category',
        })
      ).toBe('category')
    })

    it('returns multiSelectDropdown for multiSelect', () => {
      expect(buildInputTypeForField({ type: 'multiSelectDropdown' })).toBe('multiSelectDropdown')
    })

    it('drives a currency field through the numeric input and a url field through text', () => {
      expect(buildInputTypeForField({ type: 'currency' })).toBe('number')
      expect(buildInputTypeForField({ type: 'url' })).toBe('text')
    })

    it('returns number for number field', () => {
      expect(buildInputTypeForField({ type: 'number' })).toBe('number')
    })

    it('drives rating and numeric scale (slider) fields through the numeric input', () => {
      expect(buildInputTypeForField({ type: 'rating' })).toBe('number')
      expect(buildInputTypeForField({ type: 'slider' })).toBe('number')
    })

    it('returns dependent for dependent field', () => {
      expect(buildInputTypeForField({ type: 'dependent' })).toBe('dependent')
    })

    it('returns fieldReferenceType for system_field dependent', () => {
      expect(
        buildInputTypeForField({
          type: 'dependent',
          fieldResolutionType: 'system_field',
          fieldReferenceType: 'location',
        })
      ).toBe('location')
    })

    it('returns date for datetime field', () => {
      expect(buildInputTypeForField({ type: 'datetime' })).toBe('date')
    })

    it('returns boolean for boolean field', () => {
      expect(buildInputTypeForField({ type: 'boolean' })).toBe('boolean')
    })

    it('returns richtextarea for richtextarea field', () => {
      expect(buildInputTypeForField({ type: 'richtextarea' })).toBe('richtextarea')
    })

    it('returns upload for upload field', () => {
      expect(buildInputTypeForField({ type: 'upload' })).toBe('upload')
    })

    it('returns text for unknown types', () => {
      expect(buildInputTypeForField({ type: 'unknown' })).toBe('text')
    })
  })

  describe('buildOperatorsForField', () => {
    it('returns tag + null_not_null for multiSelectDropdown', () => {
      const result = buildOperatorsForField({ type: 'multiSelectDropdown' })
      expect(result.length).toBeGreaterThan(0)
      expect(result.some((o) => o.value === 'any_member_or_all_members_exist')).toBe(true)
    })

    it('returns only empty / not-empty for an attachment field', () => {
      // An attachment holds files, not a comparable value; without this it fell through to the text
      // operators and offered contains / equals on a file list.
      const result = buildOperatorsForField({ type: 'upload' })
      expect(result.length).toBeGreaterThan(0)
      expect(result.every((o) => ['is_empty', 'is_not_empty'].includes(o.value ?? o.key))).toBe(
        true
      )
    })

    it('returns list for dependent', () => {
      const result = buildOperatorsForField({ type: 'dependent' })
      expect(result.some((o) => o.value === 'in')).toBe(true)
    })

    it('gives currency the numeric operators and url the text ones', () => {
      const currency = buildOperatorsForField({ type: 'currency' })
      expect(currency.map((o) => o.value)).toEqual(
        buildOperatorsForField({ type: 'number' }).map((o) => o.value)
      )
      const url = buildOperatorsForField({ type: 'url' })
      expect(url.some((o) => o.value === 'contains')).toBe(true)
      expect(url.some((o) => o.value === 'is_blank')).toBe(true)
    })

    it('returns list + blank_not_blank for dropdown', () => {
      const result = buildOperatorsForField({ type: 'dropdown' })
      expect(result.some((o) => o.value === 'in')).toBe(true)
      expect(result.some((o) => o.value === 'is_blank')).toBe(true)
    })

    it('returns number operators for number', () => {
      const result = buildOperatorsForField({ type: 'number' })
      expect(result.some((o) => o.value === 'equal')).toBe(true)
      expect(result.some((o) => o.value === 'between')).toBe(true)
    })

    it('returns date operators for datetime', () => {
      const result = buildOperatorsForField({ type: 'datetime' })
      expect(result.some((o) => o.value === 'equal')).toBe(true)
      expect(result.some((o) => o.value === 'before')).toBe(true)
    })

    it.each([['true'], [true]])(
      'returns date-time operators for datetime with allowTime %s',
      (allowTime) => {
        const result = buildOperatorsForField({ type: 'datetime', attributes: { allowTime } })
        expect(result.some((o) => o.value === 'equal')).toBe(true)
        expect(result.some((o) => o.value === 'exactly_next')).toBe(false)
        expect(result.some((o) => o.value === 'within_next')).toBe(true)
      }
    )

    it('returns the full operator set for datetime with allowTime disabled', () => {
      const result = buildOperatorsForField({
        type: 'datetime',
        attributes: { allowTime: 'false' },
      })
      expect(result.some((o) => o.value === 'equal')).toBe(true)
      expect(result.some((o) => o.value === 'exactly_next')).toBe(true)
      expect(result.some((o) => o.value === 'within_next')).toBe(true)
    })

    it('returns boolean operators for boolean', () => {
      const result = buildOperatorsForField({ type: 'boolean' })
      expect(result).toHaveLength(2)
    })

    it('returns text operators as default', () => {
      const result = buildOperatorsForField({ type: 'text' })
      expect(result.some((o) => o.value === 'contains')).toBe(true)
    })
  })

  describe('buildValueTypeForField', () => {
    it('returns long for datetime', () => {
      expect(buildValueTypeForField({ type: 'datetime' })).toBe('long')
    })

    it('returns double for number', () => {
      expect(buildValueTypeForField({ type: 'number' })).toBe('double')
    })

    it('returns double for currency and string for url', () => {
      expect(buildValueTypeForField({ type: 'currency' })).toBe('double')
      expect(buildValueTypeForField({ type: 'url' })).toBe('string')
    })

    it('returns long for dependent', () => {
      expect(buildValueTypeForField({ type: 'dependent' })).toBe('long')
    })

    it('returns boolean for boolean', () => {
      expect(buildValueTypeForField({ type: 'boolean' })).toBe('boolean')
    })

    it('returns long for system_field dropdown', () => {
      expect(
        buildValueTypeForField({
          type: 'dropdown',
          fieldResolutionType: 'system_field',
        })
      ).toBe('long')
    })

    it('returns string for user_defined dropdown', () => {
      expect(
        buildValueTypeForField({ type: 'dropdown', fieldResolutionType: 'user_defined' })
      ).toBe('string')
    })

    it('returns string for text', () => {
      expect(buildValueTypeForField({ type: 'text' })).toBe('string')
    })
  })

  describe('transformSystemFieldSupportedData', () => {
    it('transforms system field supported data', () => {
      const result = transformSystemFieldSupportedData({
        displayName: 'Status',
        hideSupported: true,
        paramName: 'statusId',
        type: 'system',
      })
      expect(result.displayName).toBe('Status')
      expect(result.hideSupported).toBe(true)
      expect(result.paramName).toBe('statusId')
      expect(result.type).toBe('system')
    })
  })

  describe('fieldResolutionTypeOptions', () => {
    it('returns two options', () => {
      const options = fieldResolutionTypeOptions()
      expect(options).toHaveLength(2)
      expect(options[0].key).toBe('user_defined')
      expect(options[1].key).toBe('system_field')
    })
  })

  describe('ratingTypeOptions', () => {
    it('returns three options', () => {
      const options = ratingTypeOptions()
      expect(options).toHaveLength(3)
      expect(options[0].key).toBe('star')
      expect(options[1].key).toBe('emoji')
      expect(options[2].key).toBe('custom')
    })
  })

  describe('buildOperatorsForField - additional branches', () => {
    it('returns tag + null_not_null for checkbox', () => {
      const result = buildOperatorsForField({ type: 'checkbox' })
      expect(result.some((o) => o.value === 'any_member_or_all_members_exist')).toBe(true)
      expect(result.some((o) => o.value === 'is_null')).toBe(true)
    })

    it('returns list + blank_not_blank for radio', () => {
      const result = buildOperatorsForField({ type: 'radio' })
      expect(result.some((o) => o.value === 'in')).toBe(true)
      expect(result.some((o) => o.value === 'is_blank')).toBe(true)
    })
  })

  describe('buildValueTypeForField - additional branches', () => {
    it('returns long for system_field multiSelectDropdown', () => {
      expect(
        buildValueTypeForField({ type: 'multiSelectDropdown', fieldResolutionType: 'system_field' })
      ).toBe('long')
    })

    it('returns string for user_defined multiSelectDropdown', () => {
      expect(
        buildValueTypeForField({ type: 'multiSelectDropdown', fieldResolutionType: 'user_defined' })
      ).toBe('string')
    })
  })

  describe('transformField - additional branches', () => {
    it('sets requesterRequired to field.required for non-portal modules', () => {
      const field = {
        id: 1,
        type: 'TextFieldRest',
        name: 'Field',
        attributes: {},
        required: true,
        requesterRequired: false,
      }
      const result = transformField(field, 'incident')
      expect(result.requesterRequired).toBe(true)
    })

    it('sets requesterRequired to field.requesterRequired for portal modules', () => {
      const field = {
        id: 1,
        type: 'TextFieldRest',
        name: 'Field',
        attributes: {},
        required: true,
        requesterRequired: false,
      }
      const result = transformField(field, 'request')
      expect(result.requesterRequired).toBe(false)
    })

    it('sets assetCiTypeName to undefined when only one field with same name', () => {
      const field = {
        id: 1,
        type: 'TextFieldRest',
        name: 'Unique Field',
        attributes: {},
      }
      const sameNameFieldsMap = { 'Unique Field': { total: 1, 1: 'AssetType' } }
      const result = transformField(field, 'request', sameNameFieldsMap)
      expect(result.assetCiTypeName).toBeUndefined()
    })

    it('sets assetCiTypeName when multiple fields have same name', () => {
      const field = {
        id: 1,
        type: 'TextFieldRest',
        name: 'Shared Field',
        attributes: {},
      }
      const sameNameFieldsMap = { 'Shared Field': { total: 2, 1: 'LaptopType' } }
      const result = transformField(field, 'request', sameNameFieldsMap)
      expect(result.assetCiTypeName).toBe('LaptopType')
    })

    it('transforms dependent field with tree', () => {
      const field = {
        id: 1,
        type: 'DependentFieldRest',
        name: 'Dependent',
        attributes: {},
        tree: [{ node: { objOrder: 1, id: 1, name: 'Option A' }, children: [] }],
        fieldResolutionType: 'user_defined',
        fieldReferenceType: null,
      }
      const result = transformField(field, 'request')
      expect(result.type).toBe('dependent')
      expect(result.tree).toBeDefined()
      expect(result.fieldResolutionType).toBe('user_defined')
    })

    it('transforms BooleanFieldRest', () => {
      const field = {
        id: 1,
        type: 'BooleanFieldRest',
        name: 'Boolean',
        attributes: {},
      }
      const result = transformField(field, 'request')
      expect(result.type).toBe('boolean')
    })

    it('transforms SliderFieldRest', () => {
      const field = {
        id: 1,
        type: 'SliderFieldRest',
        name: 'Slider',
        attributes: {},
      }
      const result = transformField(field, 'request')
      expect(result.type).toBe('slider')
    })

    it('transforms CheckBoxFieldRest with options', () => {
      const field = {
        id: 1,
        type: 'CheckBoxFieldRest',
        name: 'Checkbox',
        attributes: {},
        options: ['A', 'B'],
      }
      const result = transformField(field, 'request')
      expect(result.type).toBe('checkbox')
      expect(result.options).toEqual(['A', 'B'])
    })

    it('pii is undefined when fieldPrivacyConfigRest is absent', () => {
      const field = {
        id: 1,
        type: 'TextFieldRest',
        name: 'Field',
        attributes: {},
      }
      const result = transformField(field, 'request')
      expect(result.pii).toBeUndefined()
    })
  })

  describe('transformFormFieldForServer - additional branches', () => {
    it('handles dropdown with fieldResolutionType', () => {
      const field = {
        id: 1,
        type: 'dropdown',
        title: 'Dropdown',
        options: ['A'],
        fieldResolutionType: 'system_field',
        fieldReferenceType: 'category',
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.fieldResolutionType).toBe('system_field')
      expect(result.fieldReferenceType).toBe('category')
    })

    it('handles dependent with tree', () => {
      const field = {
        id: 1,
        type: 'dependent',
        title: 'Dep',
        tree: [{ id: 1 }],
        fieldResolutionType: 'user_defined',
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.tree).toBeDefined()
      expect(result.fieldResolutionType).toBe('user_defined')
    })

    it('includes stage when present', () => {
      const field = {
        id: 1,
        type: 'text',
        title: 'Field',
        stage: 'draft',
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.stage).toBe('draft')
    })

    it('handles useOnPortal absent (no requesterViewOnly or groupIds)', () => {
      const field = {
        id: 1,
        type: 'text',
        title: 'Field',
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result).not.toHaveProperty('requesterViewOnly')
      expect(result).not.toHaveProperty('groupIds')
    })

    it('handles pii absent (no fieldPrivacyConfigRest)', () => {
      const field = {
        id: 1,
        type: 'text',
        title: 'Field',
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result).not.toHaveProperty('fieldPrivacyConfigRest')
    })

    it('nullifies defaultValue when not present', () => {
      const field = {
        id: 1,
        type: 'text',
        title: 'Field',
        defaultValue: null,
        attributes: {},
        minLength: '0',
        maxLength: '0',
      }
      const result = transformFormFieldForServer(field)
      expect(result.defaultValue).toBeNull()
    })
  })

  describe('transformForm', () => {
    it('transforms form with fields', () => {
      const form = {
        id: 1,
        archived: false,
        name: 'Test Form',
        refModel: 'request',
        fieldList: [
          {
            id: 10,
            type: 'TextFieldRest',
            name: 'Field 1',
            attributes: {},
            orderInField: 1,
          },
          {
            id: 11,
            type: 'SystemFieldRest',
            systemType: 'status',
            name: 'Status',
            attributes: {},
            orderInField: 2,
          },
        ],
      }
      const result = transformForm(form)
      expect(result.id).toBe(1)
      expect(result.name).toBe('Test Form')
      expect(result.moduleName).toBe('request')
      expect(result.fields).toBeDefined()
      expect(result.systemFields).toContain('status')
    })

    it('handles missing fieldList', () => {
      const form = { id: 2, name: 'Empty Form', refModel: 'request' }
      const result = transformForm(form)
      expect(result.fields).toEqual([])
      expect(result.systemFields).toEqual([])
    })
  })
})

describe('filterFieldsByTitle / countLeafFields', () => {
  const FIELDS = [
    { id: 'a', title: 'Request Namer', type: 'text' },
    {
      id: 's1',
      title: 'Asset Other Info',
      type: 'section',
      fields: [
        { id: 'b', title: 'Used By This asset', type: 'text' },
        { id: 'c', title: 'Note', type: 'textarea' },
      ],
    },
  ]

  it('returns the list untouched for a blank query', () => {
    expect(filterFieldsByTitle(FIELDS, '  ')).toBe(FIELDS)
  })

  it('keeps matching loose fields', () => {
    expect(filterFieldsByTitle(FIELDS, 'NAMER').map((f) => f.id)).toEqual(['a'])
  })

  it('narrows a section to its matching children instead of dropping it', () => {
    const out = filterFieldsByTitle(FIELDS, 'note')
    expect(out).toHaveLength(1)
    expect(out[0].fields.map((f) => f.id)).toEqual(['c'])
  })

  it('keeps a whole section when the section title matches', () => {
    expect(filterFieldsByTitle(FIELDS, 'other info')[0].fields).toHaveLength(2)
  })

  it('sidebarCustomFieldSplit answers both cards from one search-filtered pass', () => {
    const isPinned = (key) => key === 'custom:c'
    const pinnedKeys = ['custom:c', 'custom:zzz']
    // No search: 'c' is pinned (and present), a+b stay in the fields card.
    expect(sidebarCustomFieldSplit(FIELDS, { searchQuery: '', pinnedKeys, isPinned })).toEqual({
      pinnedKeys: ['custom:c'],
      unpinnedCount: 2,
    })
    // Search hits only 'Note' (c): pinned still matches, fields card empties.
    expect(sidebarCustomFieldSplit(FIELDS, { searchQuery: 'note', pinnedKeys, isPinned })).toEqual({
      pinnedKeys: ['custom:c'],
      unpinnedCount: 0,
    })
    // Search hits only 'a': pinned side empties, one unpinned row remains.
    expect(sidebarCustomFieldSplit(FIELDS, { searchQuery: 'namer', pinnedKeys, isPinned })).toEqual(
      {
        pinnedKeys: [],
        unpinnedCount: 1,
      }
    )
  })

  it('filterLeafFields keeps leaves by predicate and drops a section left empty', () => {
    expect(filterLeafFields(FIELDS, (f) => f.id === 'c')).toEqual([
      { ...FIELDS[1], fields: [FIELDS[1].fields[1]] },
    ])
    expect(filterLeafFields(FIELDS, (f) => f.id === 'a')).toEqual([FIELDS[0]])
    expect(filterLeafFields(FIELDS, () => false)).toEqual([])
  })

  it('counts leaves inside sections, not the section itself', () => {
    expect(countLeafFields(FIELDS)).toBe(3)
    expect(countLeafFields([])).toBe(0)
  })
})

describe('hasChangedValues', () => {
  it('ignores keys whose values are equal', () => {
    expect(hasChangedValues({ 1: 'a', 2: [1] }, { 1: 'a', 2: [1] }, [1, 2])).toBe(false)
  })

  it('treats every kind of blank as equal', () => {
    expect(hasChangedValues({ 1: '', 2: [], 3: null }, { 2: undefined }, [1, 2, 3])).toBe(false)
  })

  it('reports a changed, filled or cleared value', () => {
    expect(hasChangedValues({ 1: 'b' }, { 1: 'a' }, [1])).toBe(true)
    expect(hasChangedValues({ 1: 'a' }, {}, [1])).toBe(true)
    expect(hasChangedValues({ 1: '' }, { 1: 'a' }, [1])).toBe(true)
  })

  it('only looks at the given keys', () => {
    expect(hasChangedValues({ 1: 'b', 2: 'x' }, { 1: 'a' }, [2])).toBe(true)
    expect(hasChangedValues({ 1: 'b' }, { 1: 'a' }, [])).toBe(false)
  })
})

describe('changedCustomFieldPatch', () => {
  it('keeps only changed values and echoes fieldValueDetails whole', () => {
    const resource = { fieldValueDetails: { 1: 'a', 2: 'b' } }
    expect(changedCustomFieldPatch(resource, { 1: 'a', 2: 'z' })).toEqual({
      2: 'z',
      fieldValueDetails: { 1: 'a', 2: 'b' },
    })
  })

  it('copes with a record that has no custom values yet', () => {
    expect(changedCustomFieldPatch({}, { 3: 'x' })).toEqual({ 3: 'x', fieldValueDetails: {} })
  })
})

describe('isPinnableCustomField', () => {
  it('accepts value-bearing custom fields', () => {
    expect(isPinnableCustomField({ type: 'text' })).toBe(true)
    expect(isPinnableCustomField({ type: 'dropdown' })).toBe(true)
  })

  it.each(['section', 'label', 'spacer'])('rejects the %s layout type', (type) => {
    expect(isPinnableCustomField({ type })).toBe(false)
  })

  it('rejects system fields', () => {
    expect(isPinnableCustomField({ type: 'text', isSystemField: true })).toBe(false)
  })
})

describe('applyCustomFieldPin', () => {
  const FIELDS = [
    { id: 'a', type: 'text' },
    {
      id: 's',
      type: 'section',
      fields: [
        { id: 'b', type: 'text' },
        { id: 'c', type: 'text' },
      ],
    },
  ]
  const isPinned = (key) => key === 'custom:c'

  it('is the identity without a pin context', () => {
    expect(applyCustomFieldPin(FIELDS, null)).toBe(FIELDS)
  })

  it('keeps only pinned leaves in pinned mode and drops emptied sections', () => {
    const out = applyCustomFieldPin(FIELDS, { mode: 'pinned', isPinned })
    expect(out).toHaveLength(1)
    expect(out[0].fields.map((f) => f.id)).toEqual(['c'])
  })

  it('keeps only unpinned leaves in unpinned mode', () => {
    const out = applyCustomFieldPin(FIELDS, { mode: 'unpinned', isPinned })
    expect(out.map((f) => f.id)).toEqual(['a', 's'])
    expect(out[1].fields.map((f) => f.id)).toEqual(['b'])
  })
})

describe('customFieldValue / filterFieldsByValueFilter', () => {
  const FIELDS = [
    { id: 1, type: 'text', required: true },
    { id: 2, type: 'text' },
    { id: 's', type: 'section', fields: [{ id: 3, type: 'text' }] },
  ]
  const resource = { fieldValueDetails: { 1: 'x', 2: '' }, 3: 'spread' }

  it('reads fieldValueDetails first, then the value spread onto the record', () => {
    expect(customFieldValue(resource, { id: 1 })).toBe('x')
    expect(customFieldValue(resource, { id: 3 })).toBe('spread')
    expect(customFieldValue(undefined, { id: 1 })).toBeUndefined()
  })

  it('returns the list untouched for no filter or "all"', () => {
    expect(filterFieldsByValueFilter(FIELDS, undefined, resource)).toBe(FIELDS)
    expect(filterFieldsByValueFilter(FIELDS, 'all', resource)).toBe(FIELDS)
  })

  it('keeps filled fields, resolving section children', () => {
    const out = filterFieldsByValueFilter(FIELDS, 'filled', resource)
    expect(out.map((f) => f.id)).toEqual([1, 's'])
  })

  it('keeps empty fields', () => {
    expect(filterFieldsByValueFilter(FIELDS, 'empty', resource).map((f) => f.id)).toEqual([2])
  })

  it('uses the field asterisk for required, or a host-supplied predicate', () => {
    expect(filterFieldsByValueFilter(FIELDS, 'required', resource).map((f) => f.id)).toEqual([1])
    const out = filterFieldsByValueFilter(FIELDS, 'required', resource, (f) => f.id === 3)
    expect(out.map((f) => f.id)).toEqual(['s'])
  })
})
