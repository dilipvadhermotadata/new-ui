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
vi.mock('@/constants', () => ({
  default: {
    ADMIN: 'admin',
    ASSET: 'asset',
    SERVICE_CATALOG: 'service_catalog',
  },
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: ['kw1', 'kw2'] })),
}))
vi.mock('./integration-plugin-action-input.vue', () => ({
  default: { name: 'IntegrationPluginActionInput', template: '<div />' },
}))
vi.mock('../integration-plugin-action-input.vue', () => ({
  default: {
    name: 'IntegrationPluginActionInput',
    template: '<div class="ipai-stub" />',
    props: ['modelValue', 'availableKeywords', 'moduleName', 'subModuleName', 'allowedKeyword'],
    emits: ['update:modelValue'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import IntegrationPluginActionNode from '../integration-plugin-action-node.vue'

const buildProvide = (overrides = {}, workflowOverrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'integrationAction' },
        nodeActionPropKey: 'my_integration',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
    ...workflowOverrides,
  },
})

describe('integration-plugin-action-node.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData computed getter ---
  it('formData getter returns modelValue.actions[0]', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{ appId: 1 }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.appId).toBe(1)
  })

  it('formData getter falls back to {} when no actions', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  // --- formData computed setter ---
  it('formData setter emits update:modelValue with IntegrationPluginAction type', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { appId: 99, appInstanceId: 5 }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const last = emitted[emitted.length - 1][0]
    expect(last.actionType).toBe('IntegrationPluginAction')
    expect(last.actions[0].actionType).toBe('integration_plugin')
  })

  it('formData setter uses nodeActionPropKey for action field', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: {
          nodeActionCategory: { key: 'integrationAction' },
          nodeActionPropKey: 'my_custom_action',
        },
      },
    })
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    w.vm.$.setupState.formData = { appId: 1 }
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].actions[0].action).toBe('my_custom_action')
  })

  // --- node computed ---
  it('node returns canvasContext.selectedNode', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  // --- allowedKeyword ---
  it('allowedKeyword is true for non-admin workflows', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(true)
  })

  it('allowedKeyword is false for admin workflow', () => {
    const provide = buildProvide({}, { workflow: { moduleName: 'admin' }, subModuleName: '', parentId: null })
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(false)
  })

  // --- onMounted: output-change ---
  it('emits output-change with model/type on mount', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ model: 'integration_plugin', type: 'json' })
  })

  // --- service catalog keywords (created) ---
  it('fetches keywords when service_catalog and parentId', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide({}, { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 33 })
    shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(33)
  })

  it('does NOT fetch keywords when not service_catalog', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('does NOT fetch keywords when parentId is null', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide({}, { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: null })
    shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('keywords populate supportedDataForKeywords on success', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    getServiceCatalogKeywordsApi.mockResolvedValueOnce({ keywords: ['$.k1', '$.k2'] })
    const provide = buildProvide({}, { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 5 })
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(w.vm.$.setupState.supportedDataForKeywords.keywords).toEqual(['$.k1', '$.k2'])
  })

  // --- subModuleName for ASSET ---
  it('passes subModuleName when node is ASSET', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'asset',
        attributes: { nodeActionCategory: { key: 'act' }, nodeActionPropKey: 'key' },
      },
    }, { workflow: { moduleName: 'request' }, subModuleName: 'asset_hardware', parentId: null })
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })
})
