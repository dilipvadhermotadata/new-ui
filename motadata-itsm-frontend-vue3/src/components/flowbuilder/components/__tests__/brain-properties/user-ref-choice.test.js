import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

const { mockGetSupportedCustomFieldsApi } = vi.hoisted(() => ({
  mockGetSupportedCustomFieldsApi: vi.fn().mockResolvedValue([{ key: 1, text: 'Field A' }]),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../../brain-properties/forms/user-properties-form.vue', () => ({
  default: {
    name: 'UserPropertiesForm',
    template: '<div><slot /></div>',
    props: ['modelValue', 'inProgress', 'chatFlowData'],
    emits: ['submit', 'cancel'],
  },
}))
vi.mock('../../../mixins/base-brain-properties.js', () => ({
  useBaseBrainProperties: (emit) => ({ handleSubmit: () => emit('submit') }),
  baseBrainProps: {
    modelValue: { type: Object, required: true },
    inProgress: { type: Boolean, default: false },
    chatFlowData: { type: Object, default: () => ({}) },
  },
}))
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: vi.fn(() => ({ enableMsp: { value: false } })),
}))
vi.mock('../../../helpers/option-map', () => ({
  refChoiceTypeOptions: (msp) => [
    { key: 'staticlist', text: 'Static List' },
    ...(msp ? [{ key: 'msp', text: 'MSP' }] : []),
  ],
  moduleNameOptions: () => [{ key: 'request', text: 'Request' }],
}))
vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: {
    name: 'ServiceCatalogPicker',
    template: '<div />',
    props: ['modelValue', 'asInput', 'status', 'label'],
  },
}))

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getSupportedCustomFieldsApi: mockGetSupportedCustomFieldsApi,
}))

vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', REQUEST: 'request' },
}))

import UserRefChoice from '../../brain-properties/user-ref-choice.vue'

const mountComponent = (modelValue = {}) =>
  shallowMount(UserRefChoice, {
    props: { modelValue: { refChoiceType: 'staticlist', ...modelValue } },
  })

describe('UserRefChoiceBrainProperties', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('emits submit', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('refChoiceTypeOptionsList contains options', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.refChoiceTypeOptionsList.length).toBeGreaterThan(0)
  })

  it('getSupportedCustomFields is called when model is set', async () => {
    mountComponent({ model: 'request' })
    await flushPromises()
    expect(mockGetSupportedCustomFieldsApi).toHaveBeenCalledWith('request', {})
  })

  it('handleChangeRefChoice emits update:modelValue clearing dependent fields', () => {
    const wrapper = mountComponent({
      refChoiceType: 'customfield',
      model: 'request',
      customFieldId: 5,
    })
    wrapper.vm.$.setupState.handleChangeRefChoice()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].model).toBeUndefined()
    expect(emitted[0][0].customFieldId).toBeUndefined()
  })

  it('customFieldOptions populated after API call', async () => {
    const wrapper = mountComponent({ model: 'request' })
    await flushPromises()
    expect(wrapper.vm.$.setupState.customFieldOptions).toHaveLength(1)
  })
})
