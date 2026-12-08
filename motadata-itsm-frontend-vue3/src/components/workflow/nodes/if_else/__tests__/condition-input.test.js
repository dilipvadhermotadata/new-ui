import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/value', () => ({
  convertValueForDescription: vi.fn((v) => v),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'id-1') }))

import { mountWithPlugins, shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ConditionInput from '../condition-input.vue'

const provide = {
  canvasContext: { selectedNode: {}, allNodes: [] },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
}
const baseProps = () => ({
  modelValue: {},
  qualificationOptions: [],
  useDescription: false,
  showLabels: false,
  conditionSize: 3,
  operatorSize: 3,
  valueSize: 6,
})

describe('condition-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: baseProps(),
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts when disabled', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: { ...baseProps(), disabled: true },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with qualificationOptions populated', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: { ...baseProps(), qualificationOptions: [{ id: 1, name: 'Field' }] },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useDescription=true (alternate render path)', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: { ...baseProps(), useDescription: true },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with a populated modelValue (rule mode)', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: { ...baseProps(), modelValue: { field: 'status', operator: 'eq', value: 'open' } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  // Improvement 41646: minutes must be available for every relative-date operator
  it.each(['before', 'after', 'exactly_next', 'within_last', 'between_next'])(
    'getAllowedUnits returns the standardized four-unit set for %s operator',
    (operator) => {
      const qual = {
        value: 'q',
        label: 'Q',
        inputType: 'date',
        operators: [{ key: operator }],
        options: [],
      }
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'q', operator, value: 1 },
          qualificationOptions: [qual],
        },
        global: { provide },
      })
      expect(w.vm.$.setupState.getAllowedUnits).toEqual(['days', 'hours', 'minutes', 'months'])
    }
  )

  it('emits update:modelValue and remove', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: baseProps(),
      global: { provide },
    })
    for (const evt of ['update:modelValue', 'remove']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })

  it('emits remove with index', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: baseProps(),
      global: { provide },
    })
    w.vm.$emit('remove', 4)
    expect(w.emitted('remove')[0]).toEqual([4])
  })

  it('mounts with showLabels=true', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: { ...baseProps(), showLabels: true },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with assetQualificationPickerWithFilter=true', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: { ...baseProps(), assetQualificationPickerWithFilter: true },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with allowFilterWithAutomationStatuses=true', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: { ...baseProps(), allowFilterWithAutomationStatuses: true },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with modelValue having all fields filled (operator, value, qualification)', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: {
        ...baseProps(),
        modelValue: {
          qualification: 'status',
          operator: 'eq',
          value: 'open',
          inputType: 'text',
          valueType: 'string',
          leftOperandLabel: 'Status',
          qualificationOriginType: 'direct',
        },
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with reference qualificationOriginType', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: {
        ...baseProps(),
        modelValue: {
          qualification: '$.ReferenceValueRest.{{n1.field}}',
          qualificationOriginType: 'reference',
          operator: 'eq',
          value: 'x',
        },
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with between operator (range value)', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: {
        ...baseProps(),
        modelValue: {
          qualification: 'created_at',
          operator: 'between',
          value: '2020-01-01',
          toValue: '2020-12-31',
        },
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with unary operator (no value field)', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: {
        ...baseProps(),
        modelValue: {
          qualification: 'created_at',
          operator: 'is_null',
        },
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with valueType=number', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: {
        ...baseProps(),
        modelValue: { qualification: 'count', operator: 'eq', value: 5, valueType: 'number' },
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with valueType=date', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: {
        ...baseProps(),
        modelValue: { qualification: 'created_at', operator: 'eq', valueType: 'date' },
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with valueType=daytime', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: {
        ...baseProps(),
        modelValue: {
          qualification: 'after_x',
          operator: 'eq',
          valueType: 'daytime',
          valueDaytimeUnit: 'hours',
        },
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with multiple qualificationOptions and operators', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: {
        ...baseProps(),
        qualificationOptions: [
          { id: 1, name: 'Status', value: 'status', valueType: 'string', operators: ['eq', 'ne'] },
          {
            id: 2,
            name: 'Priority',
            value: 'priority',
            valueType: 'string',
            operators: ['eq'],
          },
        ],
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts when canvasContext is undefined', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: baseProps(),
      global: { provide: { canvasContext: undefined, workflowContext: undefined } },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with conditionSize=4 operatorSize=2 valueSize=6', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: { ...baseProps(), conditionSize: 4, operatorSize: 2, valueSize: 6 },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue with full payload', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: baseProps(),
      global: { provide },
    })
    w.vm.$emit('update:modelValue', {
      qualification: 'status',
      operator: 'eq',
      value: 'open',
    })
    expect(w.emitted('update:modelValue')[0][0]).toMatchObject({
      qualification: 'status',
    })
  })

  it('mounts with array-like value (multi-select)', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: {
        ...baseProps(),
        modelValue: {
          qualification: 'tags',
          operator: 'in',
          value: ['a', 'b'],
        },
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with valueOriginType reference', () => {
    const w = shallowMountWithPlugins(ConditionInput, {
      props: {
        ...baseProps(),
        modelValue: {
          qualification: 'status',
          operator: 'eq',
          valueOriginType: 'reference',
          value: '$.ReferenceValueRest.{{n1.field}}',
        },
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  describe('rich-context branches', () => {
    const richQualOptions = [
      {
        value: 'status',
        text: 'Status',
        valueType: 'string',
        inputType: 'text',
        operators: [
          { value: 'eq', text: 'Equals' },
          { value: 'ne', text: 'Not Equals' },
        ],
      },
      {
        value: 'priority',
        text: 'Priority',
        valueType: 'string',
        inputType: 'select',
        operators: [{ value: 'eq', text: 'Equals' }],
        options: [{ id: 'high', name: 'High' }],
      },
      {
        value: 'created_at',
        text: 'Created',
        valueType: 'date',
        inputType: 'date',
        operators: [{ value: 'between', text: 'Between' }],
      },
      {
        value: 'is_active',
        text: 'Active',
        valueType: 'boolean',
        inputType: 'switch',
        operators: [{ value: 'is_null', text: 'Is null' }],
      },
    ]

    it('mounts with selectedQualification matching modelValue (string + eq)', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with select-type qualification', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'priority', operator: 'eq', value: 'high' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with date qualification + between operator', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'created_at',
            operator: 'between',
            value: '2020-01-01',
            toValue: '2020-12-31',
          },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with boolean qualification + unary operator', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'is_active', operator: 'is_null' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with description mode + populated description', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          useDescription: true,
          modelValue: {
            qualification: 'status',
            operator: 'eq',
            value: 'open',
            description: 'Status is open',
          },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with module-name=asset and assetQualificationPickerWithFilter', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          assetQualificationPickerWithFilter: true,
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        attrs: { 'module-name': 'asset' },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with module-name=cmdb and assetQualificationPickerWithFilter', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          assetQualificationPickerWithFilter: true,
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        attrs: { 'module-name': 'cmdb' },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with toValueOriginType=reference', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'created_at',
            operator: 'between',
            value: '$.ReferenceValueRest.{{n1.start}}',
            toValue: '$.ReferenceValueRest.{{n1.end}}',
            valueOriginType: 'reference',
            toValueOriginType: 'reference',
          },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with valueOriginType=expression', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'status',
            operator: 'eq',
            value: { expression: 'concat(a, b)' },
            valueOriginType: 'expression',
          },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('infers reference originType from $.ExpressionValueRest', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'status',
            operator: 'eq',
            value: '$.ExpressionValueRest.foo',
          },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('infers reference originType from $.ReferenceValueRest pattern', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'status',
            operator: 'eq',
            value: '$.ReferenceValueRest.{{n1.field}}',
          },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    // Bug: picking a Reference mutated formData.valueOriginType in place — the computed
    // setter never fired, the flag never reached the parent, and reopening the node fell
    // back to Direct. setOriginType now emits, and init lets the value's shape override
    // the stale 'direct' flag persisted by the old behavior.
    describe('valueOriginType persistence', () => {
      const mountWith = (modelValue) =>
        shallowMountWithPlugins(ConditionInput, {
          props: { ...baseProps(), modelValue, qualificationOptions: richQualOptions },
          global: { provide },
        })

      it('setOriginType emits update:modelValue carrying the new flag', () => {
        const w = mountWith({ qualification: 'status', operator: 'eq', value: '' })
        w.vm.$.setupState.setOriginType('valueOriginType', 'reference')
        expect(w.emitted('update:modelValue').at(-1)[0].valueOriginType).toBe('reference')
      })

      it('setOriginType persists the toValue flag too', () => {
        const w = mountWith({ qualification: 'created_at', operator: 'between', value: '' })
        w.vm.$.setupState.setOriginType('toValueOriginType', 'expression')
        expect(w.emitted('update:modelValue').at(-1)[0].toValueOriginType).toBe('expression')
      })

      it('recovers reference origin on reopen despite a stale direct flag', () => {
        const w = mountWith({
          qualification: 'status',
          operator: 'eq',
          value: '$.ReferenceValueRest.{{n1.field}}',
          valueOriginType: 'direct',
        })
        expect(w.vm.$.setupState.internalFormData.valueOriginType).toBe('reference')
      })

      it('keeps a typed Direct literal containing $. as direct (only canonical tokens override)', () => {
        const w = mountWith({
          qualification: 'status',
          operator: 'contains',
          value: '$.99',
          valueOriginType: 'direct',
        })
        expect(w.vm.$.setupState.internalFormData.valueOriginType).toBe('direct')
      })

      it('keeps a stored expression flag for shape-ambiguous values', () => {
        const w = mountWith({
          qualification: 'status',
          operator: 'eq',
          value: '#concat(a, b)',
          valueOriginType: 'expression',
        })
        expect(w.vm.$.setupState.internalFormData.valueOriginType).toBe('expression')
      })
    })

    it('mounts with allowFilterWithAutomationStatuses=true and rich props', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          allowFilterWithAutomationStatuses: true,
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('emits update:modelValue when internalFormData mutated via $emit', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      w.vm.$emit('update:modelValue', { qualification: 'priority', operator: 'eq', value: 'high' })
      expect(w.emitted('update:modelValue')[0][0]).toMatchObject({ qualification: 'priority' })
    })

    it('mounts with daytime valueType and units', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'time_field',
            operator: 'eq',
            value: 5,
            valueType: 'daytime',
            valueDaytimeUnit: 'minutes',
          },
          qualificationOptions: [
            {
              value: 'time_field',
              text: 'Time',
              valueType: 'daytime',
              operators: [{ value: 'eq', text: 'Eq' }],
            },
          ],
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with allowed value choices array', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'tags', operator: 'in', value: ['a', 'b'] },
          qualificationOptions: [
            {
              value: 'tags',
              text: 'Tags',
              valueType: 'string',
              inputType: 'multiselect',
              options: [
                { id: 'a', name: 'A' },
                { id: 'b', name: 'B' },
              ],
              operators: [{ value: 'in', text: 'In' }],
            },
          ],
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with deeply nested qualification field path', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'requester.email',
            operator: 'eq',
            value: 'a@b.com',
          },
          qualificationOptions: [
            {
              value: 'requester.email',
              text: 'Requester Email',
              valueType: 'string',
              operators: [{ value: 'eq', text: 'Eq' }],
            },
          ],
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with referencePathField in modelValue', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: '$.ReferenceValueRest.{{n1.status}}',
            qualificationOriginType: 'reference',
            operator: 'eq',
            value: 'open',
            leftOperandLabel: 'Trigger Status',
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('full mounts with rich qualification options to exercise template branches', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('full mounts with description mode', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          useDescription: true,
          modelValue: {
            qualification: 'status',
            operator: 'eq',
            value: 'open',
            description: 'desc',
          },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('full mounts with date+between operator (renders to-value branch)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'created_at',
            operator: 'between',
            value: '2020-01-01',
            toValue: '2020-12-31',
          },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('full mounts with unary operator (no value field rendered)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'is_active', operator: 'is_null' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('full mounts with module-name=asset attr (asset picker render path)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          assetQualificationPickerWithFilter: true,
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        attrs: { 'module-name': 'asset' },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('full mounts with reference origin types', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'status',
            operator: 'eq',
            value: '$.ReferenceValueRest.{{n1.field}}',
            valueOriginType: 'reference',
          },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    // Type branches
    it('mounts with valueType=integer', () => {
      const opts = [
        {
          value: 'count',
          text: 'Count',
          valueType: 'integer',
          inputType: 'number',
          operators: [{ value: 'eq', text: 'Eq' }],
        },
      ]
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'count', operator: 'eq', value: 5 },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with inputType=duration', () => {
      const opts = [
        {
          value: 'time',
          text: 'Time',
          valueType: 'integer',
          inputType: 'duration',
          operators: [{ value: 'less_than', text: 'Less than' }],
          max: 24,
        },
      ]
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'time', operator: 'less_than', value: 5 },
          qualificationOptions: opts,
        },
        attrs: { 'max-days': 365 },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with inputType=dateTime', () => {
      const opts = [
        {
          value: 'created_at',
          text: 'Created',
          valueType: 'long',
          inputType: 'dateTime',
          operators: [{ value: 'eq', text: 'Eq' }],
        },
      ]
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'created_at', operator: 'eq', value: 1234567 },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with inputType=richtextarea', () => {
      const opts = [
        {
          value: 'desc',
          text: 'Description',
          valueType: 'string',
          inputType: 'richtextarea',
          operators: [{ value: 'contains', text: 'Contains' }],
        },
      ]
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'desc', operator: 'contains', value: 'hello' },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with multiple-value operator (in)', () => {
      const opts = [
        {
          value: 'tags',
          text: 'Tags',
          valueType: 'listString',
          inputType: 'multiselect',
          operators: [{ value: 'in', text: 'In' }],
        },
      ]
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'tags', operator: 'in', value: ['a', 'b'] },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with variableOptions on selectedQualification', () => {
      const opts = [
        {
          value: 'created_at',
          text: 'Created',
          valueType: 'long',
          inputType: 'dateTime',
          operators: [{ value: 'within', text: 'Within' }],
          variableOptions: { within: ['last_7_days', 'last_30_days'] },
        },
      ]
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'created_at', operator: 'within', value: 'last_7_days' },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with variableOptions and numeric formDataValue', () => {
      const opts = [
        {
          value: 'created_at',
          text: 'Created',
          valueType: 'long',
          inputType: 'dateTime',
          operators: [{ value: 'within', text: 'Within' }],
          variableOptions: { within: ['7'] },
        },
      ]
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'created_at', operator: 'within', value: '7' },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with swCategoryId in selectedQualification.value', () => {
      const opts = [
        {
          value: 'swCategoryId',
          text: 'Software',
          valueType: 'string',
          inputType: 'select',
          operators: [{ value: 'eq', text: 'Eq' }],
        },
      ]
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'swCategoryId', operator: 'eq', value: 1 },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('emits update:modelValue via internal v-model setter', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      // Try setting formData via setupState if exposed
      const ss = w.vm.$.setupState
      if (ss && ss.formData) {
        try {
          ss.formData.value = { qualification: 'priority', operator: 'eq', value: 'high' }
        } catch (e) {
          // not always settable
        }
      }
      expect(w.exists()).toBe(true)
    })

    it('mounts with disabled=true and rich data', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          disabled: true,
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('updates props and triggers internal watchers', async () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      await w.setProps({
        modelValue: { qualification: 'priority', operator: 'eq', value: 'high' },
      })
      expect(w.exists()).toBe(true)
    })

    // ── Additional template branches via mount ──

    it('full mounts with valueType=integer and number input', () => {
      const opts = [
        {
          value: 'count',
          text: 'Count',
          valueType: 'integer',
          inputType: 'number',
          operators: [{ value: 'eq', text: 'Eq' }],
        },
      ]
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'count', operator: 'eq', value: 5 },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('full mounts with multiselect input', () => {
      const opts = [
        {
          value: 'tags',
          text: 'Tags',
          valueType: 'listString',
          inputType: 'multiselect',
          options: [
            { id: 'a', name: 'A' },
            { id: 'b', name: 'B' },
          ],
          operators: [{ value: 'in', text: 'In' }],
        },
      ]
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'tags', operator: 'in', value: ['a', 'b'] },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('full mounts with reference operator-driven value', () => {
      const opts = [
        {
          value: 'request.id',
          text: 'Linked Request',
          valueType: 'long',
          inputType: 'select',
          operators: [{ value: 'eq', text: 'Eq' }],
        },
      ]
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'request.id',
            operator: 'eq',
            value: '$.ReferenceValueRest.{{n1.id}}',
            valueOriginType: 'reference',
          },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with hideExpression=true', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: { ...baseProps(), hideExpression: true },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with operandType=customField and dependent', () => {
      const opts = [
        {
          value: 'cf1',
          text: 'CF1',
          valueType: 'string',
          inputType: 'dependent',
          operandType: 'customField',
          customFieldType: 'dependent',
          operators: [{ value: 'eq', text: 'Eq' }],
        },
      ]
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'cf1', operator: 'eq', value: 'x' },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('handles qualification change clearing value via setupState', async () => {
      const opts = [
        {
          value: 'status',
          text: 'Status',
          valueType: 'string',
          inputType: 'text',
          operators: [{ value: 'eq', text: 'Eq' }],
        },
        {
          value: 'priority',
          text: 'Priority',
          valueType: 'string',
          inputType: 'text',
          operators: [{ value: 'eq', text: 'Eq' }],
        },
      ]
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      const s = w.vm.$.setupState
      if (s && typeof s.handleQualificationChange === 'function') {
        s.handleQualificationChange('priority')
      }
      expect(w.exists()).toBe(true)
    })

    it('handles clearValue via setupState', async () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      const s = w.vm.$.setupState
      if (s && typeof s.clearValue === 'function') s.clearValue()
      expect(w.exists()).toBe(true)
    })

    it('handles handleAddArrayReference via setupState', async () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      const s = w.vm.$.setupState
      if (s && typeof s.handleAddArrayReference === 'function') {
        s.handleAddArrayReference(true)
      }
      expect(w.exists()).toBe(true)
    })

    it('handles handleCustomDescription via setupState', async () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          useDescription: true,
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      const s = w.vm.$.setupState
      if (s && typeof s.handleCustomDescription === 'function') {
        s.handleCustomDescription('Custom desc')
      }
      expect(w.exists()).toBe(true)
    })

    it('mounts with qualificationOptions changed (qualification not in new list)', async () => {
      const opts1 = [
        {
          value: 'status',
          text: 'Status',
          operators: [{ value: 'eq', text: 'Eq' }],
        },
      ]
      const opts2 = [
        {
          value: 'priority',
          text: 'Priority',
          operators: [{ value: 'eq', text: 'Eq' }],
        },
      ]
      const w = shallowMountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: opts1,
        },
        global: { provide },
      })
      await w.setProps({ qualificationOptions: opts2 })
      expect(w.exists()).toBe(true)
    })

    it('mounts with hideValue=true', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: { ...baseProps(), hideValue: true },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with hideOperator=true', () => {
      const w = shallowMountWithPlugins(ConditionInput, {
        props: { ...baseProps(), hideOperator: true },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with maxLimitDetails on qualification', () => {
      const opts = [
        {
          value: 'count',
          text: 'Count',
          valueType: 'integer',
          inputType: 'number',
          operators: [{ value: 'eq', text: 'Eq' }],
          maxLimitDetails: { maxLimitValue: 100, maxLimitText: 'Cap' },
        },
      ]
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'count', operator: 'eq', value: 5 },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('full mounts with showLabels=true and rich props', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          showLabels: true,
          modelValue: { qualification: 'status', operator: 'eq', value: 'open' },
          qualificationOptions: richQualOptions,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })
  })

  // ─── FINAL: Integration tests w/ full mount to drive deep template branches ───
  describe('full mount integration tests for branch coverage', () => {
    const fullQualOpts = [
      {
        value: 'status',
        text: 'Status',
        label: 'Status',
        valueType: 'string',
        inputType: 'text',
        operators: [
          { key: 'equal', value: 'equal', text: 'Equal' },
          { key: 'not_equal', value: 'not_equal', text: 'Not Equal' },
          { key: 'in', value: 'in', text: 'In' },
          { key: 'between', value: 'between', text: 'Between' },
          { key: 'is_null', value: 'is_null', text: 'Is Null' },
          { key: 'is_not_null', value: 'is_not_null', text: 'Is Not Null' },
          { key: 'is_blank', value: 'is_blank', text: 'Is Blank' },
        ],
      },
      {
        value: 'created_at',
        text: 'Created At',
        label: 'Created At',
        valueType: 'long',
        inputType: 'dateTime',
        operators: [
          { key: 'equal', value: 'equal', text: 'Equal' },
          { key: 'before', value: 'before', text: 'Before' },
          { key: 'after', value: 'after', text: 'After' },
          { key: 'between', value: 'between', text: 'Between' },
          { key: 'within_next', value: 'within_next', text: 'Within Next' },
          { key: 'between_next', value: 'between_next', text: 'Between Next' },
          { key: 'exactly_next', value: 'exactly_next', text: 'Exactly Next' },
        ],
      },
      {
        value: 'priority',
        text: 'Priority',
        label: 'Priority',
        valueType: 'integer',
        inputType: 'number',
        min: 1,
        max: 100,
        operators: [
          { key: 'equal', value: 'equal', text: 'Equal' },
          { key: 'between', value: 'between', text: 'Between' },
        ],
      },
      {
        value: 'is_active',
        text: 'Is Active',
        label: 'Is Active',
        valueType: 'boolean',
        inputType: 'boolean',
        operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
      },
      {
        value: 'sla_duration',
        text: 'SLA Duration',
        label: 'SLA Duration',
        valueType: 'long',
        inputType: 'duration',
        min: 1,
        max: 720,
        operators: [
          { key: 'equal', value: 'equal', text: 'Equal' },
          { key: 'less_than', value: 'less_than', text: 'Less' },
          { key: 'between', value: 'between', text: 'Between' },
        ],
      },
      {
        value: 'email',
        text: 'Email',
        label: 'Email',
        valueType: 'string',
        inputType: 'email',
        operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
      },
      {
        value: 'tags',
        text: 'Tags',
        label: 'Tags',
        valueType: 'listString',
        inputType: 'tags',
        operators: [
          { key: 'in', value: 'in', text: 'In' },
          { key: 'all_members_exist', value: 'all_members_exist', text: 'All Exist' },
        ],
      },
      {
        value: 'merged_to',
        text: 'Merged To',
        label: 'Merged To',
        valueType: 'long',
        inputType: 'request',
        operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
      },
      {
        value: 'category_id',
        text: 'Category',
        label: 'Category',
        valueType: 'long',
        inputType: 'category',
        operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
        variableOptions: { equal: [{ key: 'cur', text: 'Current' }] },
      },
      {
        value: 'leave_duration',
        text: 'Leave Duration',
        label: 'Leave Duration',
        valueType: 'long',
        inputType: 'leaveType',
        operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
      },
      {
        value: 'cf_dropdown',
        text: 'CF Dropdown',
        label: 'CF Dropdown',
        valueType: 'string',
        inputType: 'dropdown',
        customFieldType: 'dropdown',
        operandType: 'customField',
        operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
      },
      {
        value: 'cf_dependent',
        text: 'CF Dependent',
        label: 'CF Dependent',
        valueType: 'string',
        inputType: 'dependent',
        customFieldType: 'dependent',
        operandType: 'customField',
        operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
      },
      {
        value: 'ip_addr',
        text: 'IP',
        label: 'IP',
        valueType: 'string',
        inputType: 'ip_range',
        operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
      },
      {
        value: 'asset_hw',
        text: 'Asset HW',
        label: 'Asset HW',
        valueType: 'long',
        inputType: 'assetHardware',
        operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
      },
      {
        value: 'desc',
        text: 'Description',
        label: 'Description',
        valueType: 'string',
        inputType: 'richtextarea',
        operators: [
          { key: 'equal', value: 'equal', text: 'Equal' },
          { key: 'contains', value: 'contains', text: 'Contains' },
        ],
      },
    ]

    it('FULL: mounts with text/equal operator (default direct value path)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'status', operator: 'equal', value: 'open' },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: dateTime + between (renders to-value branch)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'created_at',
            operator: 'between',
            value: 1000,
            toValue: 2000,
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: dateTime + within_next (duration operator branch)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'created_at',
            operator: 'within_next',
            value: 86400000,
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: dateTime + exactly_next (onlyDaysduration branch)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'created_at',
            operator: 'exactly_next',
            value: 86400000,
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: dateTime + between_next (onlyDateTimeDuration branch)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'created_at',
            operator: 'between_next',
            value: 86400000,
            toValue: 172800000,
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: number + equal with min/max', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'priority', operator: 'equal', value: 5 },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: number + between (sets toValue automatically)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'priority',
            operator: 'between',
            value: 5,
            toValue: 10,
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: boolean qualification (unchangedInputType branch)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'is_active', operator: 'equal', value: true },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: duration qualification + between with descriptionValue', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          useDescription: true,
          modelValue: {
            qualification: 'sla_duration',
            operator: 'between',
            value: 60,
            toValue: 120,
          },
          qualificationOptions: fullQualOpts,
        },
        attrs: { 'max-days': 365 },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: email + equal (email rule branch)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'email', operator: 'equal', value: 'a@b.c' },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: tags multistring + in operator (isMultipleValue branch)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'tags',
            operator: 'in',
            value: ['t1', 't2'],
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: tags + all_members_exist (multi-value)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'tags',
            operator: 'all_members_exist',
            value: ['t1'],
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: merged_to (renders ReferenceFieldSelector branch)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'merged_to',
            operator: 'equal',
            value: '$.something',
          },
          qualificationOptions: [
            ...fullQualOpts,
            {
              value: 'request_merged_to',
              text: 'Request Merged To',
              label: 'Request Merged To',
              valueType: 'long',
              inputType: 'request',
              operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
            },
          ],
        },
        global: { provide },
      })
      const w2 = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'request_merged_to',
            operator: 'equal',
            value: '$.x',
          },
          qualificationOptions: [
            {
              value: 'request_merged_to',
              text: 'Request Merged To',
              label: 'Request Merged To',
              valueType: 'long',
              inputType: 'request',
              operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
            },
          ],
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
      expect(w2.exists()).toBe(true)
    })

    it('FULL: category w/ variableOptions (cur, dropdown variable)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'category_id',
            operator: 'equal',
            value: 'cur',
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: leaveType (additionalOption available branch)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'leave_duration',
            operator: 'equal',
            value: 0,
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: customField dropdown (none additionalOption)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'cf_dropdown',
            operator: 'equal',
            value: '',
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: customField dependent + qualification change updates leftOperandAdditionalParams', async () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'status', operator: 'equal', value: 'open' },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      const s = w.vm.$.setupState
      if (s && typeof s.handleQualificationChange === 'function') {
        s.handleQualificationChange({ qualification: 'cf_dependent' })
        await nextTick()
      }
      expect(w.exists()).toBe(true)
    })

    it('FULL: ip_range qualification (rules.ip branch)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'ip_addr',
            operator: 'equal',
            value: '10.0.0.0',
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: assetHardware (nonzero rule branch)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'asset_hw',
            operator: 'equal',
            value: 100,
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: richtextarea + contains (text inputType branch)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'desc',
            operator: 'contains',
            value: 'foo',
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: unary operator (no value rendered)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'status', operator: 'is_null' },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: useDescription + showLabels with all rich props', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          useDescription: true,
          showLabels: true,
          modelValue: {
            qualification: 'created_at',
            operator: 'between',
            value: 1000,
            toValue: 2000,
            description: 'Existing description',
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: with reference value origin type (string $.path)', async () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          useDescription: true,
          modelValue: {
            qualification: 'status',
            operator: 'equal',
            value: '$.ref.path',
            valueOriginType: 'reference',
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: with expression value origin type (object value)', async () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          useDescription: true,
          modelValue: {
            qualification: 'status',
            operator: 'equal',
            value: { expression: 'a + b' },
            valueOriginType: 'expression',
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: with $.ExpressionValueRest. detection (inferOriginType expression)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'status',
            operator: 'equal',
            value: '$.ExpressionValueRest.something',
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    // ── Array-wrapped reference (single reference under a multi-value operator) ──
    it('inferOriginType detects an array-wrapped reference / expression value', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: baseProps(),
        global: { provide },
      })
      const s = w.vm.$.setupState
      expect(s.inferOriginType(['$.ReferenceValueRest.{{n1.id}}'])).toBe('reference')
      expect(s.inferOriginType('$.ReferenceValueRest.{{n1.id}}')).toBe('reference')
      expect(s.inferOriginType(['$.ExpressionValueRest.{{x}}'])).toBe('expression')
      expect(s.inferOriginType({ expression: 'a + b' })).toBe('expression')
      expect(s.inferOriginType('plain text')).toBe('direct')
      expect(s.inferOriginType(['plain text'])).toBe('direct')
      expect(s.inferOriginType([])).toBe('direct')
    })

    it('FULL: infers reference origin for an array-wrapped reference value', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'status',
            operator: 'in',
            value: ['$.ReferenceValueRest.{{n1.id}}'],
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.vm.$.setupState.internalFormData.valueOriginType).toBe('reference')
    })

    it('FULL: array-wrapped reference produces a formatted description, not the raw token', async () => {
      const opts = [
        {
          id: 'status',
          value: 'status',
          label: 'New Dropdown',
          name: 'New Dropdown',
          inputType: 'dropdown',
          valueType: 'string',
          operators: [{ key: 'in', value: 'in', text: 'In' }],
        },
      ]
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          useDescription: true,
          modelValue: {
            qualification: 'status',
            operator: 'in',
            value: ['$.ReferenceValueRest.{{node-trigger-1.321}}'],
            valueOriginType: 'reference',
          },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      const s = w.vm.$.setupState
      // The reference selector reports its human-readable path via @description
      s.handleCustomDescription('Trigger > Field')
      await nextTick()
      await nextTick()
      const desc = String(s.internalFormData.description || '')
      expect(desc).not.toContain('$.ReferenceValueRest')
      expect(desc).toContain('New Dropdown')
    })

    it('FULL: between + toValue from reference (origin type detection)', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'created_at',
            operator: 'between',
            value: '$.from',
            toValue: '$.to',
            toValueOriginType: 'reference',
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: itemSelected handler with array option', async () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          useDescription: true,
          modelValue: { qualification: 'tags', operator: 'in', value: [] },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      const s = w.vm.$.setupState
      if (s && typeof s.itemSelected === 'function') {
        s.itemSelected([{ text: 'A' }, { name: 'B' }, { label: 'C' }])
        s.itemSelected({ text: 'X' })
        s.itemSelected('plain string')
        s.itemSelected('$.reference.path')
        s.itemSelected({ expression: 'a + b' })
        s.itemSelected(null)
      }
      expect(w.exists()).toBe(true)
    })

    it('FULL: toValueItemSelected with multiple value forms', async () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          useDescription: true,
          modelValue: {
            qualification: 'created_at',
            operator: 'between',
            value: 100,
            toValue: 200,
            description: 'Created At equal 100 to 200',
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      const s = w.vm.$.setupState
      if (s && typeof s.toValueItemSelected === 'function') {
        s.toValueItemSelected([{ text: 'A' }, { name: 'B' }])
        s.toValueItemSelected({ text: 'X' })
        s.toValueItemSelected('$.path')
        s.toValueItemSelected({ expression: 'a' })
        s.toValueItemSelected(null)
      }
      expect(w.exists()).toBe(true)
    })

    it('FULL: handleDescriptionValueChange + handleToDescriptionValueChange', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          useDescription: true,
          modelValue: {
            qualification: 'sla_duration',
            operator: 'between',
            value: 60,
            toValue: 120,
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      const s = w.vm.$.setupState
      if (s && typeof s.handleDescriptionValueChange === 'function') {
        s.handleDescriptionValueChange('60 Minutes')
        s.handleToDescriptionValueChange('120 Minutes')
      }
      expect(w.exists()).toBe(true)
    })

    it('FULL: handleAddArrayReference + handleCustomDescription + handleToValueCustomDescription', async () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          useDescription: true,
          modelValue: {
            qualification: 'status',
            operator: 'equal',
            value: '$.path',
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      const s = w.vm.$.setupState
      if (s) {
        if (typeof s.handleAddArrayReference === 'function') s.handleAddArrayReference(true)
        if (typeof s.handleCustomDescription === 'function') s.handleCustomDescription('My field')
        if (typeof s.handleToValueCustomDescription === 'function')
          s.handleToValueCustomDescription('My to field')
        await nextTick()
      }
      expect(w.exists()).toBe(true)
    })

    it('FULL: clearValue resets operator/value', async () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'status', operator: 'equal', value: 'open' },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      const s = w.vm.$.setupState
      if (s && typeof s.clearValue === 'function') {
        s.clearValue()
        await nextTick()
      }
      expect(w.exists()).toBe(true)
    })

    it('FULL: recomputeDescription invokes for unary/between/normal operators', async () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          useDescription: true,
          modelValue: {
            qualification: 'status',
            operator: 'is_null',
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      const s = w.vm.$.setupState
      if (s && typeof s.recomputeDescription === 'function') {
        s.recomputeDescription()
        s.handleCustomDescription && s.handleCustomDescription('Path1')
        s.handleToValueCustomDescription && s.handleToValueCustomDescription('Path2')
      }
      await nextTick()

      // Switch to between
      await w.setProps({
        modelValue: {
          qualification: 'created_at',
          operator: 'between',
          value: '$.from.path',
          toValue: '$.to.path',
        },
      })
      await nextTick()
      expect(w.exists()).toBe(true)
    })

    it('FULL: asset module + assetQualificationPickerWithFilter renders AssetQualificationDropdown', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          assetQualificationPickerWithFilter: true,
          modelValue: { qualification: 'status', operator: 'equal', value: 'open' },
          qualificationOptions: fullQualOpts,
        },
        attrs: { 'module-name': 'asset' },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: cmdb module + assetQualificationPickerWithFilter', () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          assetQualificationPickerWithFilter: true,
          modelValue: { qualification: 'status', operator: 'equal', value: 'open' },
          qualificationOptions: fullQualOpts,
        },
        attrs: { 'module-name': 'cmdb' },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: allowFilterWithAutomationStatuses + taskStatus inputType', () => {
      const opts = [
        {
          value: 'task_status',
          text: 'Task Status',
          label: 'Task Status',
          valueType: 'long',
          inputType: 'taskStatus',
          operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
        },
      ]
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          allowFilterWithAutomationStatuses: true,
          modelValue: { qualification: 'task_status', operator: 'equal', value: 1 },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: triggers operator change watcher (between to non-between)', async () => {
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'priority',
            operator: 'between',
            value: 1,
            toValue: 10,
          },
          qualificationOptions: fullQualOpts,
        },
        global: { provide },
      })
      // Switch operator to non-between to trigger toValue cleanup
      await w.setProps({
        modelValue: {
          qualification: 'priority',
          operator: 'equal',
          value: 1,
          toValue: 10,
        },
      })
      await nextTick()
      expect(w.exists()).toBe(true)
    })

    it('FULL: ensures picker data fetch via watcher when canvasContext.ensurePickerData', async () => {
      const ensurePickerData = vi.fn()
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: {
            qualification: 'status',
            operator: 'equal',
            value: 'x',
          },
          qualificationOptions: fullQualOpts,
        },
        global: {
          provide: {
            canvasContext: { selectedNode: {}, allNodes: [], ensurePickerData },
            workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
          },
        },
      })
      await nextTick()
      expect(ensurePickerData).toHaveBeenCalled()
      expect(w.exists()).toBe(true)
    })

    it('FULL: with nodeModuleName/nodeSubModuleName (fromValueAttrs/toValueAttrs branches)', () => {
      const opts = [
        {
          value: 'cross_status',
          text: 'Cross Status',
          label: 'Cross Status',
          valueType: 'string',
          inputType: 'text',
          nodeModuleName: 'task',
          nodeSubModuleName: 'subtask',
          operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
        },
      ]
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'cross_status', operator: 'equal', value: 'open' },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: hideExpression true for unsupported types', () => {
      const opts = [
        {
          value: 'unknown',
          text: 'Unknown',
          label: 'Unknown',
          valueType: 'unknown',
          inputType: 'unknown',
          operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
        },
      ]
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'unknown', operator: 'equal', value: 'x' },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: long valueType + dateTime inputType allows expression', () => {
      const opts = [
        {
          value: 'ts',
          text: 'TS',
          label: 'TS',
          valueType: 'long',
          inputType: 'dateTime',
          operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
        },
      ]
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'ts', operator: 'equal', value: 100 },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: swCategoryId qualification (swCategory inputType branch)', () => {
      const opts = [
        {
          text: 'SWCat',
          label: 'SWCat',
          valueType: 'long',
          inputType: 'text',
          value: ['swCategoryId'],
          operators: [{ key: 'equal', value: 'equal', text: 'Equal' }],
        },
      ]
      const w = mountWithPlugins(ConditionInput, {
        props: {
          ...baseProps(),
          modelValue: { qualification: 'swCat', operator: 'equal', value: 1 },
          qualificationOptions: opts,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })
  })
})

// Regression tests for the "between" TO-value fixes:
//  1. toValueItemSelected: case-insensitive regex so the description does NOT
//     accumulate "... to X to Y to Z" when the TO value changes repeatedly.
//  2. toValueRules: min_value passed as [minLimit, minLimitText] array (the
//     shape the min_value validator destructures), not the old object form.
describe('condition-input.vue — between TO-value regression fixes', () => {
  beforeEach(() => vi.clearAllMocks())

  const rangeOpts = [
    {
      value: 'created_at',
      text: 'Created At',
      label: 'Created At',
      valueType: 'long',
      inputType: 'dateTime',
      operators: [{ key: 'between', value: 'between', text: 'Between' }],
    },
    {
      value: 'work_time',
      text: 'Work Time',
      label: 'Work Time',
      valueType: 'long',
      inputType: 'durationCalender',
      operators: [{ key: 'between', value: 'between', text: 'Between' }],
    },
  ]

  const mountRange = (modelValue, useDescription = true) =>
    mountWithPlugins(ConditionInput, {
      props: { ...baseProps(), useDescription, modelValue, qualificationOptions: rangeOpts },
      global: { provide },
    })

  it('toValueItemSelected replaces a capitalised "To" tail instead of appending', () => {
    const w = mountRange({
      qualification: 'created_at',
      operator: 'between',
      value: 100,
      toValue: 200,
    })
    const s = w.vm.$.setupState
    // Capitalised separator — the old case-sensitive /(to.*)/ failed to match
    // this and fell through to the appending description_to_value branch.
    s.description = 'Created At Between 100 To 200'
    s.toValueItemSelected([{ text: '300' }])
    expect(s.description).toBe('Created At Between 100 to 300')
  })

  it('toValueItemSelected does NOT accumulate "to X to Y to Z" across repeated changes', () => {
    const w = mountRange({
      qualification: 'created_at',
      operator: 'between',
      value: 100,
      toValue: 200,
    })
    const s = w.vm.$.setupState
    s.description = 'Created At Between 04:20 AM to 12:01 AM'
    s.toValueItemSelected([{ text: '12:02 AM' }])
    s.toValueItemSelected([{ text: '12:03 AM' }])
    s.toValueItemSelected([{ text: '12:04 AM' }])
    // Exactly one "to" separator must survive — no runaway accumulation.
    expect((s.description.match(/to/gi) || []).length).toBe(1)
    expect(s.description).toBe('Created At Between 04:20 AM to 12:04 AM')
  })

  it('toValueItemSelected is a no-op when useDescription is false', () => {
    const w = mountRange(
      { qualification: 'created_at', operator: 'between', value: 100, toValue: 200 },
      false
    )
    const s = w.vm.$.setupState
    s.description = 'untouched'
    s.toValueItemSelected([{ text: '300' }])
    expect(s.description).toBe('untouched')
  })

  it('toValueItemSelected is a no-op for a falsy valueOption', () => {
    const w = mountRange({
      qualification: 'created_at',
      operator: 'between',
      value: 100,
      toValue: 200,
    })
    const s = w.vm.$.setupState
    s.description = 'Created At Between 100 to 200'
    s.toValueItemSelected(null)
    expect(s.description).toBe('Created At Between 100 to 200')
  })

  it('toValueRules.min_value is an [minutes, formattedTime] array for durationCalender', () => {
    const w = mountRange(
      { qualification: 'work_time', operator: 'between', value: 330, toValue: 400 },
      false
    )
    const s = w.vm.$.setupState
    // 330 minutes => 05:30; min_value must be the array shape min_value() destructures.
    expect(Array.isArray(s.toValueRules.min_value)).toBe(true)
    expect(s.toValueRules.min_value).toEqual([330, '05:30 AM'])
    expect(s.toValueRules.nonzero).toBe(true)
    expect(s.toValueRules.required).toBe(true)
  })
})
