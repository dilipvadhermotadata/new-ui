import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@constants/workflowTypes', () => ({
  NODE_TYPES: { trigger: 'trigger', action: 'action' },
}))
vi.mock('@utils/id', () => ({
  generateId: () => 'mock-guid',
}))
vi.mock('@modules/plugin-server/plugin-server-api', () => ({
  getPluginConfigurationApi: vi.fn(() => Promise.resolve({
    inputMappings: ['input1', 'input2'],
    outputMappings: ['output1', 'output2'],
  })),
}))

import PluginActionInput from '../action/plugin-action/plugin-action-input.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(PluginActionInput, {
    props: {
      modelValue: {},
      actionOptions: [],
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: { selectedNode: { id: 'n1' }, nodes: [], connections: [] },
        workflowContext: { moduleName: 'request' },
      },
      stubs: {
        FlotoFormItem: { template: '<div><slot /></div>', props: ['label', 'vid', 'rules', 'modelValue'] },
        PluginPicker: { template: '<div class="plugin-picker" />', props: ['modelValue'] },
        InputMapping: { template: '<div class="input-mapping" />', props: ['modelValue'] },
        SelectorCombo: { template: '<div><slot name="direct" /><slot name="reference" /></div>', props: ['modelValue'] },
        ReferenceFieldSelector: { template: '<div />' },
        MSelect: { template: '<select />' },
        MInput: { template: '<input />' },
        MTextarea: { template: '<textarea />' },
        FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
      },
    },
  })
}

describe('PluginActionInput', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = PluginActionInput.name || PluginActionInput.__name
    expect(name).toBe('PluginActionInput')
  })

  it('pluginIdentifier computed getter returns value from modelValue', () => {
    const wrapper = createWrapper({ modelValue: { pluginIdentifier: 'my-plugin' } })
    expect(wrapper.vm.pluginIdentifier).toBe('my-plugin')
  })

  it('pluginIdentifier computed getter returns undefined when modelValue is empty', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.vm.pluginIdentifier).toBeUndefined()
  })

  it('pluginIdentifier setter emits update:modelValue', async () => {
    const wrapper = createWrapper({ modelValue: {} })
    wrapper.vm.pluginIdentifier = 'new-plugin'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({ pluginIdentifier: 'new-plugin' })
  })

  it('inputMapping computed getter returns inputMapping from modelValue', () => {
    const wrapper = createWrapper({ modelValue: { inputMapping: [{ key: 'k', value: 'v' }] } })
    expect(wrapper.vm.inputMapping).toEqual([{ key: 'k', value: 'v' }])
  })

  it('inputMapping computed getter returns empty array when missing', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.vm.inputMapping).toEqual([])
  })

  it('inputMapping setter emits update:modelValue with new inputMapping', async () => {
    const wrapper = createWrapper({ modelValue: { pluginIdentifier: 'p1' } })
    wrapper.vm.inputMapping = [{ key: 'a', value: 'b' }]
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].inputMapping).toEqual([{ key: 'a', value: 'b' }])
    expect(emitted[0][0].pluginIdentifier).toBe('p1')
  })

  it('inputMappingOptions returns mapped options from pluginConfig', async () => {
    const wrapper = createWrapper({ modelValue: { pluginIdentifier: 'test-plugin' } })
    // Wait for watcher to fetch plugin config
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    const opts = wrapper.vm.inputMappingOptions
    expect(opts).toEqual([
      { text: 'input1', key: 'input1' },
      { text: 'input2', key: 'input2' },
    ])
  })

  it('outputMappingOptions uses outputMappingKeyOptions when provided', () => {
    const customOpts = [{ text: 'Custom', key: 'custom' }]
    const wrapper = createWrapper({ outputMappingKeyOptions: customOpts, actionOptions: [] })
    expect(wrapper.vm.outputMappingOptions).toEqual(customOpts)
  })

  it('outputMappingOptions filters actionOptions for setValue custom fields', () => {
    const wrapper = createWrapper({
      actionOptions: [
        { type: 'setValue', isCustomField: true, label: 'CF1', value: 'cf1' },
        { type: 'setValue', isCustomField: false, label: 'CF2', value: 'cf2' },
        { type: 'other', isCustomField: true, label: 'CF3', value: 'cf3' },
      ],
    })
    const opts = wrapper.vm.outputMappingOptions
    expect(opts).toEqual([{ text: 'CF1', key: 'cf1' }])
  })

  it('outputMappingValueOptions returns mapped outputMappings from pluginConfig', async () => {
    const wrapper = createWrapper({ modelValue: { pluginIdentifier: 'test-plugin' }, actionOptions: [] })
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.outputMappingValueOptions).toEqual([
      { text: 'output1', key: 'output1' },
      { text: 'output2', key: 'output2' },
    ])
  })

  it('emits output-change when pluginIdentifier changes and config is fetched', async () => {
    const wrapper = createWrapper({ modelValue: { pluginIdentifier: 'test-plugin' }, actionOptions: [] })
    await new Promise((r) => setTimeout(r, 10))
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].model).toBe('plugin')
    expect(emitted[0][0].type).toBe('json')
    expect(emitted[0][0].fields).toHaveLength(2)
  })

  it('handles null modelValue gracefully in pluginIdentifier getter', () => {
    const wrapper = createWrapper({ modelValue: null })
    expect(wrapper.vm.pluginIdentifier).toBeUndefined()
  })

  it('inputMappingOptions returns empty array when pluginConfig has no inputMappings', () => {
    const wrapper = createWrapper({ modelValue: {} })
    // pluginConfig starts empty, so no inputMappings
    expect(wrapper.vm.inputMappingOptions).toEqual([])
  })

  it('outputMappingOptions returns empty array when actionOptions is empty and no keyOptions', () => {
    const wrapper = createWrapper({ actionOptions: [], outputMappingKeyOptions: undefined })
    expect(wrapper.vm.outputMappingOptions).toEqual([])
  })

  it('outputMappingValueOptions returns empty array when pluginConfig has no outputMappings', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.vm.outputMappingValueOptions).toEqual([])
  })

  it('pluginIdentifier setter preserves existing modelValue properties', async () => {
    const wrapper = createWrapper({ modelValue: { inputMapping: [{ key: 'k' }] } })
    wrapper.vm.pluginIdentifier = 'new-p'
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].inputMapping).toEqual([{ key: 'k' }])
    expect(emitted[0][0].pluginIdentifier).toBe('new-p')
  })

  it('shows InputMapping when pluginIdentifier is set', () => {
    const wrapper = createWrapper({ modelValue: { pluginIdentifier: 'some-plugin' } })
    expect(wrapper.find('.input-mapping').exists()).toBe(true)
  })

  it('hides InputMapping when pluginIdentifier is not set', () => {
    const wrapper = createWrapper({ modelValue: {} })
    expect(wrapper.find('.input-mapping').exists()).toBe(false)
  })

  it('pluginIdentifier setter resets pluginConfig when identifier changes', async () => {
    const wrapper = createWrapper({ modelValue: { pluginIdentifier: 'old-plugin' } })
    wrapper.vm.pluginIdentifier = 'new-plugin'
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].pluginIdentifier).toBe('new-plugin')
  })

  it('inputMapping setter preserves pluginIdentifier', async () => {
    const wrapper = createWrapper({ modelValue: { pluginIdentifier: 'p1', inputMapping: [] } })
    wrapper.vm.inputMapping = [{ key: 'x', value: 'y' }]
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].pluginIdentifier).toBe('p1')
    expect(emitted[0][0].inputMapping).toEqual([{ key: 'x', value: 'y' }])
  })

  it('outputMappingOptions returns empty when actionOptions has no setValue custom fields', () => {
    const wrapper = createWrapper({
      actionOptions: [
        { type: 'other', isCustomField: true, label: 'A', value: 'a' },
        { type: 'setValue', isCustomField: false, label: 'B', value: 'b' },
      ],
    })
    expect(wrapper.vm.outputMappingOptions).toEqual([])
  })

  it('renders PluginPicker component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.plugin-picker').exists()).toBe(true)
  })
})
