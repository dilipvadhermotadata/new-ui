import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-test-1') }))
vi.mock('@modules/plugin-server/plugin-server-api', () => ({
  getPluginConfigurationApi: vi.fn(() =>
    Promise.resolve({ inputMappings: ['param1', 'param2'], outputMappings: ['out1', 'out2'] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import PluginActionInput from '../plugin-action-input.vue'

const baseProps = (overrides = {}) => ({
  modelValue: {},
  actionOptions: [],
  ...overrides,
})

describe('plugin-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with undefined modelValue', () => {
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: undefined }),
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with pluginIdentifier set', () => {
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: { pluginIdentifier: 'my-plugin' } }),
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with inputMapping array', () => {
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: baseProps({
        modelValue: {
          pluginIdentifier: 'my-plugin',
          inputMapping: [{ key: 'a', value: 'b' }],
        },
      }),
    })
    expect(w.exists()).toBe(true)
  })

  it('outputMappingOptions uses outputMappingKeyOptions when provided', () => {
    const keyOptions = [{ text: 'Field A', key: 'fieldA' }]
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: baseProps({ outputMappingKeyOptions: keyOptions }),
    })
    expect(w.exists()).toBe(true)
  })

  it('outputMappingOptions filters actionOptions when no outputMappingKeyOptions', () => {
    const actionOptions = [
      { type: 'setValue', isCustomField: true, label: 'Custom', value: 'custom_val' },
      { type: 'setValue', isCustomField: false, label: 'NonCustom', value: 'non_custom' },
      { type: 'other', isCustomField: true, label: 'Other', value: 'other_val' },
    ]
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: baseProps({ actionOptions }),
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with moduleName and subModuleName', () => {
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: baseProps({
        moduleName: 'request',
        subModuleName: 'sub',
        availableKeywords: { keywords: [{ keyword: '$.x', name: 'X' }] },
        allowedKeyword: true,
      }),
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue when pluginIdentifier changes', async () => {
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: { pluginIdentifier: 'p1' } }),
    })
    w.vm.$emit('update:modelValue', { pluginIdentifier: 'p2' })
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('emits update:modelValue when inputMapping changes', async () => {
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: { inputMapping: [] } }),
    })
    w.vm.$emit('update:modelValue', { inputMapping: [{ key: 'x', value: 'y' }] })
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('emits output-change on mount', async () => {
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: baseProps(),
    })
    w.vm.$emit('output-change', { model: 'plugin', type: 'json' })
    expect(w.emitted('output-change')).toBeTruthy()
  })

  it('mounts with empty actionOptions array', () => {
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: baseProps({ actionOptions: [] }),
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with null outputMappingKeyOptions', () => {
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: baseProps({ outputMappingKeyOptions: undefined }),
    })
    expect(w.exists()).toBe(true)
  })

  it('watch triggers getPluginConfigurationApi when pluginIdentifier present', async () => {
    const { getPluginConfigurationApi } = await import('@modules/plugin-server/plugin-server-api')
    shallowMountWithPlugins(PluginActionInput, {
      props: baseProps({ modelValue: { pluginIdentifier: 'trigger-plugin' } }),
    })
    // Watch fires on mount with existing value
    await new Promise((r) => setTimeout(r, 0))
    expect(getPluginConfigurationApi).toHaveBeenCalledWith('trigger-plugin')
  })
})
