import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

const { mockGetActionData, mockGetValueData } = vi.hoisted(() => ({
  mockGetActionData: vi.fn().mockResolvedValue({
    actionTypes: ['create', 'update'],
    mappingField: { field1: 'Field 1', field2: 'Field 2' },
  }),
  mockGetValueData: vi.fn().mockResolvedValue([{ key: 'val1', text: 'Value 1' }]),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../../brain-properties/forms/utility-properties-form.vue', () => ({
  default: {
    name: 'UtilityPropertyForm',
    template: '<div><slot /></div>',
    props: ['modelValue', 'inProgress', 'chatFlowData'],
    emits: ['submit', 'cancel'],
  },
}))
vi.mock('../../brain-properties/utility-action-mapping.vue', () => ({
  default: {
    name: 'UtilityActionMapping',
    template: '<div />',
    props: ['modelValue', 'mappingKeyOptions', 'mappingValueOptions', 'tackValue'],
    emits: ['update:modelValue'],
  },
}))
vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: {
    name: 'ServiceCatalogPicker',
    template: '<div />',
    props: ['modelValue', 'asInput', 'disabled', 'status', 'label'],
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
vi.mock('../../../helpers/option-map', () => ({
  moduleNameOptions: () => [{ key: 'request', text: 'Request' }],
}))
vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog' },
}))

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getUtilityActionSupportedActionDataApi: mockGetActionData,
  getUtilityActionSupportedValueDataApi: mockGetValueData,
}))

import UtilityAction from '../../brain-properties/utility-action.vue'

const mountComponent = (modelValue = {}) =>
  shallowMount(UtilityAction, {
    props: {
      modelValue: { model: 'request', mappingField: [], ...modelValue },
      chatFlowData: { id: '10' },
    },
  })

describe('UtilityActionBrainProperties', () => {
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

  it('calls getUtilityActionSupportedActionDataApi on mount when model is set', async () => {
    mountComponent({ model: 'request' })
    await flushPromises()
    expect(mockGetActionData).toHaveBeenCalledWith('request', {})
  })

  it('calls getUtilityActionSupportedValueDataApi on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockGetValueData).toHaveBeenCalledWith(10)
  })

  it('actionTypeOptions populated after API call', async () => {
    const wrapper = mountComponent({ model: 'request' })
    await flushPromises()
    expect(wrapper.vm.$.setupState.actionTypeOptions).toHaveLength(2)
  })

  it('disabledModel is true when id is not a string', () => {
    const wrapper = mountComponent({ id: 123 })
    expect(wrapper.vm.$.setupState.disabledModel).toBe(true)
  })

  it('disabledModel is false when id is a string', () => {
    const wrapper = mountComponent({ id: 'brain-123' })
    expect(wrapper.vm.$.setupState.disabledModel).toBe(false)
  })

  it('keyOptions marks disabled for already-mapped keys', async () => {
    const wrapper = mountComponent({
      model: 'request',
      mappingField: [{ objKey: 'field1', objValue: 'val1' }],
    })
    await flushPromises()
    const keyOpts = wrapper.vm.$.setupState.keyOptions
    const disabled = keyOpts.find((o) => o.key === 'field1')
    expect(disabled?.disabled).toBe(true)
  })

  it('mappingField computed sets via emit update:modelValue', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.mappingField = [{ objKey: 'k', objValue: 'v' }]
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].mappingField).toHaveLength(1)
  })
})
