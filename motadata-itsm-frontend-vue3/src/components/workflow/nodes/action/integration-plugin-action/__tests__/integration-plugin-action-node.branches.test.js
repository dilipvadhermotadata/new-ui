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
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.field', name: 'Field' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import IntegrationPluginActionNode from '../integration-plugin-action-node.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'

const buildProvide = (moduleName = 'request', overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'integrationPlugin' },
        nodeActionPropKey: 'integration_plugin',
      },
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
  },
})

const buildProvideAsset = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'asset',
      attributes: {
        nodeActionCategory: { key: 'integrationPlugin' },
        nodeActionPropKey: 'integration_plugin',
      },
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: 'asset_hardware',
    parentId: null,
  },
})

describe('integration-plugin-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with full actions in modelValue', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: {
        modelValue: {
          actions: [{ pluginId: 1, actionType: 'integration_plugin', action: 'integration_plugin' }],
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with empty actions (formData falls back to {})', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.formData).toEqual({})
  })

  it('formData getter returns first action', () => {
    const action = { pluginId: 99, actionType: 'integration_plugin' }
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [action] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.pluginId).toBe(99)
  })

  it('formData setter emits update:modelValue with IntegrationPluginAction structure', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { pluginId: 55 }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('IntegrationPluginAction')
    expect(payload.actions[0].actionType).toBe('integration_plugin')
    expect(payload.actions[0].action).toBe('integration_plugin')
  })

  it('allowedKeyword=true when workflow moduleName is not admin', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(true)
  })

  it('allowedKeyword=false when workflow moduleName is admin', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: {
          canvasContext: {
            selectedNode: {
              moduleName: 'request',
              attributes: {
                nodeActionCategory: { key: 'integrationPlugin' },
                nodeActionPropKey: 'integration_plugin',
              },
            },
            ensurePickerData: vi.fn(),
            allNodes: [],
          },
          workflowContext: { workflow: { moduleName: 'admin' }, subModuleName: '', parentId: null },
        },
      },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(false)
  })

  it('node computed is asset when selectedNode.moduleName=asset — sub-module-name passed', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvideAsset() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('asset')
  })

  it('onMounted emits output-change with integration_plugin model', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')?.[0]?.[0]).toEqual({
      model: 'integration_plugin',
      type: 'json',
    })
  })

  it('SERVICE_CATALOG + parentId triggers getServiceCatalogKeywordsApi on created', async () => {
    getServiceCatalogKeywordsApi.mockResolvedValue({
      keywords: [{ keyword: '$.sc', name: 'SC Keyword' }],
    })
    shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: {
          canvasContext: {
            selectedNode: {
              moduleName: 'service_catalog',
              attributes: {
                nodeActionCategory: { key: 'integrationPlugin' },
                nodeActionPropKey: 'integration_plugin',
              },
            },
            ensurePickerData: vi.fn(),
            allNodes: [],
          },
          workflowContext: {
            workflow: { moduleName: 'service_catalog' },
            subModuleName: '',
            parentId: 42,
          },
        },
      },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(42)
  })

  it('SERVICE_CATALOG without parentId does NOT call getServiceCatalogKeywordsApi', () => {
    shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: {
          canvasContext: {
            selectedNode: {
              moduleName: 'service_catalog',
              attributes: {
                nodeActionCategory: { key: 'integrationPlugin' },
                nodeActionPropKey: 'integration_plugin',
              },
            },
            ensurePickerData: vi.fn(),
            allNodes: [],
          },
          workflowContext: {
            workflow: { moduleName: 'service_catalog' },
            subModuleName: '',
            parentId: null,
          },
        },
      },
    })
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })
})
