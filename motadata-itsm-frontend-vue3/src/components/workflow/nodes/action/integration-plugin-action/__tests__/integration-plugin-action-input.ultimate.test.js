import { describe, it, expect, vi, beforeEach, nextTick } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => {
  let c = 0
  return { generateId: vi.fn(() => `id-${++c}`) }
})
vi.mock('@modules/integration/app-configuration-api', () => ({
  getAppConfigurationSearchByQualApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 1, name: 'App A', mappingProperties: [] }] })
  ),
}))
vi.mock('@modules/integration/app-instance-api', () => ({
  getAppInstancesApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 10, name: 'Instance A' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import IntegrationPluginActionInput from '../integration-plugin-action-input.vue'

function mount(modelValue = {}, extraProps = {}) {
  return shallowMountWithPlugins(IntegrationPluginActionInput, {
    props: { modelValue, actionOptions: [], ...extraProps },
  })
}

describe('integration-plugin-action-input.vue — ultimate coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    expect(mount().exists()).toBe(true)
  })

  it('mounts with appId and appInstanceId', () => {
    const w = mount({ appId: 1, appInstanceId: 10, inputMapping: [], outputMapping: [] })
    expect(w.exists()).toBe(true)
  })

  it('calls getApplications on mount', async () => {
    const { getAppConfigurationSearchByQualApi } = await import('@modules/integration/app-configuration-api')
    mount()
    expect(getAppConfigurationSearchByQualApi).toHaveBeenCalled()
  })

  it('appId computed getter returns formData.appId', () => {
    const w = mount({ appId: 5 })
    expect(w.vm.$.setupState.appId).toBe(5)
  })

  it('appId computed setter calls emitChange', () => {
    const w = mount()
    w.vm.$.setupState.appId = 7
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].appId).toBe(7)
  })

  it('appInstanceId computed setter emits update:modelValue', () => {
    const w = mount({ appId: 1 })
    w.vm.$.setupState.appInstanceId = 20
    const emitted = w.emitted('update:modelValue')
    expect(emitted.at(-1)[0].appInstanceId).toBe(20)
  })

  it('inputMapping computed setter emits update:modelValue', () => {
    const w = mount()
    w.vm.$.setupState.inputMapping = [{ key: 'a', value: 'b' }]
    const emitted = w.emitted('update:modelValue')
    expect(emitted.at(-1)[0].inputMapping).toEqual([{ key: 'a', value: 'b' }])
  })

  it('outputMapping computed setter emits update:modelValue', () => {
    const w = mount()
    w.vm.$.setupState.outputMapping = [{ key: 'x', value: 'y' }]
    const emitted = w.emitted('update:modelValue')
    expect(emitted.at(-1)[0].outputMapping).toEqual([{ key: 'x', value: 'y' }])
  })

  it('inputMappingOptions computes from pluginConfig.mappingProperties', () => {
    const w = mount()
    // pluginConfig starts empty
    expect(w.vm.$.setupState.inputMappingOptions).toEqual([])
  })

  it('outputMappingOptions computes from actionOptions', () => {
    const w = mount({}, {
      actionOptions: [
        { type: 'setValue', isCustomField: true, label: 'Field A', value: 'field_a' },
        { type: 'other', isCustomField: true, label: 'Field B', value: 'field_b' },
      ],
    })
    const opts = w.vm.$.setupState.outputMappingOptions
    expect(opts).toHaveLength(1)
    expect(opts[0].key).toBe('field_a')
  })

  it('outputMappingValueOptions computes from pluginConfig.mappingProperties', () => {
    const w = mount()
    expect(w.vm.$.setupState.outputMappingValueOptions).toEqual([])
  })

  it('emitChange emits update:modelValue with formData spread', () => {
    const w = mount({ appId: 3, appInstanceId: 9 })
    w.vm.$.setupState.emitChange()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].appId).toBe(3)
  })

  it('mounts with all optional props', () => {
    const w = mount({}, {
      workflowModule: 'request',
      moduleName: 'request',
      subModuleName: 'sub',
      availableKeywords: [{ keyword: '$.req' }],
      allowedKeyword: true,
      outputMappingKeyOptions: [{ key: 'out1', text: 'Out1' }],
    })
    expect(w.exists()).toBe(true)
  })

})
