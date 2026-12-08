import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import { h } from 'vue'

// Mocks
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
  },
}))

vi.mock('@state/asset-type/assetTypeStore', () => ({
  useAssetTypeStore: () => ({ assetTypes: [{ id: 1, systemName: 'Hardware', children: [] }] }),
}))

vi.mock('@state/msp-config/mspConfigStore', () => ({
  useMspConfigStore: () => ({ enableMsp: false }),
}))

vi.mock('@/state/ci-type', () => ({
  useCiTypeStore: () => ({ ciTypes: [{ id: 1, systemName: 'Base CI' }] }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    assetForm: { value: { fields: [] } },
    assetLoading: { loading: { value: false } },
  }),
}))

vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: () => vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { Hardware: 'Computer' },
  assetTypeModuleMap: { Hardware: 'HardwareAssetRest', Software: 'SoftwareAssetRest' },
  assetTypeRest: {
    HARDWARE: 'HardwareAssetRest',
    SOFTWARE: 'SoftwareAssetRest',
    CONSUMABLE: 'ConsumableAssetRest',
    NONIT: 'NonItAssetRest',
  },
}))

vi.mock('@components/form-consumer.vue', () => ({
  default: { name: 'FormConsumer', template: '<div />' },
}))
vi.mock('@components/data-picker/product-picker.vue', () => ({
  default: { name: 'ProductPicker', template: '<div />' },
}))
vi.mock('@components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', props: ['modelValue', 'disabled'], template: '<div />' },
}))
vi.mock('@components/data-picker/asset-group-picker.vue', () => ({
  default: { name: 'AssetGroupPicker', template: '<div />' },
}))
vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />' },
}))

vi.mock('@data/recursive', () => ({
  findValuePathWithItems: vi.fn((collection, id) =>
    collection.find((c) => c.id === id) ? [collection.find((c) => c.id === id)] : []
  ),
}))

vi.mock('../helpers/asset-type', () => ({
  assetTypeModuleMap: { Hardware: 'HardwareAssetRest', Software: 'SoftwareAssetRest' },
  assetTypeRest: {
    HARDWARE: 'HardwareAssetRest',
    SOFTWARE: 'SoftwareAssetRest',
    CONSUMABLE: 'ConsumableAssetRest',
    NONIT: 'NonItAssetRest',
  },
}))

vi.mock('../helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: vi.fn(() => []),
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
  customFieldAttributesModuleName: vi.fn(() => 'asset'),
  customFieldForAssetType: vi.fn(() => []),
}))

vi.mock('@data/form-rules', () => ({
  executionTypeMap: { create_and_edit: 'create_and_edit', edit: 'edit', create: 'create' },
  eventTypeMap: { load: 'load', submit: 'submit', change: 'change' },
  mandatorySystemFieldParamNames: ['statusId', 'impactId'],
}))

vi.mock('@data/qualification-execution', () => ({
  fieldValueParamName: ['foo'],
  ReferencedSystemFieldValue: vi.fn((val) => val),
}))

vi.mock('@utils/script-evaluator', () => ({
  default: vi.fn(),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@modules/service-catalog/utils/requester-field-data', () => ({
  assetExteranSystemField: vi.fn(() => []),
}))

import AssetForm from '../asset-form.vue'

const mountForm = (props = {}) =>
  shallowMount(AssetForm, {
    props: {
      modelValue: {},
      moduleName: 'asset',
      ...props,
    },
  })

describe('AssetForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountForm()
    expect(wrapper.exists()).toBe(true)
  })

  it('formValue uses asset state when withSubmit true', () => {
    const wrapper = mountForm({ modelValue: { displayName: 'X' } })
    const state = wrapper.vm.$.setupState
    expect(state.formValue.displayName).toBe('X')
  })

  it('formValue uses modelValue when withSubmit false', () => {
    const wrapper = mountForm({ withSubmit: false, modelValue: { foo: 'bar' } })
    const state = wrapper.vm.$.setupState
    expect(state.formValue.foo).toBe('bar')
  })

  it('formValue setter emits change when withSubmit false', async () => {
    const wrapper = mountForm({ withSubmit: false })
    const state = wrapper.vm.$.setupState
    state.formValue = { displayName: 'New' }
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('formValue setter assigns when withSubmit true', () => {
    const wrapper = mountForm({ withSubmit: true })
    const state = wrapper.vm.$.setupState
    state.formValue = { displayName: 'A' }
    expect(state.asset.displayName).toBe('A')
  })

  it('assetLoadingComputed reflects loading state', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.assetLoadingComputed).toBe(false)
  })

  it('assetTypes returns from store', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.assetTypes).toHaveLength(1)
  })

  it('ciTypes returns from store', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.ciTypes).toHaveLength(1)
  })

  it('enableMsp returns false', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.enableMsp).toBe(false)
  })

  it('selectedAssetTypes returns empty object when no assetTypeId', () => {
    const wrapper = mountForm({ modelValue: {} })
    expect(wrapper.vm.$.setupState.selectedAssetTypes).toEqual({})
  })

  it('selectedAssetTypes returns rootItem when assetTypeId set', () => {
    const wrapper = mountForm({ modelValue: { assetTypeId: 1 } })
    const sel = wrapper.vm.$.setupState.selectedAssetTypes
    expect(sel.id).toBe(1)
    expect(sel.assetTypeRest).toBe('HardwareAssetRest')
  })

  it('isHardware true when type is HardwareAssetRest', () => {
    const wrapper = mountForm({ modelValue: { assetTypeId: 1 } })
    expect(wrapper.vm.$.setupState.isHardware).toBe(true)
  })

  it('isSoftware false for default', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.isSoftware).toBe(false)
  })

  it('isConsumable false for default', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.isConsumable).toBe(false)
  })

  it('isNonIt false for default', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.isNonIt).toBe(false)
  })

  it('globalProcessing reflects prop or internal', () => {
    const wrapper = mountForm({ processing: true })
    expect(wrapper.vm.$.setupState.globalProcessing).toBe(true)
  })

  it('customFields is empty array initially', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.customFields).toEqual([])
  })

  it('customFieldsForAll empty by default', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.customFieldsForAll).toEqual([])
  })

  it('availableCustomFieldForAssetType returns empty for no assetTypeId', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.availableCustomFieldForAssetType).toEqual({})
  })

  it('fieldRulesState returns empty object by default', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.fieldRulesState).toEqual({})
  })

  it('isHide returns false for default', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.isHide('displayName')).toBe(false)
  })

  it('isHide returns false when no applyFormRules', () => {
    const wrapper = mountForm({ applyFormRules: false })
    expect(wrapper.vm.$.setupState.isHide('displayName')).toBe(false)
  })

  it('isDisabled returns false by default', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.isDisabled('displayName')).toBe(false)
  })

  it('mandatoryRules returns empty object by default', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.mandatoryRules('productId')).toEqual({})
  })

  it('getFieldOptions returns empty object by default', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.getFieldOptions('productId')).toEqual({})
  })

  it('singleFieldRulesStateFn returns empty object by default', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.singleFieldRulesStateFn('displayName')).toEqual({})
  })

  it('handleFieldChange merges change without applyFormRules', async () => {
    const wrapper = mountForm({ applyFormRules: false })
    const state = wrapper.vm.$.setupState
    state.handleFieldChange({ displayName: 'New' })
    expect(state.formValue.displayName).toBe('New')
  })

  it('handleFieldChange with applyFormRules also merges', () => {
    const wrapper = mountForm({ applyFormRules: true })
    const state = wrapper.vm.$.setupState
    state.handleFieldChange({ productId: 5 })
    expect(state.formValue.productId).toBe(5)
  })

  it('handleFieldChange merges vendorId (Improvement 42500)', () => {
    const wrapper = mountForm()
    const state = wrapper.vm.$.setupState
    state.handleFieldChange({ vendorId: 7 })
    expect(state.formValue.vendorId).toBe(7)
  })

  it('mandatoryRules empty for vendorId by default (not hard-required)', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.mandatoryRules('vendorId')).toEqual({})
  })

  it('handleCustomFieldChange merges numeric keys', () => {
    const wrapper = mountForm()
    const state = wrapper.vm.$.setupState
    state.handleCustomFieldChange({ 1234: 'cf-val', name: 'should skip' })
    expect(state.formValue['1234']).toBe('cf-val')
  })

  it('handleAssetTypeCustomFieldChange merges numeric keys', () => {
    const wrapper = mountForm()
    const state = wrapper.vm.$.setupState
    state.handleAssetTypeCustomFieldChange({ 5678: 'val' })
    expect(state.formValue['5678']).toBe('val')
  })

  it('handleSetFieldDefaultValue sets value', () => {
    const wrapper = mountForm()
    const state = wrapper.vm.$.setupState
    state.handleSetFieldDefaultValue('statusId', 10)
    expect(state.formValue.statusId).toBe(10)
  })

  it('handleSetFieldDefaultValue tracks mandatory fields', () => {
    const wrapper = mountForm()
    const state = wrapper.vm.$.setupState
    state.handleSetFieldDefaultValue('statusId', 1)
    expect(state.updatedMandatorySystemFields).toContain('statusId')
  })

  it('handleFormSubmitted emits submit when no applyFormRules', async () => {
    const wrapper = mountForm({ applyFormRules: false })
    const state = wrapper.vm.$.setupState
    await state.handleFormSubmitted()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('getAssetTypeRestFromModule returns HardwareAssetRest for known id', () => {
    const wrapper = mountForm()
    const state = wrapper.vm.$.setupState
    expect(state.getAssetTypeRestFromModule(1)).toBe('HardwareAssetRest')
  })

  it('getAssetTypeRestFromModule returns default when no id', () => {
    const wrapper = mountForm()
    const state = wrapper.vm.$.setupState
    expect(state.getAssetTypeRestFromModule(undefined)).toBe('HardwareAssetRest')
  })

  it('handleFieldBlur with no applyFormRules returns early', () => {
    const wrapper = mountForm({ applyFormRules: false })
    const state = wrapper.vm.$.setupState
    expect(() => state.handleFieldBlur({ x: 1 })).not.toThrow()
  })

  it('emits data-fetching on mount via watcher', () => {
    const wrapper = mountForm()
    expect(wrapper.emitted('data-fetching')).toBeTruthy()
  })

  it('submit method calls formRef.submit', () => {
    const wrapper = mountForm()
    const state = wrapper.vm.$.setupState
    state.formRef = { submit: vi.fn() }
    state.submit()
    expect(state.formRef.submit).toHaveBeenCalled()
  })

  it('asset state initialized from modelValue', () => {
    const wrapper = mountForm({ modelValue: { name: 'A', id: 5 } })
    expect(wrapper.vm.$.setupState.asset.name).toBe('A')
    expect(wrapper.vm.$.setupState.asset.id).toBe(5)
  })

  it('isSettingDefaults is false when id is set', () => {
    const wrapper = mountForm({ modelValue: { id: 1 } })
    // onMounted should set this to false
    return new Promise((resolve) =>
      setTimeout(() => {
        expect(wrapper.vm.$.setupState.isSettingDefaults).toBe(false)
        resolve()
      }, 50)
    )
  })

  it('handleFormSubmitted with applyFormRules and isFormRuleQualified false emits formValue', async () => {
    const wrapper = mountForm({ applyFormRules: true, modelValue: { id: 1 } })
    const state = wrapper.vm.$.setupState
    await state.handleFormSubmitted()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('fieldMap is an object built from external+custom fields', () => {
    const wrapper = mountForm()
    expect(typeof wrapper.vm.$.setupState.fieldMap).toBe('object')
  })

  it('handleFieldBlur applies form rules result', async () => {
    const wrapper = shallowMount(AssetForm, {
      props: {
        applyFormRules: true,
        modelValue: { id: 1, fieldValueDetailsForAssetType: {} },
        moduleName: 'asset',
      },
      global: {
        provide: {
          formRulesContext: {
            isFormRuleQualified: () => true,
            executeFormRules: vi.fn(),
            handleRemoveExecutedScript: vi.fn(),
            updatedResource: { displayName: 'Updated' },
            fieldRulesState: {},
            showEditFormModal: false,
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.isSettingDefaults = false
    state.handleFieldBlur({ displayName: 'X' })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('handleFieldBlur early returns when isSettingDefaults true', () => {
    const wrapper = mountForm({ applyFormRules: true })
    const state = wrapper.vm.$.setupState
    state.isSettingDefaults = true
    expect(() => state.handleFieldBlur({ displayName: 'X' })).not.toThrow()
  })

  it('isHide returns false when applyFormRules but no rules', () => {
    const wrapper = mountForm({ applyFormRules: true, moduleName: 'asset' })
    expect(wrapper.vm.$.setupState.isHide('displayName')).toBeFalsy()
  })

  it('mandatoryRules returns required when isDirty and mandatory', async () => {
    const wrapper = shallowMount(AssetForm, {
      props: { applyFormRules: true, modelValue: {}, moduleName: 'asset' },
      global: {
        provide: {
          formRulesContext: {
            isFormRuleQualified: () => false,
            executeFormRules: vi.fn(),
            handleRemoveExecutedScript: vi.fn(),
            updatedResource: {},
            fieldRulesState: { displayName: { isDirty: true, mandatory: true } },
            showEditFormModal: false,
          },
        },
      },
    })
    const r = wrapper.vm.$.setupState.mandatoryRules('displayName')
    expect(r.required).toBe(true)
    expect(r.nonzero).toBe(true)
  })

  it('isDisabled returns disable state when applyFormRules', async () => {
    const wrapper = shallowMount(AssetForm, {
      props: { applyFormRules: true, modelValue: {}, moduleName: 'asset' },
      global: {
        provide: {
          formRulesContext: {
            isFormRuleQualified: () => false,
            executeFormRules: vi.fn(),
            handleRemoveExecutedScript: vi.fn(),
            updatedResource: {},
            fieldRulesState: { displayName: { disable: true } },
            showEditFormModal: false,
          },
        },
      },
    })
    expect(wrapper.vm.$.setupState.isDisabled('displayName')).toBe(true)
  })

  it('getFieldOptions returns visible/hidden keys when applyFormRules', async () => {
    const wrapper = shallowMount(AssetForm, {
      props: { applyFormRules: true, modelValue: {}, moduleName: 'asset' },
      global: {
        provide: {
          formRulesContext: {
            isFormRuleQualified: () => false,
            executeFormRules: vi.fn(),
            handleRemoveExecutedScript: vi.fn(),
            updatedResource: {},
            fieldRulesState: { productId: { visibleOptionsKeys: [1, 2], hiddenOptionsKeys: [3] } },
            showEditFormModal: false,
          },
        },
      },
    })
    const r = wrapper.vm.$.setupState.getFieldOptions('productId')
    expect(r.visibleOptionsKeys).toEqual([1, 2])
    expect(r.hiddenOptionsKeys).toEqual([3])
  })

  it('handleFormSubmitted with applyFormRules and qualified rules executes', async () => {
    const wrapper = shallowMount(AssetForm, {
      props: { applyFormRules: true, modelValue: { id: 5, assetTypeId: 1 }, moduleName: 'asset' },
      global: {
        provide: {
          formRulesContext: {
            isFormRuleQualified: () => true,
            executeFormRules: vi.fn(),
            handleRemoveExecutedScript: vi.fn(),
            updatedResource: { priority: 'high' },
            fieldRulesState: {},
            showEditFormModal: false,
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    await state.handleFormSubmitted()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  // Bug 43042: a plain "Hide" rule wipes assetTypeId/displayName to undefined
  // (provider writes f.defaultValue). For these always-required fields that
  // invalid value blocks submit with "Invalid Data Input". The user's selection
  // must be preserved when the field is only hidden.
  it('handleFieldBlur preserves hidden Asset Type value (Bug 43042)', async () => {
    const wrapper = shallowMount(AssetForm, {
      props: {
        applyFormRules: true,
        modelValue: { assetTypeId: 5, fieldValueDetailsForAssetType: {} },
        moduleName: 'asset',
      },
      global: {
        provide: {
          formRulesContext: {
            isFormRuleQualified: () => true,
            executeFormRules: vi.fn(),
            handleRemoveExecutedScript: vi.fn(),
            // provider wiped the value to undefined on Hide
            updatedResource: { assetTypeId: undefined },
            fieldRulesState: { assetTypeId: { hide: true, isDirty: true } },
            showEditFormModal: false,
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.isSettingDefaults = false
    state.handleFieldBlur({ productId: 3 })
    await wrapper.vm.$nextTick()
    const changed = wrapper.emitted('change').at(-1)[0]
    // Would be undefined without the fix
    expect(changed.assetTypeId).toBe(5)
  })

  it('handleFieldBlur does NOT preserve when field is not hidden', async () => {
    const wrapper = shallowMount(AssetForm, {
      props: {
        applyFormRules: true,
        modelValue: { assetTypeId: 5, fieldValueDetailsForAssetType: {} },
        moduleName: 'asset',
      },
      global: {
        provide: {
          formRulesContext: {
            isFormRuleQualified: () => true,
            executeFormRules: vi.fn(),
            handleRemoveExecutedScript: vi.fn(),
            // explicit clear via set-value action (field visible) → honor it
            updatedResource: { assetTypeId: 9 },
            fieldRulesState: {},
            showEditFormModal: false,
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.isSettingDefaults = false
    state.handleFieldBlur({ productId: 3 })
    await wrapper.vm.$nextTick()
    const changed = wrapper.emitted('change').at(-1)[0]
    expect(changed.assetTypeId).toBe(9)
  })

  it('handleFormSubmitted submits preserved hidden Asset Type (Bug 43042)', async () => {
    const wrapper = shallowMount(AssetForm, {
      props: {
        applyFormRules: true,
        modelValue: { id: 5, assetTypeId: 1 },
        moduleName: 'asset',
      },
      global: {
        provide: {
          formRulesContext: {
            isFormRuleQualified: () => true,
            executeFormRules: vi.fn(),
            handleRemoveExecutedScript: vi.fn(),
            updatedResource: { assetTypeId: undefined },
            fieldRulesState: {
              assetTypeId: { hide: true, isDirty: true },
            },
            showEditFormModal: false,
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    await state.handleFormSubmitted()
    const payload = wrapper.emitted('submit').at(-1)[0]
    expect(payload.assetTypeId).toBe(1)
    // type must resolve from the preserved id, not the wiped undefined
    expect(payload.type).toBe('HardwareAssetRest')
  })

  it('handleFieldChange schedules blur when applyFormRules', () => {
    vi.useFakeTimers()
    const wrapper = mountForm({ applyFormRules: true })
    const state = wrapper.vm.$.setupState
    state.handleFieldChange({ statusId: 5 })
    expect(state.formValue.statusId).toBe(5)
    vi.advanceTimersByTime(300)
    vi.useRealTimers()
  })
})

// ---------------------------------------------------------------------------
// v-model wiring — every system field binds v-model="formValue.<path>" on a
// FlotoFormItem carrying a distinct id. formValue is a writable computed whose
// getter returns the live object, so field edits mutate it in place.
// ---------------------------------------------------------------------------
describe('AssetForm — system field v-model bindings', () => {
  const itemById = (w, id) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

  const state = (w) => w.vm.$.setupState

  beforeEach(() => vi.clearAllMocks())

  // [FlotoFormItem id, formValue path, value emitted through update:modelValue]
  const assetFields = [
    ['name-input', 'displayName', 'My Asset'],
    ['product-picker', 'productId', 11],
    ['vendor-picker', 'vendorId', 12],
    ['managed-by-group-picker', 'managedByGroupId', 13],
    ['managed-by-picker', 'managedById', 14],
    ['department-picker', 'assignedDepartmentId', 15],
    ['location-picker', 'locationId', 16],
    ['asset-group-picker', 'assetGroupId', 17],
    ['used-by-picker', 'assignedUserIds', [18, 19]],
    ['acquition-date-picker', 'acquitionTime', 1700000000000],
    ['assignment-date-picker', 'assignmentTime', 1700000000001],
    ['status-picker', 'statusId', 20],
    ['impact-picker', 'impactId', 21],
    ['category-picker', 'categoryId', 22],
    ['barcode-input', 'barCode', 'BC-1'],
    ['tags-picker', 'tags', ['t1']],
    ['description-input', 'description', 'some description'],
  ]

  // Only rendered once the selected asset type resolves to Hardware (or
  // Non-IT); assetTypeId 1 maps to 'Hardware' -> HardwareAssetRest via mocks.
  const hardwareOnlyFields = [
    ['serial-number-input', 'serialNumber', 'SN-1'],
    ['warranty-start-date-picker', 'warrantyStartDate', 1700000000002],
    ['warranty-expiration-date-picker', 'warrentyExpirationDate', 1700000000003],
    ['manufacturer-picker', 'manufacturerId', 23],
    ['ip-address-input', 'ipAddress', '10.0.0.1'],
    ['host-name', 'hostName', 'host-1'],
  ]

  assetFields.forEach(([id, path, value]) => {
    it(`renders the ${id} field for the asset module`, () => {
      const w = mountForm({ moduleName: 'asset' })
      expect(itemById(w, id)).toBeDefined()
    })

    it(`writes formValue.${path} when ${id} emits update:modelValue`, async () => {
      const w = mountForm({ moduleName: 'asset' })
      await itemById(w, id).vm.$emit('update:modelValue', value)
      expect(state(w).formValue[path]).toEqual(value)
    })
  })

  hardwareOnlyFields.forEach(([id, path, value]) => {
    it(`hides the ${id} field until a hardware asset type is selected`, () => {
      expect(itemById(mountForm({ moduleName: 'asset' }), id)).toBeUndefined()
    })

    it(`renders the ${id} field for a hardware asset type`, () => {
      const w = mountForm({ moduleName: 'asset', modelValue: { assetTypeId: 1 } })
      expect(itemById(w, id)).toBeDefined()
    })

    it(`writes formValue.${path} when ${id} emits update:modelValue`, async () => {
      const w = mountForm({ moduleName: 'asset', modelValue: { assetTypeId: 1 } })
      await itemById(w, id).vm.$emit('update:modelValue', value)
      expect(state(w).formValue[path]).toEqual(value)
    })
  })

  it('writes formValue.assetTypeId when the asset type field emits update:modelValue', async () => {
    const w = mountForm({ moduleName: 'asset' })
    await itemById(w, 'asset-type-picker').vm.$emit('update:modelValue', 1)
    expect(state(w).formValue.assetTypeId).toBe(1)
  })

  it('binds the attachment field, which carries a label instead of an id', async () => {
    const w = mountForm({ moduleName: 'asset' })
    const attachmentItem = w
      .findAllComponents({ name: 'FlotoFormItem' })
      .find((c) => c.attributes('label') === 'attachment')
    expect(attachmentItem).toBeDefined()
    await attachmentItem.vm.$emit('update:modelValue', [{ id: 'f1' }])
    expect(state(w).formValue.fileAttachments).toEqual([{ id: 'f1' }])
  })

  it('keeps separate fields independent of each other', async () => {
    const w = mountForm({ moduleName: 'asset', modelValue: { assetTypeId: 1 } })
    await itemById(w, 'barcode-input').vm.$emit('update:modelValue', 'BC-9')
    await itemById(w, 'serial-number-input').vm.$emit('update:modelValue', 'SN-9')
    expect(state(w).formValue.barCode).toBe('BC-9')
    expect(state(w).formValue.serialNumber).toBe('SN-9')
  })
})

describe('AssetForm — inner control v-model bindings', () => {
  const state = (w) => w.vm.$.setupState

  beforeEach(() => vi.clearAllMocks())

  it('writes formValue.productId when the inner ProductPicker emits update:modelValue', async () => {
    const w = mountForm({ moduleName: 'asset' })
    await w.findComponent({ name: 'ProductPicker' }).vm.$emit('update:modelValue', 31)
    expect(state(w).formValue.productId).toBe(31)
  })

  it('writes formValue.vendorId when the inner VendorPicker emits update:modelValue', async () => {
    const w = mountForm({ moduleName: 'asset' })
    await w.findComponent({ name: 'VendorPicker' }).vm.$emit('update:modelValue', 32)
    expect(state(w).formValue.vendorId).toBe(32)
  })

  it('runs on_field_change form rules when the inner Used By picker emits update:modelValue (BugHunt #569)', async () => {
    vi.useFakeTimers()
    const executeFormRules = vi.fn()
    const w = shallowMount(AssetForm, {
      props: { applyFormRules: true, modelValue: {}, moduleName: 'asset' },
      global: {
        provide: {
          formRulesContext: {
            isFormRuleQualified: () => false,
            executeFormRules,
            handleRemoveExecutedScript: vi.fn(),
            updatedResource: {},
            fieldRulesState: {},
            showEditFormModal: false,
          },
        },
      },
    })
    state(w).isSettingDefaults = false
    await w.findComponent({ name: 'FlotoRequesterPicker' }).vm.$emit('update:modelValue', [51, 52])
    vi.advanceTimersByTime(250)
    vi.useRealTimers()
    expect(state(w).formValue.assignedUserIds).toEqual([51, 52])
    expect(executeFormRules).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ triggerFields: ['assignedUserIds'] })
    )
  })

  it('writes formValue.description when the inner FlotoRichEditor emits update:modelValue', async () => {
    const w = mountForm({ moduleName: 'asset' })
    await w.findComponent({ name: 'FlotoRichEditor' }).vm.$emit('update:modelValue', '<p>hi</p>')
    expect(state(w).formValue.description).toBe('<p>hi</p>')
  })

  it('writes formValue.fileAttachments when the inner FlotoAttachment emits update:modelValue', async () => {
    const w = mountForm({ moduleName: 'asset' })
    await w.findComponent({ name: 'FlotoAttachment' }).vm.$emit('update:modelValue', [{ id: 'f2' }])
    expect(state(w).formValue.fileAttachments).toEqual([{ id: 'f2' }])
  })
})

describe('AssetForm — CMDB-specific v-model bindings', () => {
  const itemById = (w, id) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

  const state = (w) => w.vm.$.setupState

  beforeEach(() => vi.clearAllMocks())

  it('binds the name field to ciDisplayName for CMDB', async () => {
    const w = mountForm({ moduleName: 'cmdb' })
    await itemById(w, 'name-input').vm.$emit('update:modelValue', 'My CI')
    expect(state(w).formValue.ciDisplayName).toBe('My CI')
    expect(state(w).formValue.displayName).toBeUndefined()
  })

  it('binds the ci type field to ciTypeId for CMDB', async () => {
    const w = mountForm({ moduleName: 'cmdb' })
    await itemById(w, 'ci-type-picker').vm.$emit('update:modelValue', 41)
    expect(state(w).formValue.ciTypeId).toBe(41)
  })

  it('binds the inner FlotoCITypePicker to ciTypeId for CMDB', async () => {
    const w = mountForm({ moduleName: 'cmdb' })
    await w.findComponent({ name: 'FlotoCITypePicker' }).vm.$emit('update:modelValue', 42)
    expect(state(w).formValue.ciTypeId).toBe(42)
  })

  it('binds the inner FlotoStatusPicker to ciStatusId for CMDB', async () => {
    const w = mountForm({ moduleName: 'cmdb' })
    await w.findComponent({ name: 'FlotoStatusPicker' }).vm.$emit('update:modelValue', 43)
    expect(state(w).formValue.ciStatusId).toBe(43)
    expect(state(w).formValue.statusId).toBeUndefined()
  })

  it('still binds the wrapping status FlotoFormItem to statusId for CMDB', async () => {
    const w = mountForm({ moduleName: 'cmdb' })
    await itemById(w, 'status-picker').vm.$emit('update:modelValue', 45)
    expect(state(w).formValue.statusId).toBe(45)
  })

  it('binds the group field to ciGroupId for CMDB', async () => {
    const w = mountForm({ moduleName: 'cmdb' })
    await itemById(w, 'ci-group-picker').vm.$emit('update:modelValue', 44)
    expect(state(w).formValue.ciGroupId).toBe(44)
  })

  it('does not render the asset-only type picker for CMDB', () => {
    const w = mountForm({ moduleName: 'cmdb' })
    expect(itemById(w, 'asset-type-picker')).toBeUndefined()
  })
})

describe('AssetForm — v-model with withSubmit false', () => {
  beforeEach(() => vi.clearAllMocks())

  it('writes field edits into the modelValue object passed by the parent', async () => {
    const modelValue = {}
    const w = mountForm({ moduleName: 'asset', withSubmit: false, modelValue })
    const item = w
      .findAllComponents({ name: 'FlotoFormItem' })
      .find((c) => c.attributes('id') === 'barcode-input')
    await item.vm.$emit('update:modelValue', 'BC-EXT')
    expect(modelValue.barCode).toBe('BC-EXT')
  })

  // Custom-field typing replaces formValue; the asset-type field lists must not rebuild.
  describe('asset-type field lists while typing', () => {
    it('are not rebuilt when only a custom field changes', () => {
      const state = mountForm({ modelValue: { assetTypeId: 1 } }).vm.$.setupState
      const types = state.selectedAssetTypes
      const fields = state.availableCustomFieldForAssetType
      expect(types.list).toHaveLength(1)
      state.handleCustomFieldChange({ 501: 'typed' })
      expect(state.selectedAssetTypes).toBe(types)
      expect(state.availableCustomFieldForAssetType).toBe(fields)
    })

    it('are rebuilt when the asset type changes', () => {
      const state = mountForm({ modelValue: { assetTypeId: 1 } }).vm.$.setupState
      const types = state.selectedAssetTypes
      state.formValue = { ...state.formValue, assetTypeId: 2 }
      expect(state.selectedAssetTypes).not.toBe(types)
    })
  })
})

describe('AssetForm asset-type picker restriction (Bug 51007)', () => {
  const slotStub = (name) => ({
    name,
    setup:
      (_, { slots }) =>
      () =>
        h('div', slots.default?.()),
  })
  const PickerStub = {
    name: 'FlotoAssetTypePicker',
    props: ['availableAssetType', 'value'],
    setup: () => () => h('div'),
  }
  const mountWithPicker = (props = {}) =>
    mount(AssetForm, {
      props: { modelValue: {}, moduleName: 'asset', ...props },
      global: {
        components: {
          FlotoContentLoader: slotStub('FlotoContentLoader'),
          FlotoForm: slotStub('FlotoForm'),
          MRow: slotStub('MRow'),
          MCol: slotStub('MCol'),
          FlotoFormItem: slotStub('FlotoFormItem'),
          FlotoAssetTypePicker: PickerStub,
        },
        stubs: {
          FlotoContentLoader: false,
          FlotoForm: false,
          MRow: false,
          MCol: false,
          FlotoFormItem: false,
          FlotoAssetTypePicker: false,
        },
      },
    })

  it('forwards availableAssetType to the picker on create so consumables are excluded', () => {
    const types = ['Hardware', 'Software', 'Non IT']
    const picker = mountWithPicker({ availableAssetType: types }).findComponent(PickerStub)
    expect(picker.exists()).toBe(true)
    expect(picker.props('availableAssetType')).toEqual(types)
  })

  it('leaves the picker unrestricted when no availableAssetType is passed', () => {
    const picker = mountWithPicker().findComponent(PickerStub)
    expect(picker.exists()).toBe(true)
    expect(picker.props('availableAssetType')).toBeUndefined()
  })
})
