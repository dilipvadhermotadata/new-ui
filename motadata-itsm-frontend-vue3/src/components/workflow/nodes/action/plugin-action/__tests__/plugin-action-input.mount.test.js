import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'guid-plugin-test') }))
vi.mock('@modules/plugin-server/plugin-server-api', () => ({
  getPluginConfigurationApi: vi.fn(() =>
    Promise.resolve({
      inputMappings: ['field1', 'field2'],
      outputMappings: ['out1', 'out2'],
    })
  ),
}))
vi.mock('@modules/plugin-server/components/plugin-picker.vue', () => ({
  default: { template: '<div />', props: ['modelValue', 'asInput'] },
}))
vi.mock('./plugin-mapping/input-mapping.vue', () => ({
  default: {
    template: '<div />',
    props: ['modelValue', 'moduleName', 'subModuleName', 'inputMappingOptions', 'availableKeywords', 'allowedKeyword'],
  },
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import PluginActionInput from '../plugin-action-input.vue'
import { getPluginConfigurationApi } from '@modules/plugin-server/plugin-server-api'

const buildStubs = () => ({
  PluginPicker: { template: '<div />', props: ['modelValue', 'asInput'] },
  InputMapping: {
    template: '<div />',
    props: ['modelValue', 'moduleName', 'subModuleName', 'inputMappingOptions', 'availableKeywords', 'allowedKeyword'],
  },
})

const baseProps = (overrides = {}) => ({
  modelValue: {},
  actionOptions: [],
  ...overrides,
})

describe('plugin-action-input.vue mountWithPlugins coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with minimal props', () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('pluginIdentifier getter returns undefined when no modelValue', () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.pluginIdentifier).toBeUndefined()
  })

  it('pluginIdentifier getter returns modelValue.pluginIdentifier', () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: { pluginIdentifier: 'my-plugin' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.pluginIdentifier).toBe('my-plugin')
  })

  it('pluginIdentifier setter emits update:modelValue', async () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.pluginIdentifier = 'new-plugin'
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue')[0][0].pluginIdentifier).toBe('new-plugin')
  })

  it('inputMapping getter returns empty array by default', () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.inputMapping).toEqual([])
  })

  it('inputMapping getter returns modelValue.inputMapping', () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: { inputMapping: [{ key: 'k', value: 'v' }] } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.inputMapping).toEqual([{ key: 'k', value: 'v' }])
  })

  it('inputMapping setter emits update:modelValue', async () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.inputMapping = [{ key: 'x', value: 'y' }]
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].inputMapping).toEqual([{ key: 'x', value: 'y' }])
  })

  it('inputMappingOptions computed maps pluginConfig.inputMappings', async () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: { pluginIdentifier: 'p1' } }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(w.vm.$.setupState.inputMappingOptions).toEqual([
      { text: 'field1', key: 'field1' },
      { text: 'field2', key: 'field2' },
    ])
  })

  it('outputMappingOptions uses outputMappingKeyOptions prop when provided', () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({
        modelValue: {},
        outputMappingKeyOptions: [{ text: 'Custom', key: 'custom' }],
      }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.outputMappingOptions).toEqual([{ text: 'Custom', key: 'custom' }])
  })

  it('outputMappingOptions filters setValue+isCustomField from actionOptions', () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({
        modelValue: {},
        outputMappingKeyOptions: undefined,
        actionOptions: [
          { type: 'setValue', isCustomField: true, label: 'CF', value: 'cf_val' },
          { type: 'other', isCustomField: true, label: 'X', value: 'x' },
        ],
      }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.outputMappingOptions).toEqual([{ text: 'CF', key: 'cf_val' }])
  })

  it('outputMappingValueOptions maps pluginConfig.outputMappings', async () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: { pluginIdentifier: 'p1' } }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(w.vm.$.setupState.outputMappingValueOptions).toEqual([
      { text: 'out1', key: 'out1' },
      { text: 'out2', key: 'out2' },
    ])
  })

  it('watch pluginIdentifier calls getPluginConfigurationApi', async () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: { pluginIdentifier: 'p1' } }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(getPluginConfigurationApi).toHaveBeenCalledWith('p1')
  })

  it('watch pluginIdentifier emits output-change with plugin model', async () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: { pluginIdentifier: 'p1' } }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].model).toBe('plugin')
    expect(emitted[0][0].type).toBe('json')
    expect(emitted[0][0].fields).toEqual([
      { columnName: 'out1', dbKey: 'out1', premitiveType: 'string' },
      { columnName: 'out2', dbKey: 'out2', premitiveType: 'string' },
    ])
  })

  it('watch pluginIdentifier does not call API when no identifier', async () => {
    getPluginConfigurationApi.mockClear()
    mountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(getPluginConfigurationApi).not.toHaveBeenCalled()
  })

  it('inputMappingOptions returns [] when pluginConfig has no inputMappings', () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.inputMappingOptions).toEqual([])
  })

  it('outputMappingValueOptions returns [] when pluginConfig has no outputMappings', () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.outputMappingValueOptions).toEqual([])
  })

  it('mounts with moduleName and subModuleName', () => {
    const w = mountWithPlugins(PluginActionInput, {
      props: baseProps({
        moduleName: 'request',
        subModuleName: 'sub',
        availableKeywords: { keywords: [] },
        allowedKeyword: true,
      }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })
})
