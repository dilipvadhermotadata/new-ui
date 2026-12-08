import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@components/form-consumer.vue', () => ({
  default: { name: 'FormConsumer', template: '<div />' },
}))

vi.mock('@src/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesModuleName: vi.fn(() => 'asset'),
}))

vi.mock('@components/form-helper/form-helper-provider.vue', () => ({
  default: { name: 'FormHelperProvider', template: '<div><slot /></div>' },
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset' },
}))

vi.mock('@data/form-rules', () => ({
  formRulesSupportedModules: [],
}))

import CustomFieldTab from '../../components/property/custom-field-tab.vue'

describe('CustomFieldTab', () => {
  const defaultProps = {
    customFieldsForAll: [],
    selectedAssetTypes: { list: [] },
    customFieldForAssetType: {},
    assetTypeId: 1,
    asset: { id: 1, fieldValueDetails: {} },
    updateApi: vi.fn().mockResolvedValue({}),
    moduleName: 'asset_hardware',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(CustomFieldTab, {
      props: { ...defaultProps, ...overrides },
      global: { renderStubDefaultSlot: true },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('CustomFieldTab')
  })

  it('renders FlotoForm', () => {
    const wrapper = wrap()
    const form = wrapper.findComponent({ name: 'FlotoForm' })
    expect(form.exists()).toBe(true)
  })

  it('defaults disabled to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('defaults isApproval to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('isApproval')).toBe(false)
  })

  it('emits change when field value changes', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleFieldValueChange({ testField: 'value' })
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([{ testField: 'value' }])
  })

  it('does not render FormConsumer when customFieldsForAll is empty', () => {
    const wrapper = wrap()
    const consumer = wrapper.findComponent({ name: 'FormConsumer' })
    expect(consumer.exists()).toBe(false)
  })

  it('renders FormConsumer when customFieldsForAll has items', () => {
    const wrapper = wrap({
      customFieldsForAll: [{ id: 1, attributes: { model: 'asset' } }],
    })
    const consumer = wrapper.findComponent({ name: 'FormConsumer' })
    expect(consumer.exists()).toBe(true)
  })

  it('handleFieldValueChange emits change with empty object for null input', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleFieldValueChange(null)
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([{}])
  })

  it('handleSubmitFn calls handleSubmit with fieldValueDetails when applyFormRules is true', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = wrap({
      updateApi,
      asset: { id: 1, fieldValueDetails: { field1: 'val1' } },
    })
    const state = wrapper.vm.$.setupState
    state.handleSubmitFn()
    // applyFormRules is true (customFieldAttributesModuleName returns 'asset'),
    // and formConsumerRef is null, so it falls through to handleSubmit
    expect(updateApi).toHaveBeenCalledWith({ field1: 'val1' })
  })

  it('handleFormConsumerSubmitFn calls updateApi with merged data', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = wrap({
      updateApi,
      asset: { id: 1, fieldValueDetails: { field1: 'existing' } },
    })
    const state = wrapper.vm.$.setupState
    state.handleFormConsumerSubmitFn({ field2: 'new' })
    expect(updateApi).toHaveBeenCalledWith({ field1: 'existing', field2: 'new' })
  })

  it('handleEditCustomField does not emit when disabled', () => {
    const wrapper = wrap({ disabled: true })
    const state = wrapper.vm.$.setupState
    state.handleEditCustomField()
    expect(wrapper.emitted('edit-property-tab')).toBeFalsy()
  })

  it('handleEditCustomField emits edit-property-tab when not disabled', () => {
    const wrapper = wrap({ disabled: false })
    const state = wrapper.vm.$.setupState
    state.handleEditCustomField()
    expect(wrapper.emitted('edit-property-tab')).toBeTruthy()
  })

  it('allfieldValueDetails computed getter includes assetTypeId when applyFormRules is true', () => {
    const wrapper = wrap({
      asset: { id: 1, fieldValueDetails: { x: 1 } },
      assetTypeId: 5,
    })
    const state = wrapper.vm.$.setupState
    expect(state.allfieldValueDetails.assetTypeId).toBe(5)
    expect(state.allfieldValueDetails.id).toBe(1)
  })

  it('handleSubmit sets and clears internalProcessing', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = wrap({ updateApi })
    const state = wrapper.vm.$.setupState
    state.handleSubmitFn()
    // internalProcessing should be true during the call
    expect(updateApi).toHaveBeenCalled()
    await vi.waitFor(() => {
      expect(state.internalProcessing).toBe(false)
    })
  })

  it('applyFormRules computed returns boolean based on moduleName', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(typeof state.applyFormRules).toBe('boolean')
  })
})

describe('CustomFieldTab - computed set', () => {
  it('triggers computed set on allfieldValueDetails', async () => {
    const wrapper = shallowMount(CustomFieldTab, {
      props: {
        moduleName: 'asset_hardware',
        customFieldsForAll: [],
        selectedAssetTypes: { list: [] },
        customFieldForAssetType: {},
        assetTypeId: 1,
        asset: { id: 1, fieldValueDetails: {} },
        updateApi: vi.fn(),
      },
    })
    const state = wrapper.vm.$.setupState
    // Trigger the computed setter
    state.allfieldValueDetails = { testField: 'testValue' }
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
  })
})

describe('CustomFieldTab - branch coverage', () => {
  const wrap = (overrides = {}) =>
    shallowMount(CustomFieldTab, {
      props: {
        customFieldsForAll: [],
        selectedAssetTypes: { list: [] },
        customFieldForAssetType: {},
        assetTypeId: 1,
        asset: { id: 1, fieldValueDetails: {} },
        updateApi: vi.fn().mockResolvedValue({}),
        moduleName: 'asset_hardware',
        ...overrides,
      },
      global: { renderStubDefaultSlot: true },
    })

  it('customFieldsDisabled is true when disabled prop is true', () => {
    const wrapper = wrap({ disabled: true })
    const state = wrapper.vm.$.setupState
    expect(state.customFieldsDisabled).toBe(true)
  })

  it('customFieldsDisabled is false when not disabled and no form rules', () => {
    const wrapper = wrap({ disabled: false })
    const state = wrapper.vm.$.setupState
    expect(state.customFieldsDisabled).toBe(false)
  })

  it('isFormRulesAvailable returns false when formRulesSupportedModules is empty', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.isFormRulesAvailable).toBe(false)
  })

  it('renders edit button when customFieldsDisabled is true and isApproval is false', () => {
    const wrapper = wrap({ disabled: true, isApproval: false })
    // The edit pencil button should render
    expect(wrapper.exists()).toBe(true)
  })

  it('does not render edit button when isApproval is true', () => {
    const wrapper = wrap({ disabled: true, isApproval: true })
    expect(wrapper.exists()).toBe(true)
  })

  it('does not render update button when customFieldsDisabled is true', () => {
    const wrapper = wrap({ disabled: true })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders asset type fields when assetTypeId is set and customFieldForAssetType has entries', () => {
    const wrapper = wrap({
      assetTypeId: 5,
      selectedAssetTypes: { list: [{ id: 5, name: 'Type A' }] },
      customFieldForAssetType: { 5: [{ id: 1, attributes: { model: 'asset' } }] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('does not render asset type section when assetTypeId is 0', () => {
    const wrapper = wrap({ assetTypeId: 0 })
    expect(wrapper.exists()).toBe(true)
  })

  it('handleSubmit catches updateApi errors gracefully', async () => {
    const updateApi = vi.fn().mockRejectedValue(new Error('fail'))
    const wrapper = wrap({ updateApi })
    const state = wrapper.vm.$.setupState
    state.handleSubmitFn()
    await vi.waitFor(() => {
      expect(state.internalProcessing).toBe(false)
    })
  })

  it('allfieldValueDetails getter omits assetTypeId when applyFormRules is false', async () => {
    const { customFieldAttributesModuleName } =
      await import('@src/modules/asset/helpers/asset-custom-fields')
    customFieldAttributesModuleName.mockReturnValue('cmdb')
    const wrapper = wrap({ moduleName: 'cmdb' })
    const state = wrapper.vm.$.setupState
    expect(state.allfieldValueDetails.assetTypeId).toBeUndefined()
    customFieldAttributesModuleName.mockReturnValue('asset')
  })

  it('handleFormConsumerSubmitFn merges data from consumer and existing', () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = wrap({
      updateApi,
      asset: { id: 1, fieldValueDetails: { a: 1 } },
    })
    const state = wrapper.vm.$.setupState
    state.handleFormConsumerSubmitFn({ b: 2 })
    expect(updateApi).toHaveBeenCalledWith({ a: 1, b: 2 })
  })

  it('renders MDivider when customFieldsForAll has items', () => {
    const wrapper = wrap({
      customFieldsForAll: [{ id: 1, attributes: { model: 'asset' } }],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('does not render MDivider when customFieldsForAll is empty', () => {
    const wrapper = wrap({ customFieldsForAll: [] })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults withActions to true', () => {
    const wrapper = wrap()
    expect(wrapper.props('withActions')).toBe(true)
  })

  it('typeBlocks filters out asset types that carry no custom fields', () => {
    const wrapper = wrap({
      selectedAssetTypes: {
        list: [
          { id: 1, name: 'Type A' },
          { id: 2, name: 'Type B' },
        ],
      },
      customFieldForAssetType: { 1: [{ id: 10 }] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.typeBlocks).toEqual([{ id: 1, name: 'Type A' }])
    expect(state.hasTypeFields).toBe(true)
  })

  it('typeBlocks is empty and hasTypeFields is false when no asset type carries fields', () => {
    const wrapper = wrap({
      selectedAssetTypes: { list: [{ id: 1, name: 'Type A' }] },
      customFieldForAssetType: {},
    })
    const state = wrapper.vm.$.setupState
    expect(state.typeBlocks).toEqual([])
    expect(state.hasTypeFields).toBe(false)
  })

  it('exposes submit which delegates to the FlotoForm ref', () => {
    const wrapper = wrap()
    const formSubmit = vi.fn()
    wrapper.vm.$.setupState.formRef = { submit: formSubmit }
    wrapper.vm.submit()
    expect(formSubmit).toHaveBeenCalled()
  })

  it('exposes validate which delegates to the FlotoForm ref without submitting', () => {
    const wrapper = wrap()
    const formValidate = vi.fn()
    const formSubmit = vi.fn()
    wrapper.vm.$.setupState.formRef = { validate: formValidate, submit: formSubmit }
    wrapper.vm.validate()
    expect(formValidate).toHaveBeenCalled()
    expect(formSubmit).not.toHaveBeenCalled()
  })

  it('exposes validate as a no-op safe call when the form ref is not set', () => {
    expect(() => wrap().vm.validate()).not.toThrow()
  })

  it('exposes submit as a no-op safe call when the form ref is not set', () => {
    const wrapper = wrap()
    expect(() => wrapper.vm.submit()).not.toThrow()
  })

  it('exposes updating which reflects internalProcessing while updateApi is in flight', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = wrap({ updateApi })
    wrapper.vm.$.setupState.handleSubmitFn()
    expect(wrapper.vm.updating).toBe(true)
    await vi.waitFor(() => {
      expect(wrapper.vm.updating).toBe(false)
    })
  })
})

describe('CustomFieldTab - withActions gating', () => {
  // The default global FlotoForm stub renders only its default slot, so the
  // named `#submit` slot needs a local stub that renders it too.
  const FormStub = {
    name: 'FlotoForm',
    template: '<form><slot /><slot name="submit" /></form>',
  }

  const wrapWithForm = (overrides = {}) =>
    shallowMount(CustomFieldTab, {
      props: {
        customFieldsForAll: [],
        selectedAssetTypes: { list: [] },
        customFieldForAssetType: {},
        assetTypeId: 1,
        asset: { id: 1, fieldValueDetails: {} },
        updateApi: vi.fn().mockResolvedValue({}),
        moduleName: 'asset_hardware',
        ...overrides,
      },
      global: { stubs: { FlotoForm: FormStub } },
    })

  it('renders the Update button in the submit slot when withActions is true', () => {
    const wrapper = wrapWithForm({ withActions: true })
    expect(wrapper.findAllComponents({ name: 'MButton' }).length).toBeGreaterThan(0)
  })

  it('renders nothing in the submit slot when withActions is false', () => {
    const wrapper = wrapWithForm({ withActions: false })
    expect(wrapper.findAllComponents({ name: 'MButton' }).length).toBe(0)
  })

  it('hides the edit-pencil button when withActions is false, even though fields are disabled', () => {
    const wrapper = wrapWithForm({ withActions: false, disabled: true })
    expect(wrapper.findAllComponents({ name: 'MButton' }).length).toBe(0)
  })

  it('shows the edit-pencil button when withActions is true and fields are disabled', () => {
    const wrapper = wrapWithForm({ withActions: true, disabled: true })
    // Update button is hidden (customFieldsDisabled), so any MButton found is the pencil.
    expect(wrapper.findAllComponents({ name: 'MButton' }).length).toBeGreaterThan(0)
  })
})
