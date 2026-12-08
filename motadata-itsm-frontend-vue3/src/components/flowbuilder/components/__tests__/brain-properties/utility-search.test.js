import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

const { mockGetDecisionQualSearch, mockGetValueSearchData } = vi.hoisted(() => ({
  mockGetDecisionQualSearch: vi.fn().mockResolvedValue({
    qualifications: [{ key: 'q1', text: 'Status' }],
    mappingField: { f1: 'Field 1' },
  }),
  mockGetValueSearchData: vi.fn().mockResolvedValue([{ key: 'v1', text: 'Value 1' }]),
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
    props: [
      'modelValue',
      'mappingKeyOptions',
      'mappingValueOptions',
      'tackValue',
      'pluginOutputAction',
    ],
    emits: ['update:modelValue'],
  },
}))
vi.mock('../../brain-properties/placehoder-input.vue', () => ({
  default: {
    name: 'PlaceholderInput',
    template: '<div />',
    props: ['modelValue', 'label', 'availableKeywords', 'rules'],
  },
}))
vi.mock('@/components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    template: '<div />',
    props: [
      'modelValue',
      'operators',
      'moduleName',
      'parentId',
      'maxAllowedGroups',
      'qualificationOptions',
    ],
  },
}))
vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: {
    name: 'ServiceCatalogPicker',
    template: '<div />',
    props: ['modelValue', 'asInput', 'status', 'label'],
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
  moduleNameSearchOptions: () => [{ key: 'request', text: 'Request' }],
}))
vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', REQUEST: 'request' },
}))

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getUtilityActionSupportedActionDataApi: mockGetDecisionQualSearch,
  getSupportedSearchQualApi: mockGetDecisionQualSearch,
  getUtilityActionSupportedValueDataApi: mockGetValueSearchData,
}))

import UtilitySearch from '../../brain-properties/utility-search.vue'

const mountComponent = (modelValue = {}) =>
  shallowMount(UtilitySearch, {
    props: {
      modelValue: { model: 'request', mappingField: [], ...modelValue },
      chatFlowData: { id: '8' },
    },
  })

describe('UtilitySearchBrainProperties', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('passes the search catalog item so its deleted fields resolve by name', () => {
    const wrapper = mountComponent({ model: 'service_catalog', serviceCatalogId: 3 })
    expect(wrapper.findComponent({ name: 'QualificationList' }).props('parentId')).toBe(3)
  })

  it('emits submit', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('disabledModel is false when id is string', () => {
    const wrapper = mountComponent({ id: 'brain-str' })
    expect(wrapper.vm.$.setupState.disabledModel).toBe(false)
  })

  it('disabledModel is true when id is number', () => {
    const wrapper = mountComponent({ id: 42 })
    expect(wrapper.vm.$.setupState.disabledModel).toBe(true)
  })

  it('moduleNameSearchOptionsList is populated', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.moduleNameSearchOptionsList.length).toBeGreaterThan(0)
  })
})
