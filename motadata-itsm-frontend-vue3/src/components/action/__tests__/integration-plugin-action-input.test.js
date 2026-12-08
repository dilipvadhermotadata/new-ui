import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

vi.mock('@/modules/integration/app-configuration-api', () => ({
  getAppConfigurationSearchByQualApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/modules/integration/app-instance-api', () => ({
  getAppInstancesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('../integration-plugin-mapping/input-mapping.vue', () => ({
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

vi.mock('../integration-plugin-mapping/output-mapping.vue', () => ({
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

import IntegrationPluginActionInput from '../integration-plugin-action-input.vue'
import { getAppConfigurationSearchByQualApi } from '@/modules/integration/app-configuration-api'
import { getAppInstancesApi } from '@/modules/integration/app-instance-api'

describe('IntegrationPluginActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getAppConfigurationSearchByQualApi.mockResolvedValue({ items: [] })
    getAppInstancesApi.mockResolvedValue({ items: [] })
  })

  const defaultProps = {
    modelValue: {},
    actionOptions: [],
  }

  it('renders without errors', () => {
    const wrapper = mount(IntegrationPluginActionInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getAppConfigurationSearchByQualApi on mount', async () => {
    mount(IntegrationPluginActionInput, { props: defaultProps })
    await flushPromises()
    expect(getAppConfigurationSearchByQualApi).toHaveBeenCalledTimes(1)
  })

  it('reads appId from modelValue', () => {
    const wrapper = mount(IntegrationPluginActionInput, {
      props: { ...defaultProps, modelValue: { appId: 42 } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.appId).toBe(42)
  })

  it('emits update:modelValue with appId when set', async () => {
    const wrapper = mount(IntegrationPluginActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.appId = 10
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ appId: 10 })
  })

  it('reads appInstanceId from modelValue', () => {
    const wrapper = mount(IntegrationPluginActionInput, {
      props: { ...defaultProps, modelValue: { appInstanceId: 99 } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.appInstanceId).toBe(99)
  })

  it('inputMapping defaults to empty array', () => {
    const wrapper = mount(IntegrationPluginActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.inputMapping).toEqual([])
  })

  it('outputMapping defaults to empty array', () => {
    const wrapper = mount(IntegrationPluginActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.outputMapping).toEqual([])
  })

  it('does not show InputMapping/OutputMapping when appId is not set', () => {
    const wrapper = mount(IntegrationPluginActionInput, { props: defaultProps })
    expect(wrapper.findComponent({ name: 'InputMapping' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'OutputMapping' }).exists()).toBe(false)
  })

  it('shows InputMapping and OutputMapping when appId is set', () => {
    const wrapper = mount(IntegrationPluginActionInput, {
      props: { ...defaultProps, modelValue: { appId: 1 } },
    })
    expect(wrapper.findComponent({ name: 'InputMapping' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'OutputMapping' }).exists()).toBe(true)
  })

  it('fetches app instances when appId is set', async () => {
    getAppInstancesApi.mockResolvedValue({ items: [{ id: 1, name: 'Instance 1' }] })
    mount(IntegrationPluginActionInput, {
      props: { ...defaultProps, modelValue: { appId: 5 } },
    })
    await flushPromises()
    expect(getAppInstancesApi).toHaveBeenCalledWith({}, 5)
  })

  it('populates applicationOptions from API response', async () => {
    getAppConfigurationSearchByQualApi.mockResolvedValue({
      items: [{ id: 1, name: 'App One', mappingProperties: [] }],
    })
    const wrapper = mount(IntegrationPluginActionInput, { props: defaultProps })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.applicationOptions).toHaveLength(1)
    expect(state.applicationOptions[0]).toMatchObject({ text: 'App One', key: 1 })
  })

  it('outputMappingOptions filters actionOptions by setValue and isCustomField', () => {
    const wrapper = mount(IntegrationPluginActionInput, {
      props: {
        ...defaultProps,
        actionOptions: [
          { type: 'setValue', isCustomField: true, label: 'Field A', value: 'fa' },
          { type: 'other', isCustomField: true, label: 'Field B', value: 'fb' },
        ],
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.outputMappingOptions).toEqual([{ text: 'Field A', key: 'fa' }])
  })
})
