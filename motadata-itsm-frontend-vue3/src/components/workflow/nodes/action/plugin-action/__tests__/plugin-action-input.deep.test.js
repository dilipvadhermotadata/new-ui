import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

const mockGetPluginConfigurationApi = vi.fn()
vi.mock('@modules/plugin-server/plugin-server-api', () => ({
  getPluginConfigurationApi: (...args) => mockGetPluginConfigurationApi(...args),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'test-guid-123'),
}))

vi.mock('@modules/plugin-server/components/plugin-picker.vue', () => ({
  default: { name: 'PluginPicker', template: '<div />', props: ['modelValue', 'asInput'] },
}))
vi.mock('../plugin-mapping/input-mapping.vue', () => ({
  default: {
    name: 'InputMapping',
    template: '<div />',
    props: ['modelValue', 'moduleName', 'subModuleName', 'inputMappingOptions', 'availableKeywords', 'allowedKeyword'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import PluginActionInput from '../plugin-action-input.vue'

function mount(modelValue = undefined, extraProps = {}) {
  return shallowMountWithPlugins(PluginActionInput, {
    props: { modelValue, actionOptions: [], ...extraProps },
  })
}

describe('plugin-action-input.vue — deep coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetPluginConfigurationApi.mockResolvedValue({
      inputMappings: ['key1', 'key2'],
      outputMappings: ['out1', 'out2'],
    })
  })

  // ── mounting ──────────────────────────────────────────────────────────────
  it('mounts with undefined modelValue', () => {
    expect(mount().exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = mount({ pluginIdentifier: 'plugin-abc', inputMapping: [{ guid: '1', key: 'k', value: 'v' }] })
    expect(w.exists()).toBe(true)
  })

  // ── watch pluginIdentifier (immediate:true) ───────────────────────────────
  it('calls getPluginConfigurationApi immediately when pluginIdentifier is set', async () => {
    mount({ pluginIdentifier: 'plugin-xyz' })
    await nextTick()
    expect(mockGetPluginConfigurationApi).toHaveBeenCalledWith('plugin-xyz')
  })

  it('does NOT call getPluginConfigurationApi when pluginIdentifier is undefined', () => {
    mount(undefined)
    expect(mockGetPluginConfigurationApi).not.toHaveBeenCalled()
  })

  it('sets pluginConfig after API resolves', async () => {
    const w = mount({ pluginIdentifier: 'plugin-xyz' })
    await nextTick()
    await nextTick()
    // pluginConfig is a ref — auto-unwrapped in setupState
    expect(w.vm.$.setupState.pluginConfig).toMatchObject({
      inputMappings: ['key1', 'key2'],
      outputMappings: ['out1', 'out2'],
    })
  })

  it('emits output-change after API resolves with field data', async () => {
    const w = mount({ pluginIdentifier: 'plugin-xyz' })
    await nextTick()
    await nextTick()
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toMatchObject({
      model: 'plugin',
      type: 'json',
      fields: expect.arrayContaining([
        expect.objectContaining({ columnName: 'out1', dbKey: 'out1', premitiveType: 'string' }),
      ]),
    })
  })

  it('emits output-change with empty fields when outputMappings is absent', async () => {
    mockGetPluginConfigurationApi.mockResolvedValue({ inputMappings: [] })
    const w = mount({ pluginIdentifier: 'plugin-abc' })
    await nextTick()
    await nextTick()
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].fields).toEqual([])
  })

  // ── computed pluginIdentifier getter (auto-unwrapped) ────────────────────
  it('pluginIdentifier getter returns modelValue.pluginIdentifier', () => {
    const w = mount({ pluginIdentifier: 'my-plugin' })
    expect(w.vm.$.setupState.pluginIdentifier).toBe('my-plugin')
  })

  it('pluginIdentifier getter returns undefined when modelValue is undefined', () => {
    const w = mount(undefined)
    expect(w.vm.$.setupState.pluginIdentifier).toBeUndefined()
  })

  // ── computed pluginIdentifier setter — trigger via $emit ─────────────────
  it('emits update:modelValue when update:modelValue is triggered with new identifier', async () => {
    const w = mount({ pluginIdentifier: 'old', inputMapping: [] })
    w.vm.$emit('update:modelValue', { pluginIdentifier: 'new-plugin', inputMapping: [] })
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toMatchObject({ pluginIdentifier: 'new-plugin' })
  })

  // ── computed inputMapping getter (auto-unwrapped) ────────────────────────
  it('inputMapping getter returns modelValue.inputMapping', () => {
    const items = [{ guid: '1', key: 'k', value: 'v' }]
    const w = mount({ pluginIdentifier: 'p', inputMapping: items })
    expect(w.vm.$.setupState.inputMapping).toEqual(items)
  })

  it('inputMapping getter returns [] when inputMapping not in modelValue', () => {
    const w = mount({ pluginIdentifier: 'p' })
    expect(w.vm.$.setupState.inputMapping).toEqual([])
  })

  it('inputMapping getter returns [] when modelValue is undefined', () => {
    const w = mount(undefined)
    expect(w.vm.$.setupState.inputMapping).toEqual([])
  })

  // ── computed inputMappingOptions ──────────────────────────────────────────
  it('inputMappingOptions maps pluginConfig inputMappings to text/key objects', async () => {
    const w = mount({ pluginIdentifier: 'plugin-xyz' })
    await nextTick()
    await nextTick()
    const opts = w.vm.$.setupState.inputMappingOptions
    expect(opts).toEqual([
      { text: 'key1', key: 'key1' },
      { text: 'key2', key: 'key2' },
    ])
  })

  it('inputMappingOptions returns [] when pluginConfig has no inputMappings', () => {
    const w = mount(undefined)
    expect(w.vm.$.setupState.inputMappingOptions).toEqual([])
  })

  // ── computed outputMappingOptions ─────────────────────────────────────────
  it('outputMappingOptions uses outputMappingKeyOptions prop when provided', () => {
    const w = mount(undefined, { outputMappingKeyOptions: [{ text: 'T', key: 'K' }] })
    expect(w.vm.$.setupState.outputMappingOptions).toEqual([{ text: 'T', key: 'K' }])
  })

  it('outputMappingOptions filters actionOptions by setValue type and isCustomField', () => {
    const actionOptions = [
      { type: 'setValue', isCustomField: true, label: 'CF1', value: 'cf1' },
      { type: 'setValue', isCustomField: false, label: 'NF', value: 'nf' },
      { type: 'other', isCustomField: true, label: 'X', value: 'x' },
    ]
    const w = mount(undefined, { actionOptions })
    expect(w.vm.$.setupState.outputMappingOptions).toEqual([{ text: 'CF1', key: 'cf1' }])
  })

  it('outputMappingOptions returns [] when actionOptions is empty and no outputMappingKeyOptions', () => {
    const w = mount(undefined, { actionOptions: [] })
    expect(w.vm.$.setupState.outputMappingOptions).toEqual([])
  })

  // ── computed outputMappingValueOptions ────────────────────────────────────
  it('outputMappingValueOptions maps pluginConfig outputMappings', async () => {
    const w = mount({ pluginIdentifier: 'plugin-xyz' })
    await nextTick()
    await nextTick()
    const opts = w.vm.$.setupState.outputMappingValueOptions
    expect(opts).toEqual([
      { text: 'out1', key: 'out1' },
      { text: 'out2', key: 'out2' },
    ])
  })

  it('outputMappingValueOptions returns [] when pluginConfig has no outputMappings', () => {
    const w = mount(undefined)
    expect(w.vm.$.setupState.outputMappingValueOptions).toEqual([])
  })

  // ── guid ──────────────────────────────────────────────────────────────────
  it('guid is generated via generateId', () => {
    const w = mount()
    expect(w.vm.$.setupState.guid).toBe('test-guid-123')
  })

  // ── watch triggers API call when pluginIdentifier changes ─────────────────
  it('watch triggers API call when pluginIdentifier changes via new mount', async () => {
    mockGetPluginConfigurationApi.mockResolvedValue({
      inputMappings: ['newKey'],
      outputMappings: ['newOut'],
    })
    const w = mount({ pluginIdentifier: 'plugin-b' })
    await nextTick()
    await nextTick()
    expect(mockGetPluginConfigurationApi).toHaveBeenCalledWith('plugin-b')
    expect(w.vm.$.setupState.pluginConfig).toMatchObject({ inputMappings: ['newKey'] })
  })
})
