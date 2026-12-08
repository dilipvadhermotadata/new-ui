import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

vi.mock('@/modules/plugin-server/plugin-server-api', () => ({
  getPluginConfigurationApi: vi.fn().mockResolvedValue({
    inputMappings: ['inputKey1', 'inputKey2'],
    outputMappings: ['outputKey1'],
  }),
}))

vi.mock('@/modules/plugin-server/components/plugin-picker.vue', () => ({
  default: {
    name: 'PluginPicker',
    props: ['modelValue', 'asInput'],
    emits: ['update:modelValue'],
    template: '<div class="plugin-picker" />',
  },
}))

vi.mock('../plugin-mapping/input-mapping.vue', () => ({
  default: {
    name: 'InputMapping',
    props: [
      'modelValue',
      'moduleName',
      'subModuleName',
      'inputMappingOptions',
      'availableKeywords',
      'allowedKeyword',
    ],
    emits: ['update:modelValue'],
    template: '<div class="input-mapping" />',
  },
}))

vi.mock('../plugin-mapping/output-mapping.vue', () => ({
  default: {
    name: 'OutputMapping',
    props: [
      'modelValue',
      'moduleName',
      'subModuleName',
      'outputMappingOptions',
      'outputMappingValueOptions',
    ],
    emits: ['update:modelValue'],
    template: '<div class="output-mapping" />',
  },
}))

import PluginActionInput from '../plugin-action-input.vue'
import { getPluginConfigurationApi } from '@/modules/plugin-server/plugin-server-api'

describe('PluginActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getPluginConfigurationApi.mockResolvedValue({
      inputMappings: ['inputKey1'],
      outputMappings: ['outputKey1'],
    })
  })

  const defaultProps = {
    modelValue: {},
    actionOptions: [],
  }

  it('renders without errors', () => {
    const wrapper = mount(PluginActionInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads pluginIdentifier from modelValue', () => {
    const wrapper = mount(PluginActionInput, {
      props: { ...defaultProps, modelValue: { pluginIdentifier: 'plugin-1' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.pluginIdentifier).toBe('plugin-1')
  })

  it('emits update:modelValue with pluginIdentifier when set', async () => {
    const wrapper = mount(PluginActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.pluginIdentifier = 'new-plugin'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      pluginIdentifier: 'new-plugin',
    })
  })

  it('reads inputMapping from modelValue', () => {
    const wrapper = mount(PluginActionInput, {
      props: { ...defaultProps, modelValue: { inputMapping: [{ key: 'k1', value: 'v1' }] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.inputMapping).toEqual([{ key: 'k1', value: 'v1' }])
  })

  it('inputMapping defaults to empty array when not in modelValue', () => {
    const wrapper = mount(PluginActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.inputMapping).toEqual([])
  })

  it('reads outputMapping from modelValue', () => {
    const wrapper = mount(PluginActionInput, {
      props: { ...defaultProps, modelValue: { outputMapping: [{ key: 'f1', value: 'v1' }] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.outputMapping).toEqual([{ key: 'f1', value: 'v1' }])
  })

  it('fetches plugin config when pluginIdentifier is set on mount', async () => {
    mount(PluginActionInput, {
      props: { ...defaultProps, modelValue: { pluginIdentifier: 'some-plugin' } },
    })
    await flushPromises()
    expect(getPluginConfigurationApi).toHaveBeenCalledWith('some-plugin')
  })

  it('does not fetch plugin config when pluginIdentifier is not set', async () => {
    mount(PluginActionInput, { props: defaultProps })
    await flushPromises()
    expect(getPluginConfigurationApi).not.toHaveBeenCalled()
  })

  it('does not show InputMapping when pluginIdentifier is undefined', () => {
    const wrapper = mount(PluginActionInput, { props: defaultProps })
    expect(wrapper.findComponent({ name: 'InputMapping' }).exists()).toBe(false)
  })

  it('shows InputMapping when pluginIdentifier is set', () => {
    const wrapper = mount(PluginActionInput, {
      props: { ...defaultProps, modelValue: { pluginIdentifier: 'p1' } },
    })
    expect(wrapper.findComponent({ name: 'InputMapping' }).exists()).toBe(true)
  })

  it('shows OutputMapping when pluginIdentifier is set', () => {
    const wrapper = mount(PluginActionInput, {
      props: { ...defaultProps, modelValue: { pluginIdentifier: 'p1' } },
    })
    expect(wrapper.findComponent({ name: 'OutputMapping' }).exists()).toBe(true)
  })

  it('inputMappingOptions computed maps inputMappings from pluginConfig', async () => {
    getPluginConfigurationApi.mockResolvedValue({ inputMappings: ['k1', 'k2'], outputMappings: [] })
    const wrapper = mount(PluginActionInput, {
      props: { ...defaultProps, modelValue: { pluginIdentifier: 'p1' } },
    })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.inputMappingOptions).toEqual([
      { text: 'k1', key: 'k1' },
      { text: 'k2', key: 'k2' },
    ])
  })

  it('outputMappingOptions computed filters actionOptions by type setValue and isCustomField', () => {
    const wrapper = mount(PluginActionInput, {
      props: {
        ...defaultProps,
        actionOptions: [
          { type: 'setValue', isCustomField: true, label: 'Field A', value: 'field_a' },
          { type: 'other', isCustomField: true, label: 'Field B', value: 'field_b' },
          { type: 'setValue', isCustomField: false, label: 'Field C', value: 'field_c' },
        ],
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.outputMappingOptions).toEqual([{ text: 'Field A', key: 'field_a' }])
  })
})
