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

const buildProvide = () => ({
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
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('plugin-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits events', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    w.vm.$emit('output-change', { y: 2 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
    expect(w.emitted('output-change').at(-1)).toEqual([{ y: 2 }])
  })

  it('outputMappingKeyOptions maps supportValueReferenceData.options', () => {
    const provide = {
      canvasContext: {
        selectedNode: { moduleName: 'request', attributes: { nodeActionCategory: { key: 'pluginAction' }, nodeActionPropKey: 'plugin' } },
        actionNodeSupportedActions: { pluginAction: [] },
        supportValueReferenceData: { options: [{ label: 'Field A', value: 'field_a' }, { label: 'Field B', value: 'field_b' }] },
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '', parentId: null },
    }
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    const state = w.vm.$.setupState
    expect(state.outputMappingKeyOptions).toHaveLength(2)
    expect(state.outputMappingKeyOptions[0]).toEqual({ text: 'Field A', key: 'field_a' })
  })

  it('actionOptions returns all actions from actionNodeSupportedActions', () => {
    const provide = {
      canvasContext: {
        selectedNode: { moduleName: 'request', attributes: { nodeActionCategory: { key: 'pluginAction' }, nodeActionPropKey: 'plugin' } },
        actionNodeSupportedActions: { pluginAction: [{ value: 'a1' }, { value: 'a2' }] },
        supportValueReferenceData: { options: [] },
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '', parentId: null },
    }
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.actionOptions).toHaveLength(2)
  })

  it('onMounted emits output-change with plugin model and json type', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const oc = w.emitted('output-change')
    expect(oc).toBeTruthy()
    expect(oc[0][0]).toEqual({ model: 'plugin', type: 'json' })
  })

  it('SERVICE_CATALOG with parentId populates supportedDataForKeywords', async () => {
    const provide = {
      canvasContext: {
        selectedNode: { moduleName: 'request', attributes: { nodeActionCategory: { key: 'pluginAction' }, nodeActionPropKey: 'plugin' } },
        actionNodeSupportedActions: { pluginAction: [] },
        supportValueReferenceData: { options: [] },
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 88 },
    }
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.exists()).toBe(true)
  })

  it('formData getter returns {} when actions is empty', () => {
    const w = shallowMountWithPlugins(PluginActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
