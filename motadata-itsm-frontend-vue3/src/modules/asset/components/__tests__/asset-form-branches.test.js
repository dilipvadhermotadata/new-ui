import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { reactive, nextTick } from 'vue'

const h = vi.hoisted(() => ({
  fields: [],
  loading: false,
  enableMsp: false,
  externalFields: [],
  initFormStores: null,
  busHandlers: {},
  busEmit: null,
  busOff: null,
}))

vi.mock('@constants', () => ({ default: { ASSET: 'asset', CMDB: 'cmdb' } }))

const tree = [
  {
    id: 1,
    name: 'Hardware',
    systemName: 'Hardware',
    children: [{ id: 11, name: 'Laptop', systemName: 'Laptop' }],
  },
  { id: 2, name: 'Software', systemName: 'Software' },
  { id: 3, name: 'Consumable', systemName: 'Consumable' },
  { id: 4, name: 'Non IT', systemName: 'NonIt' },
]

vi.mock('@state/asset-type/assetTypeStore', () => ({
  useAssetTypeStore: () => ({ assetTypes: tree }),
}))
vi.mock('@state/msp-config/mspConfigStore', () => ({
  useMspConfigStore: () => ({
    get enableMsp() {
      return h.enableMsp
    },
  }),
}))
vi.mock('@/state/ci-type', () => ({
  useCiTypeStore: () => ({ ciTypes: [{ id: 50, name: 'Server CI', systemName: 'Server' }] }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    assetForm: {
      get value() {
        return { fields: h.fields }
      },
    },
    assetLoading: {
      loading: {
        get value() {
          return h.loading
        },
      },
    },
  }),
}))
vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores:
    () =>
    (...args) =>
      h.initFormStores(...args),
}))

vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { Hardware: 'Computer' },
  assetTypeModuleMap: {
    Hardware: 'HardwareAssetRest',
    Software: 'SoftwareAssetRest',
    Consumable: 'ConsumableAssetRest',
    NonIt: 'NonItAssetRest',
  },
  assetTypeRest: {
    HARDWARE: 'HardwareAssetRest',
    SOFTWARE: 'SoftwareAssetRest',
    CONSUMABLE: 'ConsumableAssetRest',
    NONIT: 'NonItAssetRest',
  },
}))
vi.mock('../../helpers/asset-type', () => ({
  assetTypeModuleMap: {
    Hardware: 'HardwareAssetRest',
    Software: 'SoftwareAssetRest',
    Consumable: 'ConsumableAssetRest',
    NonIt: 'NonItAssetRest',
  },
  assetTypeRest: {
    HARDWARE: 'HardwareAssetRest',
    SOFTWARE: 'SoftwareAssetRest',
    CONSUMABLE: 'ConsumableAssetRest',
    NONIT: 'NonItAssetRest',
  },
}))

vi.mock('../../helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: vi.fn((fields) => fields.filter((f) => f.global)),
  customFieldAttributesTypePrefix: vi.fn((m) => (m === 'cmdb' ? 'ci' : 'asset')),
  customFieldAttributesModuleName: vi.fn((m) => (m === 'cmdb' ? 'ci' : 'asset')),
  customFieldForAssetType: vi.fn((m, fields, [typeId]) =>
    fields.filter((f) => (f.typeIds || []).includes(typeId))
  ),
}))

vi.mock('@components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    props: ['modelValue', 'formFields', 'applyFormRules', 'avoidDefaultValue', 'moduleName'],
    emits: ['change'],
    template: '<div />',
  },
}))
vi.mock('@components/data-picker/product-picker.vue', () => ({
  default: { name: 'ProductPicker', template: '<div />' },
}))
vi.mock('@components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', template: '<div />' },
}))
vi.mock('@components/data-picker/manufacturer-picker.vue', () => ({
  default: { name: 'ManufacturerPicker', template: '<div />' },
}))
vi.mock('@components/data-picker/asset-group-picker.vue', () => ({
  default: { name: 'AssetGroupPicker', template: '<div />' },
}))
vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />' },
}))

vi.mock('@data/recursive', () => {
  const walk = (items, id) => {
    for (const item of items || []) {
      if (item.id === id) return [item]
      const sub = walk(item.children, id)
      if (sub.length) return [item, ...sub]
    }
    return []
  }
  return { findValuePathWithItems: vi.fn(walk) }
})

vi.mock('@data/form-rules', () => ({
  executionTypeMap: { create_and_edit: 'create_and_edit', edit: 'edit', create: 'create' },
  eventTypeMap: { load: 'load', submit: 'submit', change: 'change' },
  mandatorySystemFieldParamNames: ['statusId', 'impactId', 'other'],
}))
vi.mock('@data/qualification-execution', () => ({
  fieldValueParamName: ['@ref'],
  ReferencedSystemFieldValue: vi.fn((v) => `resolved:${v}`),
}))
vi.mock('@utils/script-evaluator', () => ({ default: vi.fn().mockResolvedValue(undefined) }))
vi.mock('@utils/emitter', () => ({
  default: {
    on: (evt, fn) => {
      h.busHandlers[evt] = fn
    },
    off: (...a) => h.busOff(...a),
    emit: (...a) => h.busEmit(...a),
  },
}))
vi.mock('@modules/service-catalog/utils/requester-field-data', () => ({
  assetExteranSystemField: () => h.externalFields,
}))

import AssetForm from '../asset-form.vue'
import scriptEvaluator from '@utils/script-evaluator'

const makeRulesContext = (over = {}) =>
  reactive({
    isFormRuleQualified: vi.fn(() => true),
    executeFormRules: vi.fn(),
    handleRemoveExecutedScript: vi.fn(),
    updatedResource: {},
    fieldRulesState: {},
    showEditFormModal: false,
    ...over,
  })

const mountForm = (props = {}, { rules, script } = {}) =>
  shallowMount(AssetForm, {
    props: { modelValue: {}, moduleName: 'asset', ...props },
    global: {
      provide: {
        ...(rules ? { formRulesContext: rules } : {}),
        ...(script ? { formScriptContext: script } : {}),
      },
    },
  })

const itemIds = (w) =>
  w
    .findAllComponents({ name: 'FlotoFormItem' })
    .map((c) => c.attributes('id'))
    .filter(Boolean)
const itemById = (w, id) =>
  w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)
const st = (w) => w.vm.$.setupState

beforeEach(() => {
  vi.clearAllMocks()
  h.fields = []
  h.loading = false
  h.enableMsp = false
  h.externalFields = []
  h.initFormStores = vi.fn().mockResolvedValue(undefined)
  h.busHandlers = {}
  h.busEmit = vi.fn()
  h.busOff = vi.fn()
})

describe('AssetForm — field visibility by asset type', () => {
  const hardwareOnly = [
    'serial-number-input',
    'warranty-start-date-picker',
    'warranty-expiration-date-picker',
    'manufacturer-picker',
    'ip-address-input',
    'host-name',
  ]
  const common = ['name-input', 'asset-type-picker', 'product-picker', 'managed-by-picker']

  it.each([
    [
      'hardware',
      1,
      [...hardwareOnly, 'vendor-picker', 'location-picker', 'used-by-picker', 'status-picker'],
      [],
    ],
    [
      'software',
      2,
      ['vendor-picker', 'status-picker', 'impact-picker', 'acquition-date-picker'],
      [...hardwareOnly, 'location-picker', 'used-by-picker', 'assignment-date-picker'],
    ],
    [
      'consumable',
      3,
      ['location-picker', 'category-picker'],
      [
        'vendor-picker',
        'used-by-picker',
        'acquition-date-picker',
        'assignment-date-picker',
        'status-picker',
        'impact-picker',
        'barcode-input',
        ...hardwareOnly,
      ],
    ],
    [
      'non-IT',
      4,
      ['serial-number-input', 'warranty-start-date-picker', 'warranty-expiration-date-picker'],
      ['manufacturer-picker', 'ip-address-input', 'host-name'],
    ],
  ])('%s asset type shows and hides the right fields', (_n, typeId, shown, hidden) => {
    const ids = itemIds(mountForm({ modelValue: { assetTypeId: typeId } }))
    ;[...common, ...shown].forEach((id) => expect(ids).toContain(id))
    hidden.forEach((id) => expect(ids).not.toContain(id))
  })

  it('shows no type-specific fields before a type is chosen', () => {
    const ids = itemIds(mountForm())
    hardwareOnly.forEach((id) => expect(ids).not.toContain(id))
  })

  it('CMDB drops asset-only fields and renders CI pickers', () => {
    const ids = itemIds(mountForm({ moduleName: 'cmdb', modelValue: { ciTypeId: 50 } }))
    ;['ci-type-picker', 'ci-group-picker', 'name-input'].forEach((id) => expect(ids).toContain(id))
    ;[
      'vendor-picker',
      'acquition-date-picker',
      'barcode-input',
      'category-picker',
      'asset-group-picker',
      'asset-type-picker',
    ].forEach((id) => expect(ids).not.toContain(id))
  })

  it.each([
    [true, true],
    [false, false],
  ])('company picker follows MSP flag (msp=%s)', (msp, expected) => {
    h.enableMsp = msp
    expect(itemIds(mountForm()).includes('company-picker')).toBe(expected)
  })

  it('limits the asset type picker to the model type when editing an existing asset', () => {
    const w = mountForm({ assetModel: 'Hardware', modelValue: { id: 9, assetTypeId: 1 } })
    const picker = w.findComponent({ name: 'FlotoAssetTypePicker' })
    expect(picker.attributes('available-asset-type')).toBe('Computer')
  })

  it('does not restrict the asset type picker when creating', () => {
    const w = mountForm({ assetModel: 'Hardware', modelValue: { assetTypeId: 1 } })
    const picker = w.findComponent({ name: 'FlotoAssetTypePicker' })
    expect(picker.attributes('available-asset-type')).toBeUndefined()
  })

  it('shows the loader skeleton state through the data-fetching event', () => {
    h.loading = true
    const w = mountForm()
    expect(w.emitted('data-fetching')[0]).toEqual([true])
  })

  it('treats an unknown asset type id as no selection', () => {
    const w = mountForm({ modelValue: { assetTypeId: 999 } })
    expect(st(w).selectedAssetTypes).toEqual({})
    expect(st(w).isHardware).toBe(false)
  })
})

describe('AssetForm — form rule hide / disable / mandatory', () => {
  const hideable = [
    ['displayName', 'name-input'],
    ['assetTypeId', 'asset-type-picker'],
    ['productId', 'product-picker'],
    ['vendorId', 'vendor-picker'],
    ['managedByGroupId', 'managed-by-group-picker'],
    ['managedById', 'managed-by-picker'],
    ['assignedDepartmentId', 'department-picker'],
    ['locationId', 'location-picker'],
    ['assetGroupId', 'asset-group-picker'],
    ['assignedUserIds', 'used-by-picker'],
    ['acquitionTime', 'acquition-date-picker'],
    ['assignmentTime', 'assignment-date-picker'],
    ['statusId', 'status-picker'],
    ['impactId', 'impact-picker'],
    ['categoryId', 'category-picker'],
    ['barCode', 'barcode-input'],
    ['serialNumber', 'serial-number-input'],
    ['warrantyStartDate', 'warranty-start-date-picker'],
    ['warrentyExpirationDate', 'warranty-expiration-date-picker'],
    ['manufacturerId', 'manufacturer-picker'],
    ['ipAddress', 'ip-address-input'],
    ['hostName', 'host-name'],
    ['tags', 'tags-picker'],
    ['description', 'description-input'],
  ]

  it.each(hideable)('a hide rule on %s removes %s', (param, id) => {
    const rules = makeRulesContext({ fieldRulesState: { [param]: { hide: true } } })
    const w = mountForm({ applyFormRules: true, modelValue: { assetTypeId: 1 } }, { rules })
    expect(itemIds(w)).not.toContain(id)
  })

  it('keeps hidden-by-rule fields visible when form rules are not applied', () => {
    const rules = makeRulesContext({ fieldRulesState: { productId: { hide: true } } })
    const w = mountForm({ applyFormRules: false }, { rules })
    expect(itemIds(w)).toContain('product-picker')
  })

  it('ignores hide rules for CMDB', () => {
    const rules = makeRulesContext({ fieldRulesState: { productId: { hide: true } } })
    const w = mountForm({ applyFormRules: true, moduleName: 'cmdb' }, { rules })
    expect(itemIds(w)).toContain('product-picker')
    expect(st(w).isHide('productId')).toBe(false)
    expect(st(w).isDisabled('productId')).toBe(false)
    expect(st(w).mandatoryRules('productId')).toEqual({})
    expect(st(w).getFieldOptions('productId')).toEqual({})
  })

  it('passes the disable rule through to the picker', () => {
    const rules = makeRulesContext({ fieldRulesState: { productId: { disable: true } } })
    const w = mountForm({ applyFormRules: true }, { rules })
    expect(st(w).isDisabled('productId')).toBe(true)
    expect(st(w).isDisabled('vendorId')).toBeFalsy()
  })

  it.each([
    [
      { isDirty: true, mandatory: true },
      { required: true, nonzero: true },
    ],
    [
      { isDirty: true, mandatory: false },
      { required: false, nonzero: false },
    ],
    [{ isDirty: true }, { required: false, nonzero: false }],
    [{ mandatory: true }, {}],
  ])('mandatoryRules for state %j', (state, expected) => {
    const rules = makeRulesContext({ fieldRulesState: { productId: state } })
    const w = mountForm({ applyFormRules: true }, { rules })
    expect(st(w).mandatoryRules('productId')).toEqual(expected)
  })

  it('getFieldOptions defaults the option key lists to empty arrays', () => {
    const rules = makeRulesContext({
      fieldRulesState: { statusId: { visibleOptionsKeys: [1, 2] } },
    })
    const w = mountForm({ applyFormRules: true }, { rules })
    expect(st(w).getFieldOptions('statusId')).toEqual({
      visibleOptionsKeys: [1, 2],
      hiddenOptionsKeys: [],
    })
  })
})

describe('AssetForm — watchers', () => {
  it('stamps the REST type and resets type-specific values when the asset type changes', async () => {
    const w = mountForm({ modelValue: { displayName: 'x' } })
    st(w).formValue = {
      ...st(w).formValue,
      assetTypeId: 2,
      fieldValueDetailsForAssetType: { 5: 1 },
    }
    await nextTick()
    await nextTick()
    expect(st(w).formValue.type).toBe('SoftwareAssetRest')
    expect(st(w).formValue.fieldValueDetailsForAssetType).toEqual({})
  })

  it('does not restamp type when the asset type is cleared', async () => {
    const w = mountForm({ modelValue: { assetTypeId: 2, type: 'SoftwareAssetRest' } })
    st(w).formValue = { ...st(w).formValue, assetTypeId: undefined }
    await nextTick()
    await nextTick()
    expect(st(w).formValue.type).toBe('SoftwareAssetRest')
  })

  it('assigns the hardware type when a CI type is picked', async () => {
    const w = mountForm({ moduleName: 'cmdb', modelValue: {} })
    st(w).formValue = { ...st(w).formValue, ciTypeId: 50 }
    await nextTick()
    await nextTick()
    expect(st(w).formValue.type).toBe('HardwareAssetRest')
  })

  it('applies setValue and clearValue form-rule results to the form value', async () => {
    const rules = makeRulesContext()
    const w = mountForm({ modelValue: { productId: 1, vendorId: 2 } }, { rules })
    rules.fieldRulesState = { productId: { setValue: 77 }, vendorId: { clearValue: undefined } }
    await nextTick()
    expect(st(w).formValue.productId).toBe(77)
    expect(st(w).formValue.vendorId).toBeUndefined()
  })

  it('runs executable custom scripts through the evaluator and consumes them', async () => {
    const form = { canSubmit: vi.fn() }
    const rules = makeRulesContext()
    mountForm({}, { rules, script: { form } })
    rules.fieldRulesState = { executableCustomScripts: ['s1', 's2'] }
    await nextTick()
    expect(rules.handleRemoveExecutedScript.mock.calls.map((c) => c[0])).toEqual(['s1', 's2'])
    expect(scriptEvaluator).toHaveBeenCalledWith('s1', { MS: form })
  })

  it('does not run scripts when no script form is available', async () => {
    const rules = makeRulesContext()
    mountForm({}, { rules })
    rules.fieldRulesState = { executableCustomScripts: ['s1'] }
    await nextTick()
    expect(scriptEvaluator).not.toHaveBeenCalled()
  })

  it.each([
    ['clears expiration when start moves past it', 100, 200, 300, undefined],
    ['clears expiration when equal to start', 100, 200, 200, undefined],
    ['keeps expiration when still after start', 100, 200, 150, 200],
  ])('warranty dates: %s', async (_n, _s, expiry, newStart, expected) => {
    const w = mountForm({
      modelValue: { warrantyStartDate: 50, warrentyExpirationDate: expiry },
    })
    st(w).formValue = { ...st(w).formValue, warrantyStartDate: newStart }
    await nextTick()
    expect(st(w).formValue.warrentyExpirationDate).toBe(expected)
  })

  it('leaves expiration alone when it was never set', async () => {
    const w = mountForm({ modelValue: {} })
    st(w).formValue = { warrantyStartDate: 10 }
    await nextTick()
    expect(st(w).formValue.warrentyExpirationDate).toBeUndefined()
  })
})

describe('AssetForm — mount lifecycle', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('logs and continues when form stores fail to initialise', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    h.initFormStores = vi.fn().mockRejectedValue(new Error('boom'))
    const rules = makeRulesContext()
    mountForm({}, { rules })
    await vi.advanceTimersByTimeAsync(700)
    expect(spy).toHaveBeenCalled()
    expect(rules.executeFormRules).toHaveBeenCalled()
    spy.mockRestore()
  })

  it.each([
    ['create', {}, 'create'],
    ['edit', { id: 5 }, 'edit'],
  ])('%s mode executes on_load rules with the matching execution type', async (_n, value, type) => {
    const rules = makeRulesContext()
    const w = mountForm({ modelValue: value }, { rules })
    expect(st(w).isSettingDefaults).toBe(!value.id)
    await vi.advanceTimersByTimeAsync(700)
    const [data, opts] = rules.executeFormRules.mock.calls[0]
    expect(data).toMatchObject(value)
    expect(opts.executionTypes).toEqual(['create_and_edit', type])
    expect(opts.eventType).toBe('load')
  })

  it('hands the form ref to the script context before running rules', async () => {
    const setForm = vi.fn()
    const rules = makeRulesContext()
    mountForm({}, { rules, script: { form: { setForm } } })
    await vi.advanceTimersByTimeAsync(500)
    expect(setForm).toHaveBeenCalledTimes(1)
    expect(rules.executeFormRules).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(100)
    expect(rules.executeFormRules).toHaveBeenCalled()
  })

  it('tolerates a script form without setForm', async () => {
    const rules = makeRulesContext()
    mountForm({}, { rules, script: { form: {} } })
    await vi.advanceTimersByTimeAsync(700)
    expect(rules.executeFormRules).toHaveBeenCalled()
  })
})

describe('AssetForm — script helper bus', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    h.externalFields = [
      { title: 'Asset Name', isSystemField: true, paramName: 'displayName' },
      { title: 'Custom', isSystemField: false, id: 321 },
    ]
  })
  afterEach(() => vi.useRealTimers())

  it('sets a mapped field and announces it after a delay', async () => {
    const w = mountForm({ modelValue: { displayName: 'a' } })
    await vi.advanceTimersByTimeAsync(0)
    h.busHandlers['form:helper:set:value']({ field: 'asset name', value: 'Z' })
    expect(st(w).formValue.displayName).toBe('Z')
    expect(w.emitted('custom-sript-set-value-executed')).toBeUndefined()
    vi.advanceTimersByTime(1000)
    expect(w.emitted('custom-sript-set-value-executed')[0]).toEqual([{ displayName: 'Z' }])
  })

  it('maps non-system fields by id', async () => {
    const w = mountForm()
    await vi.advanceTimersByTimeAsync(0)
    h.busHandlers['form:helper:set:value']({ field: 'custom', value: 5 })
    expect(st(w).formValue[321]).toBe(5)
  })

  it('ignores unknown fields on set and get', async () => {
    const w = mountForm()
    await vi.advanceTimersByTimeAsync(0)
    h.busHandlers['form:helper:set:value']({ field: 'nope', value: 1 })
    h.busHandlers['form:helper:get:value']({ field: 'nope' })
    expect(h.busEmit).not.toHaveBeenCalled()
    expect(w.emitted('custom-sript-set-value-executed')).toBeUndefined()
  })

  it('answers a get request with the current value', async () => {
    mountForm({ modelValue: { displayName: 'cur' } })
    await vi.advanceTimersByTimeAsync(0)
    h.busHandlers['form:helper:get:value']({ field: 'asset name' })
    expect(h.busEmit).toHaveBeenCalledWith('form:helper:get:value:response', 'cur')
  })
})

describe('AssetForm — submit with form rules', () => {
  const submitCtx = (state, extra = {}) =>
    makeRulesContext({ fieldRulesState: state, updatedResource: {}, ...extra })

  const submitWith = async (state, modelValue = {}, extra = {}) => {
    const rules = submitCtx(state, extra)
    const w = mountForm({ applyFormRules: true, modelValue }, { rules })
    await st(w).handleFormSubmitted()
    return { w, rules }
  }

  it('submits the plain form value when the submit rules do not qualify', async () => {
    const rules = submitCtx({}, { isFormRuleQualified: vi.fn(() => false) })
    const w = mountForm({ applyFormRules: true, modelValue: { displayName: 'p' } }, { rules })
    await st(w).handleFormSubmitted()
    expect(rules.executeFormRules).not.toHaveBeenCalled()
    expect(w.emitted('submit')[0][0]).toMatchObject({ displayName: 'p' })
  })

  it('asks for create vs edit execution type when qualifying submit rules', async () => {
    const { rules } = await submitWith({}, { id: 3 })
    expect(rules.isFormRuleQualified.mock.calls[0][0].executionTypes).toEqual([
      'create_and_edit',
      'edit',
    ])
    const again = await submitWith({}, {})
    expect(again.rules.isFormRuleQualified.mock.calls[0][0].executionTypes).toEqual([
      'create_and_edit',
      'create',
    ])
  })

  it('applies setValue overrides, merging custom field values into fieldValueDetails', async () => {
    const { w } = await submitWith(
      { statusId: { setValue: 9 }, 55: { setValue: 'cf' } },
      { assetTypeId: 1, fieldValueDetails: { 1: 'a' } },
      { updatedResource: { description: 'from rule' } }
    )
    const payload = w.emitted('submit')[0][0]
    expect(payload.statusId).toBe(9)
    expect(payload[55]).toBe('cf')
    expect(payload.description).toBe('from rule')
    expect(payload.fieldValueDetails).toEqual({ 1: 'a', 55: 'cf' })
    expect(payload.type).toBe('HardwareAssetRest')
  })

  it.each([
    [
      'copies the referenced field value when the numeric key is on the form',
      '12',
      { 12: 'src' },
      'src',
    ],
    ['falls back to 0 when the referenced numeric field is missing', '12', {}, 0],
  ])('system field with numeric-string setValue %s', async (_n, setValue, base, expected) => {
    const { w } = await submitWith({ statusId: { setValue } }, base)
    expect(w.emitted('submit')[0][0].statusId).toBe(expected)
  })

  it('keeps a numeric-string duration as-is', async () => {
    const { w } = await submitWith({ duration: { setValue: '3' } })
    expect(w.emitted('submit')[0][0].duration).toBe('3')
  })

  it('resolves reference tokens through the qualification helper', async () => {
    const { w } = await submitWith({ description: { setValue: '@ref' } })
    expect(w.emitted('submit')[0][0].description).toBe('resolved:@ref')
  })

  it('applies clearValue overrides', async () => {
    const { w } = await submitWith({ productId: { clearValue: null } }, { productId: 4 })
    expect(w.emitted('submit')[0][0].productId).toBeNull()
  })

  it.each([
    ['unions appended tags with existing ones', true, ['a', 'b'], ['a', 'b', 'c']],
    ['replaces tags when append is off', false, ['a', 'b'], ['c', 'b']],
    ['treats non-array existing tags as empty', true, 'oops', ['c', 'b']],
  ])('tags: %s', async (_n, appendTags, existing, expected) => {
    const { w } = await submitWith(
      { tags: { setValue: ['c', 'b'], appendTags } },
      { tags: existing }
    )
    const tags = w.emitted('submit')[0][0].tags
    expect([...tags].sort()).toEqual([...expected].sort())
  })

  it('preserves a hidden asset type the rule engine wiped', async () => {
    const { w } = await submitWith(
      { assetTypeId: { hide: true } },
      { assetTypeId: 2 },
      { updatedResource: { assetTypeId: undefined } }
    )
    const payload = w.emitted('submit')[0][0]
    expect(payload.assetTypeId).toBe(2)
    expect(payload.type).toBe('SoftwareAssetRest')
  })

  describe('custom scripts', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    const withScripts = async (form, modelValue = { displayName: 'n' }) => {
      const rules = submitCtx({
        executableCustomScripts: ['x', null],
        productId: { setValue: 3 },
      })
      const w = mountForm({ applyFormRules: true, modelValue }, { rules, script: { form } })
      await st(w).handleFormSubmitted()
      return { w, rules }
    }

    it('aborts submission when the script form refuses', async () => {
      const form = { canSubmit: vi.fn(() => false), resetAbort: vi.fn() }
      const { w, rules } = await withScripts(form)
      vi.advanceTimersByTime(2000)
      expect(rules.handleRemoveExecutedScript).toHaveBeenCalledWith('x')
      expect(scriptEvaluator).toHaveBeenCalledWith(
        'x',
        expect.objectContaining({
          MS: form,
          FORMDATA: expect.objectContaining({ displayName: 'n' }),
        })
      )
      expect(form.resetAbort).toHaveBeenCalled()
      expect(w.emitted('submit')).toBeUndefined()
    })

    it('submits after a delay without payload keys the script excluded', async () => {
      const form = { canSubmit: vi.fn(() => true), getExcludedPayloadKeys: () => ['displayName'] }
      const { w } = await withScripts(form)
      expect(w.emitted('submit')).toBeUndefined()
      vi.advanceTimersByTime(1000)
      const [payload] = w.emitted('submit')[0]
      expect(payload).not.toHaveProperty('displayName')
      expect(payload.productId).toBe(3)
    })

    it('submits everything when the script form exposes no exclusions', async () => {
      const form = { canSubmit: vi.fn(() => true) }
      const { w } = await withScripts(form)
      vi.advanceTimersByTime(1000)
      expect(w.emitted('submit')[0][0].displayName).toBe('n')
    })

    it('submits when scripts run without a script form', async () => {
      const { w } = await withScripts(null)
      vi.advanceTimersByTime(1000)
      expect(w.emitted('submit')).toHaveLength(1)
    })
  })
})

describe('AssetForm — defaults and blur', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('ignores a picker default when a rule already dirtied the field', () => {
    const rules = makeRulesContext({ fieldRulesState: { statusId: { isDirty: true } } })
    const w = mountForm({ modelValue: { statusId: 1 } }, { rules })
    st(w).handleSetFieldDefaultValue('statusId', 8)
    expect(st(w).formValue.statusId).toBe(1)
  })

  it('opens rule evaluation only after every mandatory default has arrived', () => {
    const w = mountForm()
    st(w).handleSetFieldDefaultValue('statusId', 1)
    st(w).handleSetFieldDefaultValue('statusId', 1)
    vi.advanceTimersByTime(400)
    expect(st(w).isSettingDefaults).toBe(true)
    st(w).handleSetFieldDefaultValue('impactId', 2)
    vi.advanceTimersByTime(299)
    expect(st(w).isSettingDefaults).toBe(true)
    vi.advanceTimersByTime(1)
    expect(st(w).isSettingDefaults).toBe(false)
  })

  it('does not track non-mandatory defaults', () => {
    const w = mountForm()
    st(w).handleSetFieldDefaultValue('locationId', 4)
    expect(st(w).formValue.locationId).toBe(4)
    expect(st(w).updatedMandatorySystemFields).toEqual([])
  })

  it('evaluates change rules on blur with the changed fields as triggers', () => {
    const rules = makeRulesContext()
    const w = mountForm({ applyFormRules: true, modelValue: { id: 1 } }, { rules })
    st(w).isSettingDefaults = false
    st(w).handleFieldChange({ productId: 3 })
    expect(rules.executeFormRules).not.toHaveBeenCalled()
    vi.advanceTimersByTime(200)
    const [, opts] = rules.executeFormRules.mock.calls[0]
    expect(opts).toMatchObject({ eventType: 'change', triggerFields: ['productId'] })
    expect(w.emitted('change')).toBeUndefined()
  })

  it('emits merged rule output on blur, keeping the type', () => {
    const rules = makeRulesContext({ updatedResource: { description: 'r' } })
    const w = mountForm({ applyFormRules: true, modelValue: { id: 1, assetTypeId: 3 } }, { rules })
    st(w).isSettingDefaults = false
    st(w).handleFieldBlur({ description: 'x' })
    expect(w.emitted('change')[0][0]).toMatchObject({
      description: 'r',
      type: 'ConsumableAssetRest',
    })
  })
})

describe('AssetForm — custom fields rendering', () => {
  const field = (id, extra = {}) => ({
    id,
    attributes: { model: 'asset', ...(extra.attributes || {}) },
    ...extra,
  })

  it('renders no custom field consumers when the form has none', () => {
    const w = mountForm({ modelValue: { assetTypeId: 1 } })
    expect(w.findAllComponents({ name: 'FormConsumer' })).toHaveLength(0)
  })

  it('excludes component and property custom fields from the form', () => {
    h.fields = [
      field(1, { global: true }),
      field(2, { global: true, attributes: { assetPropertyType: 'x' } }),
      field(3, { global: true, attributes: { assetComponentType: 'y' } }),
      field(4, { global: true, attributes: { model: 'other' } }),
    ]
    const w = mountForm()
    const consumer = w.findComponent({ name: 'FormConsumer' })
    expect(consumer.props('formFields').map((f) => f.id)).toEqual([1])
  })

  it('merges numeric custom values from the global consumer, ignoring others', () => {
    h.fields = [field(1, { global: true })]
    const w = mountForm({ modelValue: { fieldValueDetails: { 9: 'old' } } })
    w.findComponent({ name: 'FormConsumer' }).vm.$emit('change', { 1: 'v', junk: 'x' })
    const value = st(w).formValue
    expect(value[1]).toBe('v')
    expect(value).not.toHaveProperty('junk')
    expect(value.fieldValueDetails).toEqual({ 9: 'old', 1: 'v' })
  })

  it('renders one section per type in the chosen type path and writes asset-type values', () => {
    h.fields = [
      field(1, { typeIds: [1] }),
      field(2, { typeIds: [11] }),
      field(3, { typeIds: [999] }),
    ]
    const w = mountForm({ modelValue: { assetTypeId: 11 } })
    const consumers = w.findAllComponents({ name: 'FormConsumer' })
    expect(consumers.map((c) => c.props('formFields').map((f) => f.id))).toEqual([[1], [2]])
    consumers[1].vm.$emit('change', { 2: 'typed' })
    expect(st(w).formValue.fieldValueDetailsForAssetType).toEqual({ 2: 'typed' })
    expect(st(w).formValue.fieldValueDetails).toEqual({ 2: 'typed' })
  })

  it('skips asset-type custom field sections until a type is chosen', () => {
    h.fields = [field(1, { typeIds: [1] })]
    const w = mountForm()
    expect(w.findAllComponents({ name: 'FormConsumer' })).toHaveLength(0)
    expect(st(w).availableCustomFieldForAssetType).toEqual({})
  })

  it('passes avoidDefaultValue only for an existing asset', () => {
    h.fields = [field(1, { global: true })]
    expect(
      mountForm({ modelValue: { id: 4 } })
        .findComponent({ name: 'FormConsumer' })
        .props('avoidDefaultValue')
    ).toBe(true)
    expect(mountForm().findComponent({ name: 'FormConsumer' }).props('avoidDefaultValue')).toBe(
      false
    )
  })
})

describe('AssetForm — getAssetTypeRestFromModule', () => {
  it.each([
    [2, 'SoftwareAssetRest'],
    [4, 'NonItAssetRest'],
    [undefined, 'HardwareAssetRest'],
  ])('maps type id %s to %s', (id, expected) => {
    expect(st(mountForm()).getAssetTypeRestFromModule(id)).toBe(expected)
  })
})
