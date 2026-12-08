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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'ipia-guid') }))

vi.mock('@modules/integration/app-configuration-api', () => ({
  getAppConfigurationSearchByQualApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 'app1', name: 'App One', mappingProperties: [{ fieldType: 'input_mapping', name: 'p1', displayName: 'P1' }] },
        { id: 'app2', name: 'App Two', mappingProperties: [] },
      ],
    })
  ),
}))

vi.mock('@modules/integration/app-instance-api', () => ({
  getAppInstancesApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 'inst1', name: 'Instance 1' },
        { id: 'inst2', name: 'Instance 2' },
      ],
    })
  ),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import IntegrationPluginActionInput from '../integration-plugin-action-input.vue'
import { getAppConfigurationSearchByQualApi } from '@modules/integration/app-configuration-api'
import { getAppInstancesApi } from '@modules/integration/app-instance-api'

const baseStubs = {
  InputMapping: {
    name: 'InputMapping',
    template: '<div />',
    props: ['modelValue', 'moduleName', 'subModuleName', 'inputMappingOptions', 'availableKeywords', 'allowedKeyword'],
    emits: ['update:modelValue'],
  },
  FlotoDropdownPicker: {
    name: 'FlotoDropdownPicker',
    template: '<div />',
    props: ['modelValue', 'searchable', 'asInput', 'options'],
    emits: ['update:modelValue'],
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    template: '<div><slot /></div>',
    props: ['id', 'label', 'rules', 'vid', 'modelValue'],
  },
}

function mount(mv = {}, extraProps = {}) {
  return mountWithPlugins(IntegrationPluginActionInput, {
    props: {
      modelValue: mv,
      actionOptions: [],
      ...extraProps,
    },
    global: {
      stubs: baseStubs,
    },
  })
}

describe('integration-plugin-action-input.vue — mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = mount()
    expect(w.exists()).toBe(true)
  })

  it('calls getApplications (getAppConfigurationSearchByQualApi) on mount', () => {
    mount()
    expect(getAppConfigurationSearchByQualApi).toHaveBeenCalled()
  })

  it('populates applicationOptions after mount', async () => {
    const w = mount()
    await flushPromises()
    const opts = w.vm.$.setupState.applicationOptions
    expect(opts).toHaveLength(2)
    expect(opts[0].text).toBe('App One')
    expect(opts[0].key).toBe('app1')
  })

  // ── appId computed getter/setter ─────────────────────────────────────────
  it('appId getter returns formData.appId', () => {
    const w = mount({ appId: 'app1' })
    expect(w.vm.$.setupState.appId).toBe('app1')
  })

  it('appId computed setter sets formData.appId and emits', () => {
    const w = mount({})
    w.vm.$.setupState.appId = 'app2'
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue').at(-1)[0].appId).toBe('app2')
  })

  // ── appInstanceId computed getter/setter ─────────────────────────────────
  it('appInstanceId getter returns formData.appInstanceId', () => {
    const w = mount({ appInstanceId: 'inst1' })
    expect(w.vm.$.setupState.appInstanceId).toBe('inst1')
  })

  it('appInstanceId computed setter emits update:modelValue', () => {
    const w = mount({})
    w.vm.$.setupState.appInstanceId = 'inst2'
    expect(w.emitted('update:modelValue').at(-1)[0].appInstanceId).toBe('inst2')
  })

  // ── inputMapping computed getter/setter ──────────────────────────────────
  it('inputMapping getter returns formData.inputMapping', () => {
    const w = mount({ inputMapping: [{ k: 'a' }] })
    expect(w.vm.$.setupState.inputMapping).toEqual([{ k: 'a' }])
  })

  it('inputMapping computed setter emits update:modelValue', () => {
    const w = mount({})
    w.vm.$.setupState.inputMapping = [{ key: 'x', value: 'y' }]
    expect(w.emitted('update:modelValue').at(-1)[0].inputMapping).toEqual([{ key: 'x', value: 'y' }])
  })

  // ── outputMapping computed getter/setter ─────────────────────────────────
  it('outputMapping getter returns formData.outputMapping', () => {
    const w = mount({ outputMapping: [{ k: 'b' }] })
    expect(w.vm.$.setupState.outputMapping).toEqual([{ k: 'b' }])
  })

  it('outputMapping computed setter emits update:modelValue', () => {
    const w = mount({})
    w.vm.$.setupState.outputMapping = [{ key: 'o', value: 'v' }]
    expect(w.emitted('update:modelValue').at(-1)[0].outputMapping).toEqual([{ key: 'o', value: 'v' }])
  })

  // ── inputMappingOptions computed ─────────────────────────────────────────
  it('inputMappingOptions is empty when pluginConfig has no mappingProperties', () => {
    const w = mount({})
    expect(w.vm.$.setupState.inputMappingOptions).toEqual([])
  })

  it('inputMappingOptions filters input_mapping type after appId watch fires', async () => {
    const w = mount({ appId: 'app1' })
    await flushPromises()
    // pluginConfig should be set for app1 which has input_mapping property
    const state = w.vm.$.setupState
    // Force pluginConfig manually to test the computed
    state.pluginConfig = {
      mappingProperties: [
        { fieldType: 'input_mapping', name: 'p1', displayName: 'Prop 1' },
        { fieldType: 'output_mapping', name: 'p2', displayName: 'Prop 2' },
      ],
    }
    await nextTick()
    const opts = state.inputMappingOptions
    expect(opts).toHaveLength(1)
    expect(opts[0].key).toBe('p1')
    expect(opts[0].text).toBe('Prop 1')
  })

  // ── outputMappingOptions computed ────────────────────────────────────────
  it('outputMappingOptions filters setValue+isCustomField from actionOptions', () => {
    const w = mount({}, {
      actionOptions: [
        { type: 'setValue', isCustomField: true, label: 'Field A', value: 'fa' },
        { type: 'setValue', isCustomField: false, label: 'Field B', value: 'fb' },
        { type: 'other', isCustomField: true, label: 'Field C', value: 'fc' },
      ],
    })
    const opts = w.vm.$.setupState.outputMappingOptions
    expect(opts).toHaveLength(1)
    expect(opts[0].text).toBe('Field A')
  })

  it('outputMappingOptions is empty when actionOptions is empty', () => {
    const w = mount({}, { actionOptions: [] })
    expect(w.vm.$.setupState.outputMappingOptions).toEqual([])
  })

  // ── emitChange ───────────────────────────────────────────────────────────
  it('emitChange emits update:modelValue with formData spread', () => {
    const w = mount({ appId: 'app3', appInstanceId: 'inst3' })
    w.vm.$.setupState.emitChange()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].appId).toBe('app3')
    expect(emitted.at(-1)[0].appInstanceId).toBe('inst3')
  })

  // ── getApplications ──────────────────────────────────────────────────────
  it('getApplications populates applicationOptions on resolve', async () => {
    const w = mount()
    await w.vm.$.setupState.getApplications()
    const opts = w.vm.$.setupState.applicationOptions
    expect(opts.length).toBeGreaterThan(0)
  })

  // ── getAppInstances ──────────────────────────────────────────────────────
  it('getAppInstances calls getAppInstancesApi with id', async () => {
    const w = mount()
    await w.vm.$.setupState.getAppInstances('app1')
    expect(getAppInstancesApi).toHaveBeenCalledWith({}, 'app1')
  })

  it('getAppInstances populates appInstanceOptions', async () => {
    const w = mount()
    await w.vm.$.setupState.getAppInstances('app1')
    const opts = w.vm.$.setupState.appInstanceOptions
    expect(opts).toHaveLength(2)
    expect(opts[0].text).toBe('Instance 1')
  })

  // ── appId watch (immediate) ──────────────────────────────────────────────
  it('watch appId (immediate) triggers getAppInstances when appId is set', async () => {
    mount({ appId: 'app1' })
    await flushPromises()
    expect(getAppInstancesApi).toHaveBeenCalledWith({}, 'app1')
  })

  it('watch appId does not call getAppInstances when appId is empty', async () => {
    mount({ appId: '' })
    await flushPromises()
    expect(getAppInstancesApi).not.toHaveBeenCalled()
  })

  // ── applicationOptions watch ─────────────────────────────────────────────
  it('watch applicationOptions updates pluginConfig when appId matches', async () => {
    const w = mount({ appId: 'app1' })
    await flushPromises()
    const state = w.vm.$.setupState
    // The applicationOptions watch should have set pluginConfig
    expect(state.pluginConfig).toBeDefined()
  })

  // ── props.modelValue watch ────────────────────────────────────────────────
  it('watch props.modelValue updates formData fields', async () => {
    const w = mount({ appId: '' })
    await w.setProps({ modelValue: { appId: 'app2', appInstanceId: 'inst2', inputMapping: [], outputMapping: [] } })
    await flushPromises()
    expect(w.vm.$.setupState.formData.appId).toBe('app2')
    expect(w.vm.$.setupState.formData.appInstanceId).toBe('inst2')
  })

  it('watch props.modelValue with null/undefined does not throw', async () => {
    const w = mount({ appId: 'app1' })
    await w.setProps({ modelValue: null })
    await flushPromises()
    expect(w.exists()).toBe(true)
  })

  // ── full prop set mount ──────────────────────────────────────────────────
  it('mounts with all optional props', () => {
    const w = mount(
      { appId: 'app1', appInstanceId: 'inst1', inputMapping: [], outputMapping: [] },
      {
        moduleName: 'request',
        subModuleName: 'sub',
        actionOptions: [{ type: 'setValue', isCustomField: true, label: 'CF', value: 'cf_v' }],
        availableKeywords: { keywords: [] },
        allowedKeyword: true,
        outputMappingKeyOptions: [{ key: 'k', text: 'K' }],
      }
    )
    expect(w.exists()).toBe(true)
  })

  it('formData initialises with empty string appId when modelValue.appId missing', () => {
    const w = mount({})
    expect(w.vm.$.setupState.formData.appId).toBe('')
  })

  it('formData initialises with empty array inputMapping when not provided', () => {
    const w = mount({})
    expect(w.vm.$.setupState.formData.inputMapping).toEqual([])
  })
})
