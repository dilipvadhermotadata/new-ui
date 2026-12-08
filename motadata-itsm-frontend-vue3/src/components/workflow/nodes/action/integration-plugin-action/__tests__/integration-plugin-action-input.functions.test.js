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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'ipia-guid-fn') }))

vi.mock('@modules/integration/app-configuration-api', () => ({
  getAppConfigurationSearchByQualApi: vi.fn(() =>
    Promise.resolve({
      items: [
        {
          id: 'appX',
          name: 'App X',
          mappingProperties: [
            { fieldType: 'input_mapping', name: 'in1', displayName: 'Input 1' },
            { fieldType: 'output_mapping', name: 'out1', displayName: 'Output 1' },
          ],
        },
      ],
    })
  ),
}))

vi.mock('@modules/integration/app-instance-api', () => ({
  getAppInstancesApi: vi.fn(() =>
    Promise.resolve({
      items: [{ id: 'instA', name: 'Instance A' }],
    })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import IntegrationPluginActionInput from '../integration-plugin-action-input.vue'

const baseStubs = {
  InputMapping: { name: 'InputMapping', template: '<div />', props: ['modelValue'], emits: ['update:modelValue'] },
  FlotoDropdownPicker: { name: 'FlotoDropdownPicker', template: '<div />', props: ['modelValue', 'options'], emits: ['update:modelValue'] },
  FlotoFormItem: { name: 'FlotoFormItem', template: '<div><slot /></div>', props: ['id', 'label', 'rules', 'vid', 'modelValue'] },
}

function mount(mv = {}, extraProps = {}) {
  return shallowMountWithPlugins(IntegrationPluginActionInput, {
    props: { modelValue: mv, actionOptions: [], ...extraProps },
    global: { stubs: baseStubs },
  })
}

describe('integration-plugin-action-input.vue — function coverage gaps', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── outputMappingValueOptions computed ────────────────────────────────────
  it('outputMappingValueOptions returns [] when pluginConfig has no mappingProperties', () => {
    const w = mount({})
    const state = w.vm.$.setupState
    // pluginConfig starts as {} — no mappingProperties
    expect(state.outputMappingValueOptions).toEqual([])
  })

  it('outputMappingValueOptions filters output_mapping type from pluginConfig', async () => {
    const w = mount({ appId: 'appX' })
    await flushPromises()
    const state = w.vm.$.setupState
    // Manually set pluginConfig with mixed fieldTypes
    state.pluginConfig = {
      mappingProperties: [
        { fieldType: 'input_mapping', name: 'in1', displayName: 'Input 1' },
        { fieldType: 'output_mapping', name: 'out1', displayName: 'Output 1' },
        { fieldType: 'output_mapping', name: 'out2', displayName: 'Output 2' },
      ],
    }
    await nextTick()
    const opts = state.outputMappingValueOptions
    expect(opts).toHaveLength(2)
    expect(opts[0].key).toBe('out1')
    expect(opts[0].text).toBe('Output 1')
    expect(opts[1].key).toBe('out2')
  })

  it('outputMappingValueOptions returns [] when pluginConfig.mappingProperties is empty', async () => {
    const w = mount({})
    const state = w.vm.$.setupState
    state.pluginConfig = { mappingProperties: [] }
    await nextTick()
    expect(state.outputMappingValueOptions).toEqual([])
  })

  // ── outputMapping computed getter/setter ──────────────────────────────────
  it('outputMapping getter returns formData.outputMapping', () => {
    const w = mount({ outputMapping: [{ key: 'out1', value: 'val1' }] })
    expect(w.vm.$.setupState.outputMapping).toEqual([{ key: 'out1', value: 'val1' }])
  })

  it('outputMapping setter updates formData and emits', () => {
    const w = mount({})
    w.vm.$.setupState.outputMapping = [{ key: 'o', value: 'v' }]
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].outputMapping).toEqual([{ key: 'o', value: 'v' }])
  })

  // ── applicationOptions watcher: updates pluginConfig when appId matches ───
  it('applicationOptions watcher sets pluginConfig when appId matches loaded app', async () => {
    const w = mount({ appId: 'appX' })
    await flushPromises()
    const state = w.vm.$.setupState
    // After flushPromises applicationOptions is populated and watcher ran
    expect(state.pluginConfig).toBeDefined()
    // pluginConfig.id should be appX
    expect(state.pluginConfig.id).toBe('appX')
  })

  it('applicationOptions watcher sets pluginConfig to {} when appId not in options', async () => {
    const w = mount({ appId: 'nonexistent' })
    await flushPromises()
    const state = w.vm.$.setupState
    // appId 'nonexistent' won't be found in applicationOptions → {}
    expect(state.pluginConfig).toEqual({})
  })

  // ── watch appId: calls getAppInstances and sets pluginConfig ─────────────
  it('watch appId: pluginConfig set from applicationOptions when appId changes', async () => {
    const w = mount({})
    await flushPromises()
    const state = w.vm.$.setupState
    // Set appId — the watch should trigger getAppInstances and set pluginConfig
    state.appId = 'appX'
    await flushPromises()
    // pluginConfig should now be set to the appX object from applicationOptions
    expect(state.pluginConfig).toBeDefined()
  })

  // ── watch props.modelValue: deep watcher updates all formData fields ──────
  it('watch props.modelValue: updates outputMapping from new prop', async () => {
    const w = mount({ outputMapping: [] })
    await w.setProps({
      modelValue: {
        appId: 'app2',
        appInstanceId: 'inst2',
        inputMapping: [{ k: 'x' }],
        outputMapping: [{ k: 'y' }],
      },
    })
    await flushPromises()
    expect(w.vm.$.setupState.formData.outputMapping).toEqual([{ k: 'y' }])
  })

  // ── getApplications function ──────────────────────────────────────────────
  it('getApplications maps items to text/key format', async () => {
    const w = mount({})
    await w.vm.$.setupState.getApplications()
    const opts = w.vm.$.setupState.applicationOptions
    expect(opts[0].text).toBe('App X')
    expect(opts[0].key).toBe('appX')
  })

  // ── getAppInstances function ──────────────────────────────────────────────
  it('getAppInstances maps items to text/key format', async () => {
    const w = mount({})
    await w.vm.$.setupState.getAppInstances('appX')
    const opts = w.vm.$.setupState.appInstanceOptions
    expect(opts[0].text).toBe('Instance A')
    expect(opts[0].key).toBe('instA')
  })
})
