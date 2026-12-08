import { describe, it, expect, vi, beforeEach } from 'vitest'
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
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.sc', name: 'SC' }] })
  ),
}))
vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', ADMIN: 'admin' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import PluginActionNode from '../plugin-action-node.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'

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
      pluginAction: [
        {
          type: 'plugin',
          supportedGroupTypes: ['plugin'],
          label: 'Plugin A',
        },
      ],
    },
    supportValueReferenceData: {
      options: [
        { label: 'Output1', value: 'out1' },
        { label: 'Output2', value: 'out2' },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
    ...overrides.workflowContext,
  },
})

describe('plugin-action-node.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData getter ---
  it('formData getter returns actions[0] when populated', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{ pluginIdentifier: 'my-plugin' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.pluginIdentifier).toBe('my-plugin')
  })

  it('formData getter returns {} when actions is empty', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  // --- formData setter ---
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

  // --- actionOptions ---
  it('actionOptions returns plugins from actionNodeSupportedActions', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const opts = w.vm.$.setupState.actionOptions
    expect(Array.isArray(opts)).toBe(true)
    expect(opts.length).toBeGreaterThan(0)
  })

  it('actionOptions returns [] when category key not found', () => {
    const provide = buildProvide({
      canvasContext: {
        actionNodeSupportedActions: {}, // key 'pluginAction' missing
        supportValueReferenceData: { options: [] },
      },
    })
    provide.canvasContext.selectedNode = {
      moduleName: 'request',
      attributes: { nodeActionCategory: { key: 'pluginAction' }, nodeActionPropKey: 'plugin' },
    }
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.actionOptions).toEqual([])
  })

  // --- outputMappingKeyOptions ---
  it('outputMappingKeyOptions maps options to {text, key}', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const opts = w.vm.$.setupState.outputMappingKeyOptions
    expect(opts).toEqual([
      { text: 'Output1', key: 'out1' },
      { text: 'Output2', key: 'out2' },
    ])
  })

  it('outputMappingKeyOptions returns [] when options empty', () => {
    const provide = buildProvide({
      canvasContext: { supportValueReferenceData: { options: [] } },
    })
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

  it('outputMappingKeyOptions returns [] when options property missing', () => {
    const provide = buildProvide({
      canvasContext: { supportValueReferenceData: {} },
    })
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

  // --- availableKeywords ---
  it('availableKeywords returns undefined before fetch', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.availableKeywords).toBeUndefined()
  })

  it('availableKeywords populated after service_catalog fetch', async () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 5 },
        }),
      },
    })
    await flushPromises()
    expect(w.vm.$.setupState.availableKeywords).toBeDefined()
  })

  // --- onMounted emits output-change ---
  it('onMounted emits output-change with model=plugin type=json', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ model: 'plugin', type: 'json' })
  })

  // --- selectedAction ---
  it('selectedAction returns matching action', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.selectedAction.type).toBe('plugin')
  })

  it('selectedAction returns {} when not found', () => {
    const provide = buildProvide({
      canvasContext: { actionNodeSupportedActions: { pluginAction: [] }, supportValueReferenceData: { options: [] } },
    })
    provide.canvasContext.selectedNode = {
      moduleName: 'request',
      attributes: { nodeActionCategory: { key: 'pluginAction' }, nodeActionPropKey: 'plugin' },
    }
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- service_catalog keyword fetch ---
  it('fetches keywords when service_catalog + parentId', async () => {
    shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 88 },
        }),
      },
    })
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(88)
  })

  it('does NOT fetch keywords when parentId is undefined', async () => {
    shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: undefined },
        }),
      },
    })
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })
})
