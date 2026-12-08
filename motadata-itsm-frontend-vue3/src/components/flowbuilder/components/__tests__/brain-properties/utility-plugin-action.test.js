import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

const { mockGetSupportedPluginAction, mockGetSupportedPluginValue, mockGetChatPluginList } =
  vi.hoisted(() => ({
    mockGetSupportedPluginAction: vi.fn().mockResolvedValue({
      mappingField: { k1: 'Key 1' },
      outputMappingField: { o1: 'Out 1' },
    }),
    mockGetSupportedPluginValue: vi.fn().mockResolvedValue([{ key: 'flow1', text: 'Flow 1' }]),
    mockGetChatPluginList: vi.fn().mockResolvedValue([{ id: 1, name: 'Plugin A' }]),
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
vi.mock('@/components/data-picker/report-plugin-picker.vue', () => ({
  default: {
    name: 'ReportPluginPicker',
    template: '<div />',
    props: ['modelValue', 'asInput', 'fetchFn'],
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

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getUtilityPluginActionSupportedDataApi: mockGetSupportedPluginAction,
  getUtilityActionSupportedValueDataApi: mockGetSupportedPluginValue,
}))
vi.mock('@/modules/integration/chat-plugin-api', () => ({
  getChatPluginListApi: mockGetChatPluginList,
}))

import UtilityPluginAction from '../../brain-properties/utility-plugin-action.vue'

const mountComponent = (modelValue = {}) =>
  shallowMount(UtilityPluginAction, {
    props: {
      modelValue: { pluginIdentifier: undefined, ...modelValue },
      chatFlowData: { id: '9' },
    },
  })

describe('UtilityPluginActionBrainProperties', () => {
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

  it('calls getSupportedAction when pluginIdentifier is set', async () => {
    mountComponent({ pluginIdentifier: 'plugin-a' })
    await flushPromises()
    expect(mockGetSupportedPluginAction).toHaveBeenCalled()
  })

  it('fetchPlugins returns a promise from getChatPluginListApi', async () => {
    const wrapper = mountComponent()
    const result = await wrapper.vm.$.setupState.fetchPlugins()
    expect(mockGetChatPluginList).toHaveBeenCalled()
    expect(result).toHaveLength(1)
  })
})
