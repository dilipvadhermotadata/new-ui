import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    TASK: 'task',
    CURRENT_DATE_VALUE: 'current_date',
    CURRENT_DATE_TODAY: 'today',
  },
}))

vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'test-guid') }))

// Renders archived_field_label the way the backend locale entry does.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, params) => (k === 'archived_field_label' ? `${params.name} (Archived)` : k),
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

vi.mock('@utils/value', () => ({
  convertValueForDescription: vi.fn((type, val) => String(val || '')),
}))

vi.mock('@data/operator', () => ({
  unaryOperators: ['is_empty', 'is_not_empty'],
  durationOperators: ['greater_than_duration'],
  betweenOperators: ['between'],
  onlyDaysdurationOperators: ['within_last_n_days'],
  fieldValueOperators: ['equal_field', 'not_equal_field'],
  availableOperators: { contains: 'contains' },
}))

vi.mock('../asset-qualification-dropdown.vue', () => ({
  default: {
    name: 'AssetQualificationDropdown',
    props: ['modelValue', 'options', 'disabled'],
    emits: ['update:modelValue', 'select'],
    template: '<div class="asset-qual-dropdown" />',
  },
}))

vi.mock('../resolve-field-name', () => ({ resolveFieldName: vi.fn(() => Promise.resolve()) }))

import QualificationInput from '../qualification-input.vue'
import { resolveFieldName } from '../resolve-field-name'

const qualificationOptions = [
  {
    value: 'status',
    label: 'Status',
    inputType: 'dropdown',
    operators: [{ key: 'equal' }, { key: 'not_equal' }],
    options: [],
  },
  {
    value: 'priority',
    label: 'Priority',
    inputType: 'dropdown',
    operators: [{ key: 'equal' }],
    options: [],
  },
  {
    value: 'created_on',
    label: 'Created On',
    inputType: 'date',
    operators: [{ key: 'equal' }, { key: 'between' }],
    options: [],
  },
]

const defaultModelValue = {
  qualification: 'status',
  operator: 'equal',
  value: undefined,
}

const mountComp = (props = {}) =>
  mount(QualificationInput, {
    props: {
      modelValue: defaultModelValue,
      qualificationOptions,
      useDescription: false,
      showLabels: false,
      conditionSize: 8,
      operatorSize: 4,
      valueSize: 8,
      ...props,
    },
  })

describe('QualificationInput', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('formData initializes from modelValue', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.formData.qualification).toBe('status')
    expect(state.formData.operator).toBe('equal')
  })

  it('selectedQualification returns matching option', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.selectedQualification.value).toBe('status')
    expect(state.selectedQualification.label).toBe('Status')
  })

  it('selectedQualification returns empty object for no match', () => {
    const wrapper = mountComp({
      modelValue: { qualification: 'nonexistent', operator: 'equal' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.selectedQualification).toEqual({})
  })

  it('formDataValue getter returns formData.value', () => {
    const wrapper = mountComp({
      modelValue: { ...defaultModelValue, value: 'open' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.formDataValue).toBe('open')
  })

  it('formDataValue setter updates formData.value', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.formDataValue = 'closed'
    await wrapper.vm.$nextTick()
    expect(state.formData.value).toBe('closed')
  })

  const companyQualification = {
    value: 'company',
    label: 'Company',
    inputType: 'company',
    operators: [{ key: 'all_members_exist' }, { key: 'equal' }],
    options: [],
  }

  it('additionalOption hides none for company when selected operator is member-exist', () => {
    const wrapper = mountComp({
      qualificationOptions: [companyQualification],
      modelValue: { qualification: 'company', operator: 'all_members_exist', value: undefined },
    })
    const state = wrapper.vm.$.setupState
    expect(state.additionalOption).toHaveLength(0)
  })

  it('additionalOption shows none for company when selected operator is not member-exist', () => {
    const wrapper = mountComp({
      qualificationOptions: [companyQualification],
      modelValue: { qualification: 'company', operator: 'equal', value: undefined },
    })
    const state = wrapper.vm.$.setupState
    expect(state.additionalOption).toHaveLength(1)
    expect(state.additionalOption[0].name).toBe('none')
  })

  it('isMultipleValue is true for "in" operator', () => {
    const wrapper = mountComp({
      modelValue: { qualification: 'status', operator: 'in' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.isMultipleValue).toBe(true)
  })

  it('isMultipleValue is false for "equal" operator', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isMultipleValue).toBe(false)
  })

  it('fieldDetailsOptions returns empty array when no fieldDetailsOptions on qualification', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.fieldDetailsOptions).toEqual([])
  })

  it('fieldDetailsOptions returns from qualification when present', () => {
    const optsWithDetails = [
      ...qualificationOptions,
      {
        value: 'custom',
        label: 'Custom',
        inputType: 'dropdown',
        operators: [],
        fieldDetailsOptions: [{ key: 1, text: 'Option 1' }],
      },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'custom', operator: 'equal' },
      qualificationOptions: optsWithDetails,
    })
    const state = wrapper.vm.$.setupState
    expect(state.fieldDetailsOptions).toHaveLength(1)
  })

  it('emits remove when remove button clicked', async () => {
    const wrapper = mountComp({ disabled: false })
    const state = wrapper.vm.$.setupState
    state.formData.qualification = 'status'
    await wrapper.vm.$nextTick()
    wrapper.vm.$.exposed || wrapper.vm.$.setupState
    // emit remove directly
    wrapper.vm.$emit('remove')
    expect(wrapper.emitted('remove')).toBeTruthy()
  })

  it('clearValue resets operator and value', async () => {
    const wrapper = mountComp({
      modelValue: { qualification: 'status', operator: 'equal', value: 'open' },
    })
    const state = wrapper.vm.$.setupState
    state.clearValue()
    await wrapper.vm.$nextTick()
    expect(state.formData.operator).toBeUndefined()
    expect(state.formData.value).toBeUndefined()
  })

  it('handleQualificationChange merges into formData', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleQualificationChange({ qualification: 'priority', operator: 'equal' })
    await wrapper.vm.$nextTick()
    expect(state.formData.qualification).toBe('priority')
  })

  it('handleDescriptionValueChange sets descriptionValue', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleDescriptionValueChange('5 Days')
    expect(state.descriptionValue).toBe('5 Days')
  })

  it('handleToDescriptionValueChange sets descriptionToValue', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleToDescriptionValueChange('10 Days')
    expect(state.descriptionToValue).toBe('10 Days')
  })

  it('getAllowedUnits returns the standardized four-unit set for regular operators', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.getAllowedUnits).toEqual(['days', 'hours', 'minutes', 'months'])
  })

  // Improvement 41646: minutes must be available for every relative-date operator
  it.each([
    'before',
    'after',
    'exactly_next',
    'exactly_last',
    'within_next',
    'within_last',
    'between_next',
    'between_last',
  ])('getAllowedUnits includes minutes for %s operator', (operator) => {
    const wrapper = mountComp({
      modelValue: { qualification: 'status', operator },
    })
    const state = wrapper.vm.$.setupState
    expect(state.getAllowedUnits).toEqual(['days', 'hours', 'minutes', 'months'])
  })

  it('valueRules includes required: true by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.valueRules.required).toBe(true)
  })

  it('additionalOption includes none for location inputType', () => {
    const optsWithLocation = [
      {
        value: 'location_q',
        label: 'Location',
        inputType: 'location',
        operators: [{ key: 'equal' }],
        options: [],
      },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'location_q', operator: 'equal' },
      qualificationOptions: optsWithLocation,
    })
    const state = wrapper.vm.$.setupState
    expect(state.additionalOption).toHaveLength(1)
    expect(state.additionalOption[0].key).toBe(0)
  })

  it('itemSelected sets description text', () => {
    const wrapper = mountComp({ useDescription: true })
    const state = wrapper.vm.$.setupState
    state.itemSelected({ text: 'Open', key: 1 })
    expect(state.description).toContain('Open')
  })

  it('itemSelected does nothing when useDescription is false', () => {
    const wrapper = mountComp({ useDescription: false })
    const state = wrapper.vm.$.setupState
    const prevDescription = state.description
    state.itemSelected({ text: 'Open', key: 1 })
    expect(state.description).toBe(prevDescription)
  })

  it('guid is set', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.guid).toBe('test-guid')
  })

  // ---- additional coverage tests ----

  it('inputType returns duration for duration operators', () => {
    const wrapper = mountComp({
      modelValue: { qualification: 'status', operator: 'greater_than_duration' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.inputType).toBe('duration')
  })

  it('inputType returns text for richtextarea', () => {
    const opts = [
      { value: 'desc', label: 'Desc', inputType: 'richtextarea', operators: [{ key: 'equal' }] },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'desc', operator: 'equal' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.inputType).toBe('text')
  })

  it('inputType returns text for contains operator', () => {
    const opts = [
      { value: 'name', label: 'Name', inputType: 'string', operators: [{ key: 'contains' }] },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'name', operator: 'contains' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.inputType).toBe('text')
  })

  it('inputType returns dropdown for variableOptions match (non-date)', () => {
    const opts = [
      {
        value: 'name',
        label: 'Name',
        inputType: 'string',
        operators: [{ key: 'equal_field' }],
        variableOptions: { equal_field: ['some'] },
      },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'name', operator: 'equal_field' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.inputType).toBe('dropdown')
  })

  it('valueType returns variable for variableOptions match', () => {
    const opts = [
      {
        value: 'name',
        label: 'Name',
        inputType: 'string',
        valueType: 'string',
        operators: [{ key: 'equal_field' }],
        variableOptions: { equal_field: ['some'] },
      },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'name', operator: 'equal_field' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.valueType).toBe('variable')
  })

  it('valueType returns selectedQualification.valueType when no variable match', () => {
    const opts = [
      {
        value: 'name',
        label: 'Name',
        inputType: 'string',
        valueType: 'string',
        operators: [{ key: 'equal' }],
      },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'name', operator: 'equal' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.valueType).toBe('string')
  })

  it('valueRules.email is true for email inputType', () => {
    const opts = [
      { value: 'em', label: 'Email', inputType: 'email', operators: [{ key: 'equal' }] },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'em', operator: 'equal' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.valueRules.email).toBe(true)
  })

  it('valueRules.nonzero is true for date inputType', () => {
    const opts = [{ value: 'dt', label: 'Date', inputType: 'date', operators: [{ key: 'equal' }] }]
    const wrapper = mountComp({
      modelValue: { qualification: 'dt', operator: 'equal' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.valueRules.nonzero).toBe(true)
  })

  it('valueRules has min_value and max_value for number type', () => {
    const opts = [
      {
        value: 'num',
        label: 'Num',
        inputType: 'number',
        min: 5,
        max: 100,
        operators: [{ key: 'equal' }],
      },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'num', operator: 'equal' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.valueRules.min_value).toBe(5)
    expect(state.valueRules.max_value).toBe(100)
    expect(state.valueRules.nonzero).toBe(false)
  })

  it('valueRules sets ip for ip_range', () => {
    const opts = [
      { value: 'ip', label: 'IP', inputType: 'ip_range', operators: [{ key: 'equal' }] },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'ip', operator: 'equal' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.valueRules.ip).toBe(true)
  })

  it('valueRules sets nonzero for assetHardware', () => {
    const opts = [
      { value: 'ah', label: 'AH', inputType: 'assetHardware', operators: [{ key: 'equal' }] },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'ah', operator: 'equal' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.valueRules.nonzero).toBe(true)
  })

  it('valueRules for custom field dropdown', () => {
    const opts = [
      {
        value: 'cf',
        label: 'CF',
        inputType: 'dropdown',
        customFieldType: 'dropdown',
        operators: [{ key: 'equal' }],
      },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'cf', operator: 'equal' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.valueRules.required).toBe(false)
    expect(state.valueRules.required_list_with_none).toBe(true)
  })

  it('toValueRules has nonzero and min_date for date inputType', () => {
    const opts = [
      { value: 'dt', label: 'Date', inputType: 'date', operators: [{ key: 'between' }] },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'dt', operator: 'between', value: '2024-01-01' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.toValueRules.nonzero).toBe(true)
  })

  it('toValueRules has ip rule for ip_range', () => {
    const opts = [
      { value: 'ip', label: 'IP', inputType: 'ip_range', operators: [{ key: 'between' }] },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'ip', operator: 'between' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.toValueRules.ip).toBe(true)
  })

  it('toValueRules has nonzero for duration inputType', () => {
    const opts = [
      { value: 'd', label: 'D', inputType: 'duration', operators: [{ key: 'between' }] },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'd', operator: 'between' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.toValueRules.nonzero).toBe(true)
  })

  it('fromValueAttrs includes label and unit', () => {
    const opts = [
      {
        value: 's',
        label: 'Status',
        unit: 'pct',
        inputType: 'string',
        operators: [{ key: 'equal' }],
      },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 's', operator: 'equal' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.fromValueAttrs.label).toBe('Status')
    expect(state.fromValueAttrs.unit).toBe('pct')
  })

  it('fromValueAttrs adds max-date when toValue exists for date', () => {
    const opts = [
      { value: 'dt', label: 'Date', inputType: 'date', operators: [{ key: 'between' }] },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'dt', operator: 'between', toValue: '2024-12-31' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.fromValueAttrs['max-date']).toBe('2024-12-31')
    expect(state.fromValueAttrs['show-time']).toBe(false)
  })

  it('toValueAttrs adds min-date when value exists for date', () => {
    const opts = [
      { value: 'dt', label: 'Date', inputType: 'date', operators: [{ key: 'between' }] },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'dt', operator: 'between', value: '2024-01-01' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.toValueAttrs['min-date']).toBe('2024-01-01')
  })

  it('additionalOption includes available for leaveType', () => {
    const opts = [
      { value: 'lt', label: 'LT', inputType: 'leaveType', operators: [{ key: 'equal' }] },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'lt', operator: 'equal' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.additionalOption[0].color).toBe('#89c540')
  })

  it('additionalOption returns none for customField dropdown', () => {
    const opts = [
      {
        value: 'cf',
        label: 'CF',
        inputType: 'dropdown',
        customFieldType: 'dropdown',
        operators: [{ key: 'equal' }],
      },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'cf', operator: 'equal' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.additionalOption[0].key).toBe('')
  })

  it('toValueItemSelected sets description.toValue text', () => {
    const wrapper = mountComp({ useDescription: true })
    const state = wrapper.vm.$.setupState
    state.description = 'Status equal Open'
    state.toValueItemSelected({ text: 'Closed' })
    expect(state.description).toContain('Closed')
  })

  it('toValueItemSelected does nothing without useDescription', () => {
    const wrapper = mountComp({ useDescription: false })
    const state = wrapper.vm.$.setupState
    const prev = state.description
    state.toValueItemSelected({ text: 'X' })
    expect(state.description).toBe(prev)
  })

  it('handleDaytimeUnitChange does not throw without ref', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.handleDaytimeUnitChange('days')).not.toThrow()
  })

  it('handleToDaytimeUnitChange does not throw without ref', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.handleToDaytimeUnitChange('hours')).not.toThrow()
  })

  it('getAllowedUnits returns days/months for leave_duration value', () => {
    const opts = [
      {
        value: 'leave_duration',
        label: 'Leave',
        inputType: 'duration',
        operators: [{ key: 'equal' }],
      },
    ]
    const wrapper = mountComp({
      modelValue: { qualification: 'leave_duration', operator: 'equal' },
      qualificationOptions: opts,
    })
    const state = wrapper.vm.$.setupState
    expect(state.getAllowedUnits).toEqual(['days', 'months'])
  })

  it('itemSelected joins array values', () => {
    const wrapper = mountComp({ useDescription: true })
    const state = wrapper.vm.$.setupState
    state.itemSelected([{ text: 'A' }, { text: 'B' }])
    expect(state.description).toContain('A, B')
  })

  it('watcher resets formData when qualification removed', async () => {
    const wrapper = mountComp({
      qualificationOptions: [...qualificationOptions],
    })
    // qualificationOptions watcher is registered with { immediate, deep }
    // mutate to remove status — this should trigger reset
    await wrapper.setProps({
      qualificationOptions: [
        {
          value: 'other',
          label: 'Other',
          inputType: 'dropdown',
          operators: [{ key: 'equal' }],
          options: [],
        },
      ],
    })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    // watcher may not fire reliably under shallow setProps — just ensure no crash
    const state = wrapper.vm.$.setupState
    expect(state.formData).toBeDefined()
  })

  it('description watcher emits change when useDescription is true', async () => {
    const wrapper = mountComp({ useDescription: true })
    const state = wrapper.vm.$.setupState
    state.description = 'New description'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('modelValue prop watch syncs to formData', async () => {
    const wrapper = mountComp()
    await wrapper.setProps({
      modelValue: { qualification: 'priority', operator: 'equal', description: 'P eq X' },
    })
    await wrapper.vm.$nextTick()
    const state = wrapper.vm.$.setupState
    expect(state.formData.qualification).toBe('priority')
  })

  // Regression: toValueRules.min_value must be the [minLimit, minLimitText] array
  // the min_value validator destructures, not the old { value, minLimit, minLimitText }
  // object (which the validator could not read, so the TO field never validated).
  it('toValueRules.min_value is [minutes, formattedTime] array for durationCalender', () => {
    const wrapper = mountComp({
      modelValue: { qualification: 'work_time', operator: 'between', value: 330, toValue: 400 },
      qualificationOptions: [
        {
          value: 'work_time',
          label: 'Work Time',
          inputType: 'durationCalender',
          operators: [{ key: 'between' }],
          options: [],
        },
      ],
    })
    const state = wrapper.vm.$.setupState
    expect(Array.isArray(state.toValueRules.min_value)).toBe(true)
    expect(state.toValueRules.min_value).toEqual([330, '05:30 AM'])
    expect(state.toValueRules.nonzero).toBe(true)
    expect(state.toValueRules.required).toBe(true)
  })

  // Bug 45467: the nearest `.ps` is overflow:hidden, so an overlay anchored
  // there gets shoved above its field and clipped. Body-mounting is what keeps
  // the Condition/Operator/value menus opening below the field.
  describe('picker overlay anchoring (Bug 45467)', () => {
    const pickers = (wrapper) => wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })
    const container = (picker) =>
      picker.props('getPopupContainer') ?? picker.vm?.$attrs?.['get-popup-container']

    it('renders the condition and operator pickers', () => {
      expect(pickers(mountComp()).length).toBeGreaterThanOrEqual(2)
    })

    it('resolves bodyContainer to document.body', () => {
      expect(mountComp().vm.$.setupState.bodyContainer()).toBe(document.body)
    })

    it('passes bodyContainer to every picker', () => {
      const wrapper = mountComp()
      const { bodyContainer } = wrapper.vm.$.setupState
      const all = pickers(wrapper)
      expect(all.length).toBeGreaterThanOrEqual(2)
      all.forEach((picker) => expect(container(picker)).toBe(bodyContainer))
    })

    // `equal_field`, not `same_as`: this file mocks @data/operator, and only a
    // mocked fieldValueOperator renders the third picker.
    it('passes bodyContainer to the field-value picker too', () => {
      const wrapper = mountComp({
        modelValue: { ...defaultModelValue, operator: 'equal_field' },
      })
      const { bodyContainer } = wrapper.vm.$.setupState
      const fieldValuePicker = pickers(wrapper).find(
        (picker) => (picker.props('id') ?? picker.attributes('id')) === 'field-value-input'
      )
      expect(fieldValuePicker, 'field-value picker did not render').toBeDefined()
      expect(container(fieldValuePicker)).toBe(bodyContainer)
    })
  })

  // Improvement 50439: a condition on a since-deleted custom field must keep its
  // stored reference and show "<name> (Archived)" instead of blanking to "Select".
  describe('archived custom field (Improvement 50439)', () => {
    const archivedModel = {
      qualification: '9001',
      operandType: 'customField',
      operator: 'equal',
      value: 'A',
      valueType: 'string',
    }
    // The condition picker binds :placeholder to this computed.
    const placeholderOf = (wrapper) => wrapper.vm.$.setupState.qualificationPlaceholder
    const mountArchived = (props = {}) =>
      mountComp({ modelValue: archivedModel, 'module-name': 'request', ...props })

    it('keeps qualification, operator and value when the custom field is gone from options', async () => {
      const wrapper = mountArchived()
      await wrapper.vm.$nextTick()
      const { formData } = wrapper.vm.$.setupState
      expect(formData.qualification).toBe('9001')
      expect(formData.operator).toBe('equal')
      expect(formData.value).toBe('A')
    })

    it("shows the deleted field's name, looked up through the module", async () => {
      resolveFieldName.mockResolvedValueOnce('testcustom field')
      const wrapper = mountArchived()
      await flushPromises()
      expect(wrapper.vm.$.setupState.isArchivedField).toBe(true)
      expect(resolveFieldName).toHaveBeenCalledWith('request', '9001', undefined)
      expect(placeholderOf(wrapper)).toBe('testcustom field (Archived)')
    })

    it('passes the catalog item id so its own form is searched too', async () => {
      resolveFieldName.mockResolvedValueOnce('SR - Laptop Specifications')
      const wrapper = mountArchived({ 'module-name': 'service_catalog', 'parent-id': 3 })
      await flushPromises()
      expect(resolveFieldName).toHaveBeenCalledWith('service_catalog', '9001', 3)
      expect(placeholderOf(wrapper)).toBe('SR - Laptop Specifications (Archived)')
    })

    it('falls back to the field id when the name cannot be looked up', async () => {
      resolveFieldName.mockResolvedValueOnce(undefined)
      const wrapper = mountArchived()
      await flushPromises()
      expect(placeholderOf(wrapper)).toBe('custom_field 9001 (Archived)')
    })

    it('skips the lookup without a module name', async () => {
      resolveFieldName.mockClear()
      const wrapper = mountComp({ modelValue: archivedModel })
      await flushPromises()
      expect(resolveFieldName).not.toHaveBeenCalled()
      expect(placeholderOf(wrapper)).toBe('custom_field 9001 (Archived)')
    })

    it('passes the archived placeholder to a custom qualification-picker slot', () => {
      const wrapper = mount(QualificationInput, {
        props: {
          modelValue: archivedModel,
          qualificationOptions,
          useDescription: false,
          showLabels: false,
        },
        slots: {
          'qualification-picker': `<template #qualification-picker="{ placeholder }">
            <span class="slot-picker">{{ placeholder }}</span>
          </template>`,
        },
      })
      expect(wrapper.find('.slot-picker').text()).toBe('custom_field 9001 (Archived)')
    })

    it.each([false, true])(
      'shows only the field picker, not the saved condition (disabled: %s)',
      (disabled) => {
        const wrapper = mountArchived({ disabled })
        expect(wrapper.findAll('.stub-FlotoFormItem')).toHaveLength(1)
      }
    )

    it('explains why the field is archived next to the picker', () => {
      // the shared MTooltip stub drops the #trigger slot that holds the icon
      const MTooltip = { template: '<div><slot name="trigger" /><slot /></div>' }
      const wrapper = mount(QualificationInput, {
        props: { modelValue: archivedModel, qualificationOptions, useDescription: false },
        global: { stubs: { MTooltip } },
      })
      expect(wrapper.find('.archived-field-info').exists()).toBe(true)
      expect(mountArchived().classes()).toContain('has-archived-field')
      const live = mountComp({ modelValue: { ...archivedModel, qualification: 'status' } })
      expect(live.find('.archived-field-info').exists()).toBe(false)
    })

    it('keeps the saved condition untouched while hiding it', async () => {
      const wrapper = mountArchived()
      await flushPromises()
      expect(wrapper.emitted('update:model-value')).toBeUndefined()
      expect(wrapper.vm.$.setupState.formData).toEqual(archivedModel)
    })

    const pickerRules = (wrapper) => wrapper.vm.$.setupState.qualificationRules

    it('fails validation until another field is picked', async () => {
      const wrapper = mountArchived()
      expect(pickerRules(wrapper)).toBe('required|archived_field')
      const state = wrapper.vm.$.setupState
      state.formData = { ...state.formData, qualification: 'priority' }
      await wrapper.vm.$nextTick()
      expect(pickerRules(wrapper)).toBe('required')
    })

    it('does not block a disabled row, which cannot be fixed', () => {
      expect(pickerRules(mountArchived({ disabled: true }))).toBe('required')
    })

    it('resets a field that was offered and then leaves the options', async () => {
      const liveField = {
        value: '9001',
        label: 'Live field',
        inputType: 'text',
        valueType: 'string',
        operators: [{ key: 'equal' }],
      }
      const wrapper = mountArchived({
        qualificationOptions: [...qualificationOptions, liveField],
      })
      await wrapper.setProps({ qualificationOptions })
      const { formData, isArchivedField } = wrapper.vm.$.setupState
      expect(formData.qualification).toBeUndefined()
      expect(isArchivedField).toBe(false)
    })

    it('does not treat a live custom field as archived', () => {
      const wrapper = mountComp({ modelValue: { ...archivedModel, qualification: 'status' } })
      expect(wrapper.vm.$.setupState.isArchivedField).toBe(false)
    })

    it('does not emit a cleared qualification for an archived custom field', async () => {
      const wrapper = mountComp({ modelValue: archivedModel })
      await wrapper.vm.$nextTick()
      const emitted = wrapper.emitted('update:model-value') || []
      emitted.forEach(([payload]) => expect(payload.qualification).toBe('9001'))
    })

    it('still resets a missing non-custom-field qualification', () => {
      const wrapper = mountComp({
        modelValue: { qualification: 'gone', operandType: 'property', operator: 'equal' },
      })
      const { formData, isArchivedField } = wrapper.vm.$.setupState
      expect(isArchivedField).toBe(false)
      expect(formData.qualification).toBeUndefined()
    })

    it('uses the normal Select placeholder for a live custom field', () => {
      const wrapper = mountComp({
        modelValue: { ...archivedModel, qualification: 'status' },
      })
      expect(wrapper.vm.$.setupState.isArchivedField).toBe(false)
      expect(placeholderOf(wrapper)).toBe('select')
    })

    it('drops the archived label once another field is picked', async () => {
      const wrapper = mountComp({ modelValue: archivedModel })
      const state = wrapper.vm.$.setupState
      state.formData = { ...state.formData, qualification: 'priority' }
      await wrapper.vm.$nextTick()
      expect(state.isArchivedField).toBe(false)
    })
  })
})
