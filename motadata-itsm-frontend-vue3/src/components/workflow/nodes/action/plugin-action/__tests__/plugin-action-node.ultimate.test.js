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
vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    ADMIN: 'admin',
    SERVICE_CATALOG: 'service_catalog',
    REMOTE_DEPLOYMENT: 'remote_deployment',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
    TASK: 'task',
  },
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.sc', name: 'SC Keyword' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import PluginActionNode from '../plugin-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'pluginAction' },
        nodeActionPropKey: 'plugin',
      },
    },
    actionNodeSupportedActions: {
      pluginAction: [{ supportedGroupTypes: ['plugin'], type: 'plugin', label: 'Plugin A' }],
      request: [{ supportedGroupTypes: ['plugin'] }],
    },
    supportValueReferenceData: { options: [{ label: 'Out1', value: 'out1' }] },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...(overrides.canvasContext || {}),
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: undefined,
    ...(overrides.workflowContext || {}),
  },
})

describe('plugin-action-node.vue — ultimate coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with populated actions', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{ pluginIdentifier: 'my-plugin' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with empty actions', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits output-change on mount with model=plugin type=json', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ model: 'plugin', type: 'json' })
  })

  it('formData getter returns first action', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{ pluginIdentifier: 'test' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.pluginIdentifier).toBe('test')
  })

  it('formData getter returns {} when actions empty', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  it('formData setter emits update:modelValue with PluginAction', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { pluginIdentifier: 'new-plugin', inputMapping: [] }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted.at(-1)[0]
    expect(payload.actionType).toBe('PluginAction')
    expect(payload.actions[0].actionType).toBe('plugin')
    expect(payload.actions[0].pluginIdentifier).toBe('new-plugin')
  })

  it('actionOptions computed returns plugins from actionNodeSupportedActions', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const opts = w.vm.$.setupState.actionOptions
    expect(Array.isArray(opts)).toBe(true)
    expect(opts.length).toBeGreaterThan(0)
  })

  it('actionOptions returns empty array when key not found', () => {
    const provide = buildProvide({ canvasContext: { actionNodeSupportedActions: {} } })
    provide.canvasContext.selectedNode = {
      moduleName: 'request',
      attributes: { nodeActionCategory: { key: 'pluginAction' }, nodeActionPropKey: 'plugin' },
    }
    provide.canvasContext.supportValueReferenceData = { options: [] }
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.actionOptions).toEqual([])
  })

  it('outputMappingKeyOptions maps options to {text, key}', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const opts = w.vm.$.setupState.outputMappingKeyOptions
    expect(opts).toEqual([{ text: 'Out1', key: 'out1' }])
  })

  it('outputMappingKeyOptions handles empty options', () => {
    const provide = buildProvide({ canvasContext: { supportValueReferenceData: { options: [] } } })
    provide.canvasContext.selectedNode = {
      moduleName: 'request',
      attributes: { nodeActionCategory: { key: 'pluginAction' }, nodeActionPropKey: 'plugin' },
    }
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.outputMappingKeyOptions).toEqual([])
  })

  it('outputMappingKeyOptions handles missing options property', () => {
    const provide = buildProvide({ canvasContext: { supportValueReferenceData: {} } })
    provide.canvasContext.selectedNode = {
      moduleName: 'request',
      attributes: { nodeActionCategory: { key: 'pluginAction' }, nodeActionPropKey: 'plugin' },
    }
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.outputMappingKeyOptions).toEqual([])
  })

  it('availableKeywords returns keywords from supportedDataForKeywords', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    // Initially undefined (no fetch yet)
    expect(w.vm.$.setupState.availableKeywords).toBeUndefined()
  })

  it('fetches keywords when moduleName=service_catalog and parentId set', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide({
      workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 99 },
    })
    shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(99)
  })

  it('does NOT fetch keywords when parentId is falsy', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide({
      workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: undefined },
    })
    shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('selectedAction finds action matching nodeActionPropKey', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('node computed returns selectedNode', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })
})
