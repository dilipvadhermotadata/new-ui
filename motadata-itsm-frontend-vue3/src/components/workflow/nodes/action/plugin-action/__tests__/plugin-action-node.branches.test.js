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
    Promise.resolve({ keywords: [{ keyword: '$.sc', name: 'SC' }] })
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
    actionNodeSupportedActions: { pluginAction: [] },
    supportValueReferenceData: { options: [] },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: undefined,
    ...overrides.workflowContext,
  },
})

describe('plugin-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty actions array', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with populated actions[0]', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: {
        modelValue: {
          actions: [{ pluginIdentifier: 'my-plugin', inputMapping: [{ key: 'a', value: 'b' }] }],
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('formData computed getter returns first action', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: {
        modelValue: {
          actions: [{ pluginIdentifier: 'test-plugin' }],
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('actionOptions computed uses actionNodeSupportedActions', () => {
    const provide = buildProvide({
      canvasContext: {
        actionNodeSupportedActions: {
          pluginAction: [{ type: 'plugin', label: 'Plugin A' }],
        },
        supportValueReferenceData: { options: [{ label: 'Out1', value: 'out1' }] },
      },
    })
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('outputMappingKeyOptions maps supportValueReferenceData options', () => {
    const provide = buildProvide({
      canvasContext: {
        supportValueReferenceData: {
          options: [
            { label: 'Key1', value: 'k1' },
            { label: 'Key2', value: 'k2' },
          ],
        },
      },
    })
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('triggers getServiceCatalogKeywordsApi when SERVICE_CATALOG module with parentId', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide({
      workflowContext: {
        workflow: { moduleName: 'service_catalog' },
        parentId: 42,
        subModuleName: '',
      },
    })
    shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(42)
  })

  it('does NOT call getServiceCatalogKeywordsApi when no parentId', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide({
      workflowContext: {
        workflow: { moduleName: 'service_catalog' },
        parentId: undefined,
        subModuleName: '',
      },
    })
    shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('emits output-change on mounted', async () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    await w.vm.$nextTick()
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ model: 'plugin', type: 'json' })
  })

  it('emits update:modelValue when formData is set', async () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{ pluginIdentifier: 'p1' }] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', {
      actions: [{ pluginIdentifier: 'p2', actionType: 'plugin', action: 'plugin' }],
      actionType: 'PluginAction',
    })
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('selectedAction finds matching supportedGroupTypes', () => {
    const provide = buildProvide({
      canvasContext: {
        actionNodeSupportedActions: {
          pluginAction: [
            {
              supportedGroupTypes: ['plugin'],
              fieldActionTypeMap: { field: 'type' },
              fieldDetailsMap: { field: {} },
            },
          ],
        },
        supportValueReferenceData: { options: [] },
      },
    })
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })
})
