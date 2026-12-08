import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

vi.mock('@/state/asset-type/assetTypeStore', () => ({
  useAssetTypeStore: vi.fn(() => ({
    assetTypes: [],
  })),
}))

vi.mock('@/state/ci-type', () => ({
  useCiTypeStore: vi.fn(() => ({
    ciTypes: [],
  })),
}))

vi.mock('@/state/msp-config/mspConfigStore', () => ({
  useMspConfigStore: vi.fn(() => ({
    enableMsp: false,
  })),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({
    assetForm: { value: { fields: [] } },
    assetLoading: { loading: { value: false } },
  })),
  useFormMethods: vi.fn(() => ({
    fetchForm: vi.fn(),
  })),
}))

vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: vi.fn(() => vi.fn().mockResolvedValue({})),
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
  findValuePathWithItems: vi.fn(() => []),
}))

vi.mock('../helpers/asset-type', () => ({
  assetTypeModuleMap: { Hardware: 'HardwareAssetRest', Software: 'SoftwareAssetRest' },
  assetTypeRest: {
    HARDWARE: 'HardwareAssetRest',
    SOFTWARE: 'SoftwareAssetRest',
    NONIT: 'NonITAssetRest',
    CONSUMABLE: 'ConsumableAssetRest',
  },
  getAssetTypeSystemName: { computer: 'computer' },
}))

vi.mock('../helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: vi.fn(() => []),
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
  customFieldAttributesModuleName: vi.fn(() => 'asset'),
  customFieldForAssetType: vi.fn(() => []),
}))

vi.mock('@data/form-rules', () => ({
  executionTypeMap: { create_and_edit: 'create_and_edit', edit: 'edit', create: 'create' },
  eventTypeMap: { load: 'load', change: 'change', submit: 'submit' },
  mandatorySystemFieldParamNames: ['statusId', 'impactId', 'priorityId'],
}))

vi.mock('@data/qualification-execution', () => ({
  fieldValueParamName: [],
  ReferencedSystemFieldValue: vi.fn((v) => v),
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

import AssetForm from '../../components/asset-form.vue'

describe('AssetForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const wrap = (overrides = {}) =>
    shallowMount(AssetForm, {
      props: {
        moduleName: 'asset',
        modelValue: { id: null },
        processing: false,
        withSubmit: true,
        applyFormRules: false,
        ...overrides,
      },
      global: { renderStubDefaultSlot: true },
    })

  it('renders without errors', async () => {
    const wrapper = wrap()
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoForm', () => {
    const wrapper = wrap()
    const form = wrapper.findComponent({ name: 'FlotoForm' })
    expect(form.exists()).toBe(true)
  })

  it('renders FlotoContentLoader', () => {
    const wrapper = wrap()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = wrap({ moduleName: 'asset' })
    expect(wrapper.props('moduleName')).toBe('asset')
  })

  it('accepts modelValue prop', () => {
    const wrapper = wrap({ modelValue: { id: 5, displayName: 'Test' } })
    expect(wrapper.props('modelValue')).toEqual({ id: 5, displayName: 'Test' })
  })

  it('accepts processing prop', () => {
    const wrapper = wrap({ processing: true })
    expect(wrapper.props('processing')).toBe(true)
  })

  it('accepts withSubmit prop', () => {
    const wrapper = wrap({ withSubmit: false })
    expect(wrapper.props('withSubmit')).toBe(false)
  })

  it('accepts applyFormRules prop', () => {
    const wrapper = wrap({ applyFormRules: true })
    expect(wrapper.props('applyFormRules')).toBe(true)
  })

  it('formValue returns modelValue when withSubmit is false', () => {
    const modelValue = { id: 1, displayName: 'My Asset' }
    const wrapper = wrap({ withSubmit: false, modelValue })
    const state = wrapper.vm.$.setupState
    expect(state.formValue).toEqual(modelValue)
  })

  it('isHide returns false when applyFormRules is false', () => {
    const wrapper = wrap({ applyFormRules: false })
    const state = wrapper.vm.$.setupState
    expect(state.isHide('displayName')).toBe(false)
  })

  it('isDisabled returns false when applyFormRules is false', () => {
    const wrapper = wrap({ applyFormRules: false })
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled('displayName')).toBe(false)
  })

  it('mandatoryRules returns empty object when applyFormRules is false', () => {
    const wrapper = wrap({ applyFormRules: false })
    const state = wrapper.vm.$.setupState
    expect(state.mandatoryRules('statusId')).toEqual({})
  })

  it('getFieldOptions returns empty object when applyFormRules is false', () => {
    const wrapper = wrap({ applyFormRules: false })
    const state = wrapper.vm.$.setupState
    expect(state.getFieldOptions('locationId')).toEqual({})
  })

  it('isSoftware is false when no assetType selected', () => {
    const wrapper = wrap({ modelValue: { assetTypeId: null } })
    const state = wrapper.vm.$.setupState
    expect(state.isSoftware).toBe(false)
  })

  it('isConsumable is false when no assetType selected', () => {
    const wrapper = wrap({ modelValue: { assetTypeId: null } })
    const state = wrapper.vm.$.setupState
    expect(state.isConsumable).toBe(false)
  })

  it('isHardware is false when no assetType selected', () => {
    const wrapper = wrap({ modelValue: { assetTypeId: null } })
    const state = wrapper.vm.$.setupState
    expect(state.isHardware).toBe(false)
  })

  it('customFieldsForAll is empty when no fields', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.customFieldsForAll).toEqual([])
  })

  it('exposes submit method via defineExpose', () => {
    const wrapper = wrap()
    expect(typeof wrapper.vm.submit).toBe('function')
  })

  it('emits data-fetching on mount due to watch with immediate', async () => {
    const wrapper = wrap()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('data-fetching')).toBeTruthy()
  })

  it('handleFieldChange updates formValue when not applyFormRules', () => {
    const wrapper = wrap({ withSubmit: true, modelValue: { id: null } })
    const state = wrapper.vm.$.setupState
    state.handleFieldChange({ displayName: 'New Name' })
    expect(state.formValue.displayName).toBe('New Name')
  })

  it('handleCustomFieldChange merges custom field values', () => {
    const wrapper = wrap({ withSubmit: true, modelValue: { id: null, fieldValueDetails: {} } })
    const state = wrapper.vm.$.setupState
    state.handleCustomFieldChange({ 123: 'someValue', name: 'ignored' })
    expect(state.formValue['123']).toBe('someValue')
  })

  it('emit change when withSubmit false and formValue is set', async () => {
    const wrapper = wrap({ withSubmit: false, modelValue: { id: null } })
    const state = wrapper.vm.$.setupState
    state.formValue = { id: null, statusId: 2 }
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('handles CMDB moduleName', () => {
    const wrapper = wrap({ moduleName: 'cmdb', modelValue: { id: null } })
    expect(wrapper.props('moduleName')).toBe('cmdb')
    expect(wrapper.exists()).toBe(true)
  })
})

describe('AssetForm - warranty expiration min-date', () => {
  // Local stub that declares minDate so the bound value is readable via props()
  const DatePickerStub = {
    name: 'FlotoDatePicker',
    props: ['minDate', 'modelValue', 'showTime', 'disabled'],
    template: '<div class="stub-date-picker" />',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const mountHardware = async (modelValue) => {
    // Drive isHardware = true: assetType resolves to a Hardware root
    const { findValuePathWithItems } = await import('@data/recursive')
    findValuePathWithItems.mockReturnValue([{ systemName: 'Hardware' }])
    const wrapper = shallowMount(AssetForm, {
      props: {
        moduleName: 'asset',
        withSubmit: false,
        applyFormRules: false,
        processing: false,
        modelValue: { id: 1, assetTypeId: 10, ...modelValue },
      },
      global: {
        renderStubDefaultSlot: true,
        stubs: { FlotoDatePicker: DatePickerStub },
      },
    })
    await flushPromises()
    return wrapper
  }

  it('renders warranty pickers for a hardware asset (isHardware true)', async () => {
    const wrapper = await mountHardware({ warrantyStartDate: 1000 })
    expect(wrapper.vm.$.setupState.isHardware).toBe(true)
    expect(wrapper.findAllComponents(DatePickerStub).length).toBeGreaterThan(0)
  })

  it('binds warrantyStartDate as the expiration picker min-date', async () => {
    const wrapper = await mountHardware({ warrantyStartDate: 1717804800000 })
    const minDates = wrapper.findAllComponents(DatePickerStub).map((c) => c.props('minDate'))
    // The expiration picker receives warrantyStartDate as its min-date
    expect(minDates).toContain(1717804800000)
  })

  it('passes undefined min-date when warrantyStartDate is empty', async () => {
    const wrapper = await mountHardware({ warrantyStartDate: undefined })
    const minDates = wrapper.findAllComponents(DatePickerStub).map((c) => c.props('minDate'))
    // With no start date, the expiration min-date falls back to undefined (no constraint)
    expect(minDates.every((v) => v === undefined)).toBe(true)
  })
})

// Imp 36607 — "Append Tags to Existing Tags": the submit override loop must union
// the rule-configured tags with the tags currently on the form (Set dedupe,
// existing first) instead of replacing them, mirroring form-consumer and
// ticket-form-edit. Guards the stale-setValue case: rule ran on load, user
// added tags afterwards, submit must not drop them.
describe('AssetForm — Append Tags to Existing Tags on submit (Imp 36607)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const mountWithRules = (tagsRuleState, currentTags) =>
    shallowMount(AssetForm, {
      props: {
        moduleName: 'asset',
        modelValue: { id: 1, tags: currentTags },
        processing: false,
        withSubmit: true,
        applyFormRules: true,
      },
      global: {
        renderStubDefaultSlot: true,
        provide: {
          formRulesContext: {
            isFormRuleQualified: () => true,
            executeFormRules: vi.fn(),
            handleRemoveExecutedScript: vi.fn(),
            updatedResource: { tags: currentTags },
            fieldRulesState: { tags: tagsRuleState },
            showEditFormModal: false,
          },
        },
      },
    })

  it('unions configured tags with current form tags when appendTags=true', async () => {
    const wrapper = mountWithRules({ setValue: ['B', 'C'], appendTags: true }, ['A', 'B'])
    await wrapper.vm.$.setupState.handleFormSubmitted()
    const submitted = wrapper.emitted('submit')
    expect(submitted).toBeTruthy()
    expect(submitted[0][0].tags).toEqual(['A', 'B', 'C'])
  })

  it('replaces current tags when appendTags=false (default behavior)', async () => {
    const wrapper = mountWithRules({ setValue: ['B', 'C'], appendTags: false }, ['A', 'B'])
    await wrapper.vm.$.setupState.handleFormSubmitted()
    expect(wrapper.emitted('submit')[0][0].tags).toEqual(['B', 'C'])
  })

  it('replaces when appendTags flag is absent (old rules, backward compat)', async () => {
    const wrapper = mountWithRules({ setValue: ['B', 'C'] }, ['A', 'B'])
    await wrapper.vm.$.setupState.handleFormSubmitted()
    expect(wrapper.emitted('submit')[0][0].tags).toEqual(['B', 'C'])
  })

  it('appendTags with no existing tags submits just the configured tags', async () => {
    const wrapper = mountWithRules({ setValue: ['X'], appendTags: true }, undefined)
    await wrapper.vm.$.setupState.handleFormSubmitted()
    expect(wrapper.emitted('submit')[0][0].tags).toEqual(['X'])
  })
})

describe('AssetForm - vendor system field (Improvement 42500)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const mountVendor = async (props = {}, systemName) => {
    const { findValuePathWithItems } = await import('@data/recursive')
    findValuePathWithItems.mockReturnValue(systemName ? [{ systemName }] : [])
    const wrapper = shallowMount(AssetForm, {
      props: {
        moduleName: 'asset',
        modelValue: { id: null },
        processing: false,
        withSubmit: true,
        applyFormRules: false,
        ...props,
      },
      global: { renderStubDefaultSlot: true },
    })
    await flushPromises()
    return wrapper
  }

  it('renders VendorPicker for the asset module and binds vendorId', async () => {
    const wrapper = await mountVendor({ modelValue: { id: null, vendorId: 42 } })
    const picker = wrapper.findComponent({ name: 'VendorPicker' })
    expect(picker.exists()).toBe(true)
    expect(picker.props('modelValue')).toBe(42)
  })

  it('renders VendorPicker for a hardware asset type', async () => {
    const wrapper = await mountVendor({ modelValue: { id: 1, assetTypeId: 10 } }, 'Hardware')
    expect(wrapper.vm.$.setupState.isHardware).toBe(true)
    expect(wrapper.findComponent({ name: 'VendorPicker' }).exists()).toBe(true)
  })

  it('does NOT render VendorPicker for a consumable asset type', async () => {
    const wrapper = await mountVendor(
      { modelValue: { id: 1, assetTypeId: 10 } },
      'Consumable Assets'
    )
    expect(wrapper.vm.$.setupState.isConsumable).toBe(true)
    expect(wrapper.findComponent({ name: 'VendorPicker' }).exists()).toBe(false)
  })

  it('does NOT render VendorPicker for the CMDB module', async () => {
    const wrapper = await mountVendor({ moduleName: 'cmdb' })
    expect(wrapper.findComponent({ name: 'VendorPicker' }).exists()).toBe(false)
  })

  it('vendor change flows through handleFieldChange into formValue', async () => {
    const wrapper = await mountVendor()
    const state = wrapper.vm.$.setupState
    state.handleFieldChange({ vendorId: 7 })
    expect(state.formValue.vendorId).toBe(7)
  })

  it('vendor is not hard-required by default (mandatoryRules empty)', async () => {
    const wrapper = await mountVendor()
    expect(wrapper.vm.$.setupState.mandatoryRules('vendorId')).toEqual({})
  })
})

// ---------------------------------------------------------------------------
// The company field is only rendered when MSP is enabled, so its v-model can
// only be exercised from this file, where the msp store mock is a vi.fn().
// ---------------------------------------------------------------------------
describe('AssetForm — MSP company v-model binding', () => {
  const mountWithMsp = async (enableMsp) => {
    const { useMspConfigStore } = await import('@/state/msp-config/mspConfigStore')
    vi.mocked(useMspConfigStore).mockReturnValue({ enableMsp })
    return shallowMount(AssetForm, {
      props: {
        moduleName: 'asset',
        modelValue: { id: null },
        processing: false,
        withSubmit: true,
        applyFormRules: false,
      },
      global: { renderStubDefaultSlot: true },
    })
  }

  const companyItem = (w) =>
    w
      .findAllComponents({ name: 'FlotoFormItem' })
      .find((c) => c.attributes('id') === 'company-picker')

  afterEach(async () => {
    const { useMspConfigStore } = await import('@/state/msp-config/mspConfigStore')
    vi.mocked(useMspConfigStore).mockReturnValue({ enableMsp: false })
  })

  it('hides the company field when MSP is disabled', async () => {
    const w = await mountWithMsp(false)
    expect(companyItem(w)).toBeUndefined()
  })

  it('renders the company field when MSP is enabled', async () => {
    const w = await mountWithMsp(true)
    expect(companyItem(w)).toBeDefined()
  })

  it('writes formValue.companyId when the company field emits update:modelValue', async () => {
    const w = await mountWithMsp(true)
    await companyItem(w).vm.$emit('update:modelValue', 24)
    expect(w.vm.$.setupState.formValue.companyId).toBe(24)
  })

  it('writes formValue.companyId from the inner CompanyPicker too', async () => {
    const w = await mountWithMsp(true)
    await w.findComponent({ name: 'CompanyPicker' }).vm.$emit('update:modelValue', 25)
    expect(w.vm.$.setupState.formValue.companyId).toBe(25)
  })
})
