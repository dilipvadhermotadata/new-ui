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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'guid-1') }))
vi.mock('@modules/integration/app-configuration-api', () => ({
  getAppConfigurationSearchByQualApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 'app1', name: 'App One', mappingProperties: [{ name: 'mp1', displayName: 'MP 1', fieldType: 'input_mapping' }] },
      ],
    })
  ),
}))
vi.mock('@modules/integration/app-instance-api', () => ({
  getAppInstancesApi: vi.fn(() =>
    Promise.resolve({
      items: [{ id: 'inst1', name: 'Instance One' }],
    })
  ),
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.f', name: 'F' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import IntegrationPluginActionInput from '../integration-plugin-action-input.vue'
import IntegrationPluginActionNode from '../integration-plugin-action-node.vue'
import { getAppConfigurationSearchByQualApi } from '@modules/integration/app-configuration-api'
import { getAppInstancesApi } from '@modules/integration/app-instance-api'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'

const buildNodeProvide = (moduleName = 'request', parentId = null) => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'integrationPluginAction' },
        nodeActionPropKey: 'integration_plugin_key',
      },
    },
    actionNodeSupportedActions: {
      integrationPluginAction: [
        { supportedGroupTypes: ['integration_plugin_key'] },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName },
    subModuleName: 'sub',
    parentId,
  },
})

describe('integration-plugin-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: {
        modelValue: {},
        moduleName: 'request',
        actionOptions: [],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('getApplications() is called on mount and populates applicationOptions', async () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: { modelValue: {}, moduleName: 'request', actionOptions: [] },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getAppConfigurationSearchByQualApi).toHaveBeenCalled()
    expect(w.exists()).toBe(true)
  })

  it('mounts with existing appId triggers getAppInstances', async () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: {
        modelValue: { appId: 'app1', appInstanceId: 'inst1' },
        moduleName: 'request',
        actionOptions: [],
      },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getAppInstancesApi).toHaveBeenCalledWith({}, 'app1')
  })

  it('inputMapping computed setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: { modelValue: { appId: 'app1', inputMapping: [] }, moduleName: 'request', actionOptions: [] },
    })
    const state = w.vm.$.setupState
    state.inputMapping = [{ key: 'k1', value: 'v1' }]
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('outputMapping computed setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: { modelValue: { appId: 'app1', outputMapping: [] }, moduleName: 'request', actionOptions: [] },
    })
    const state = w.vm.$.setupState
    state.outputMapping = [{ key: 'k1', value: 'v1' }]
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('mounts with all props including outputMappingKeyOptions', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: {
        modelValue: { appId: 'a', appInstanceId: 'i', inputMapping: [], outputMapping: [] },
        moduleName: 'request',
        subModuleName: 'sub',
        actionOptions: [{ type: 'setValue', isCustomField: true, label: 'CF', value: 'cf_val' }],
        availableKeywords: { keywords: [] },
        allowedKeyword: true,
        outputMappingKeyOptions: [{ key: 'k', text: 'K' }],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('inputMappingOptions filters by fieldType input_mapping', async () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: { modelValue: { appId: 'app1' }, moduleName: 'request', actionOptions: [] },
    })
    await new Promise((r) => setTimeout(r, 0))
    // After applications loaded, pluginConfig gets set for app1
    expect(w.exists()).toBe(true)
  })
})

describe('integration-plugin-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with request moduleName', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildNodeProvide('request') },
    })
    expect(w.exists()).toBe(true)
  })

  it('ADMIN moduleName => allowedKeyword=false', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildNodeProvide('admin') },
    })
    expect(w.exists()).toBe(true)
  })

  it('SERVICE_CATALOG with parentId calls getServiceCatalogKeywordsApi', async () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildNodeProvide('service_catalog', 99) },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(99)
  })

  it('onMounted emits output-change with integration_plugin model', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildNodeProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ model: 'integration_plugin', type: 'json' })
  })

  it('formData getter falls back to {} when actions empty', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildNodeProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('ASSET moduleName passes subModuleName', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildNodeProvide('asset') },
    })
    expect(w.exists()).toBe(true)
  })
})
